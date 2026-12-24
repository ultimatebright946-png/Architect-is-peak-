'use strict';
// Army wars, turn by turn, like PvP.
//   .armywar @player      challenges a hunter (they have 2 minutes to answer)
//   .accept / .decline    answer the challenge (accept is shared with PvP: an army challenge is checked first)
//   .d1 forward           one division order per turn, the other side moves next: .d2 siege, .d3 strike, .d1 retreat
// A retreat pulls only that division out to base; its soldiers survive and it sits out the rest of the war.
// Loaded last so it can wrap accept/decline and take over the division commands while a war is on.
// Outside a war the division commands work as before (see commands/extras2.js).
const reg = require('../lib/registry'), db = require('../lib/db'), H = require('../lib/hunter'), R = require('../lib/rpg');
const { ORDERS, divs, get, total, used } = require('./extras2');
const P = process.env.PREFIX || '.';
const WAR_MS = 600000, CHALLENGE_MS = 120000, MAX_TURNS = 20;
const WAR_ORDERS = Object.keys(ORDERS).filter(k => k !== 'support');
const challenges = new Map();   // target id -> { from, t, jid }
const wars = new Map();         // player id -> war (both sides share one object)
const loose = u => Math.max(0, total(u) - used(u));                 // soldiers not in any division
const clampMorale = m => Math.max(10, Math.min(150, m));
const canAttack = u => Object.values(divs(u)).some(d => d.count > 0);

// soldiers still fighting for a side: divisions that have not retreated, plus the unassigned ones
function activeSoldiers(w, uid) {
  const u = db.data.users[uid];
  return Object.entries(divs(u)).filter(([k]) => !w.out[uid].has(k)).reduce((s, [, d]) => s + d.count, 0) + loose(u);
}
// defence a side puts up: each active division with the defence of its last order, and the unassigned soldiers holding
function defenceOf(w, uid) {
  const u = db.data.users[uid];
  return Object.entries(divs(u)).filter(([k]) => !w.out[uid].has(k))
    .reduce((s, [, d]) => s + d.count * ((ORDERS[d.order] || ORDERS.hold)[1] / 100) * (d.morale / 100), 0) + loose(u) * (ORDERS.hold[1] / 100);
}
// soldiers lost from one division
function loseFromDivision(u, d, n) { const x = Math.min(d.count, n); d.count -= x; const h = H.of(u); h.shadows = (h.shadows || []).slice(x); return x; }
// soldiers lost from a side as a whole: unassigned first, then the largest divisions
function removeSoldiers(u, n) {
  let left = n; const fromLoose = Math.min(loose(u), left); left -= fromLoose; let removed = fromLoose;
  for (const d of Object.values(divs(u)).sort((a, b) => b.count - a.count)) { if (left <= 0) break; const x = Math.min(d.count, left); d.count -= x; left -= x; removed += x; }
  const h = H.of(u); h.shadows = (h.shadows || []).slice(removed);
  return removed;
}

// one attack: the division's strength against the other side's defence
function strike(w, me, key, k) {
  const d = get(me, key), O = ORDERS[k], enemyId = w.a === me.id ? w.b : w.a, enemy = db.data.users[enemyId];
  const atk = d.count * (O[0] / 100) * (d.morale / 100), def = defenceOf(w, enemyId);
  const ratio = atk / ((atk + def) || 1);
  const enemyLoss = Math.round(total(enemy) * 0.25 * ratio), myLoss = Math.round(d.count * (O[3] / 100) * (1 - ratio));
  const lostMine = loseFromDivision(me, d, myLoss), lostEnemy = removeSoldiers(enemy, enemyLoss);
  d.order = k; d.morale = clampMorale(d.morale + O[2]);
  return '⚔️ ' + me.name + ' · ' + key.toUpperCase() + ' ' + d.name + ' (' + k + ') hits for ' + Math.round(atk) + ' against ' + Math.round(def) + ' defence. You lose ' + lostMine + ', ' + enemy.name + ' loses ' + lostEnemy + '.';
}
function retreat(w, me, key) {
  const d = get(me, key); w.out[me.id].add(key); d.order = 'retreat';
  return '🏠 ' + me.name + ' · ' + key.toUpperCase() + ' ' + d.name + ' retreats to base with ' + d.count + ' soldiers. It sits out the rest of the war.';
}
function over(w) {
  const a = activeSoldiers(w, w.a), b = activeSoldiers(w, w.b);
  if (a <= 0 && b <= 0) return { draw: true };
  if (a <= 0) return { winner: w.b };
  if (b <= 0) return { winner: w.a };
  if (w.rounds >= MAX_TURNS) return a === b ? { draw: true } : { winner: a > b ? w.a : w.b };
  return null;
}
// ends the war, starts the cooldown for both sides, pays the winner
function finish(w, result) {
  wars.delete(w.a); wars.delete(w.b);
  const now = Date.now(); [w.a, w.b].forEach(id => { const u = db.data.users[id]; if (u) H.of(u).warCd = now + WAR_MS; });
  let msg = '🤝 The war ends in a draw.';
  if (result.winner) { const win = db.data.users[result.winner]; msg = '🏆 ' + win.name + "'s army wins the war!  +XP"; R.gainXp(win, 50 + Math.round((win.level || 1) * 2)); }
  db.save(); return msg;
}
function warScreen(w) {
  const side = uid => { const u = db.data.users[uid]; return ['┃ ✫ ' + u.name + ' · active soldiers ' + activeSoldiers(w, uid)].concat(
    Object.entries(divs(u)).map(([k, d]) => '┃ ✫ ' + k + ' ' + d.name + ': ' + d.count + ' · morale ' + d.morale + ' · ' + (w.out[uid].has(k) ? 'at base' : (d.order || 'no order')))); };
  return ['╭━━〔 🚩 ᴀʀᴍʏ ᴡᴀʀ · ᴛᴜʀɴ ' + (w.rounds + 1) + ' 〕━━┈⊷', ...side(w.a), '┃ ✫', ...side(w.b), '┃ ✫ 🔔 Turn: ' + db.data.users[w.turn].name, '╰━━━━━━━━━━━━┈⊷', ...w.log.slice(-3)].join('\n');
}
function startWar(c, ch) {
  const from = db.data.users[ch.from]; challenges.delete(c.u.id);
  if (!from) return c.reply('The challenger is gone.');
  if (wars.has(from.id) || wars.has(c.u.id)) return c.reply('One of you is already in an army war.');
  if (!canAttack(from) || !canAttack(c.u)) return c.reply('Both armies need a division with soldiers. Use ' + P + 'dcreate and ' + P + 'dassign first.');
  const w = { a: from.id, b: c.u.id, turn: from.id, rounds: 0, out: {}, log: [], jid: ch.jid };
  w.out[w.a] = new Set(); w.out[w.b] = new Set(); wars.set(w.a, w); wars.set(w.b, w);
  return c.reply('⚔️ The army war begins! ' + from.name + ' moves first.\n\n' + warScreen(w) + '\n\nYour turn: ' + P + 'd1 forward (or ' + P + 'd<number> <order>). Orders: ' + WAR_ORDERS.join(', '));
}

// .armywar @player
reg.add(['armywar', 'shadowwar'], 'WAR', c => {
  const t = c.target && c.target();
  if (wars.has(c.u.id)) return c.reply('You are already in an army war. ' + P + 'armystatus shows it.');
  if (!t) return c.reply('Use: ' + P + 'armywar @player\nThey answer with ' + P + 'accept or ' + P + 'decline.');
  const o = db.getUser(db.resolve(t));
  if (o.id === c.u.id) return c.reply('You cannot war with yourself.');
  if (wars.has(o.id)) return c.reply(o.name + ' is already in an army war.');
  if (Date.now() < (H.of(c.u).warCd || 0)) return c.reply('⏳ Your army is resting (' + Math.ceil((H.of(c.u).warCd - Date.now()) / 60000) + ' min).');
  if (!canAttack(c.u)) return c.reply('Your army needs a division with soldiers first. Use ' + P + 'dcreate and ' + P + 'dassign.');
  if (!total(o)) return c.reply(o.name + ' has no army.');
  challenges.set(o.id, { from: c.u.id, t: Date.now(), jid: c.jid });
  return c.reply('⚔️ ' + c.u.name + ' challenges ' + o.name + ' to an army war!\n' + o.name + ': ' + P + 'accept or ' + P + 'decline (2 minutes).', [t]);
}, 'Challenge a hunter to an army war', { usage: 'armywar @player' });

// accept and decline: an army challenge is answered first, then the PvP challenge
const acc = reg.get('accept');
if (acc) { const orig = acc.fn; acc.fn = async c => { const ch = challenges.get(c.u.id); if (ch && Date.now() - ch.t <= CHALLENGE_MS) return startWar(c, ch); return orig(c); }; }
const dec = reg.get('decline');
if (dec) { const orig = dec.fn; dec.fn = async c => { if (challenges.has(c.u.id)) { challenges.delete(c.u.id); return c.reply('You turned down the army war.'); } return orig(c); }; }

// one division order on your turn
function warOrder(c, w, key) {
  const me = c.u;
  if (w.turn !== me.id) return c.reply('⏳ Not your turn. ' + db.data.users[w.turn].name + ' moves.');
  const k = String(c.args[0] || '').toLowerCase();
  if (WAR_ORDERS.indexOf(k) === -1) return c.reply(P + key + ' <order>: ' + WAR_ORDERS.join(', '));
  const d = get(me, key);
  if (!d || !d.count) return c.reply(key.toUpperCase() + ' has no soldiers.');
  if (w.out[me.id].has(key)) return c.reply(d.name + ' is already back at base.');
  const enemyId = w.a === me.id ? w.b : w.a;
  w.log.push(k === 'retreat' ? retreat(w, me, key) : strike(w, me, key, k));
  w.turn = enemyId; w.rounds++;
  const end = over(w);
  if (end) return c.reply(w.log.slice(-3).join('\n') + '\n\n' + finish(w, end));
  return c.reply(warScreen(w));
}

// the division commands: during a war they give the order; otherwise they work as before
for (let n = 1; n <= 9; n++) {
  const key = 'd' + n, old = reg.get(key);
  reg.add(key, 'WAR', c => {
    const w = wars.get(c.u.id);
    if (w) return warOrder(c, w, key);
    return old ? old.fn(c) : c.reply('No division ' + key.toUpperCase() + '.');
  }, 'Give division ' + n + ' an order (in an army war: your turn)', { usage: key + ' <order>' });
}

reg.add(['armystatus', 'warstatus'], 'WAR', c => {
  const w = wars.get(c.u.id);
  return c.reply(w ? warScreen(w) : 'You are not in an army war.');
}, 'Show your army war', { usage: 'armystatus' });
