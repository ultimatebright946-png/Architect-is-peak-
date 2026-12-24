// Pokemon, army divisions, forged skills, and the remaining menu commands.
const reg = require('../lib/registry'), db = require('../lib/db'), H = require('../lib/hunter'), C = require('../lib/combat'), Races = require('../lib/races'), G = require('../lib/guilds');
const { pick } = require('../lib/util');
const P = process.env.PREFIX || '.';
const save = (c, text) => { db.save(); return c.reply(text); };

// ----- pokemon -----
const DEX = { Charmander: ['Fire', 'Scratch', 'Ember', 'Fire Fang', 'Flamethrower'], Squirtle: ['Water', 'Tackle', 'Water Gun', 'Bite', 'Hydro Pump'], Bulbasaur: ['Grass', 'Tackle', 'Vine Whip', 'Razor Leaf', 'Solar Beam'], Pikachu: ['Electric', 'Quick Attack', 'Thunder Shock', 'Iron Tail', 'Thunderbolt'], Gastly: ['Ghost', 'Lick', 'Night Shade', 'Hex', 'Shadow Ball'], Machop: ['Fighting', 'Low Kick', 'Karate Chop', 'Seismic Toss', 'Cross Chop'], Dratini: ['Dragon', 'Wrap', 'Twister', 'Dragon Tail', 'Outrage'], Eevee: ['Normal', 'Tackle', 'Bite', 'Swift', 'Last Resort'] };
const party = u => (u.party = u.party || []);
const partner = u => { u.pokemon = party(u)[u.active || 0] || null; };
reg.add('catch', 'POKEMON', c => {
  if (party(c.u).length >= 6) return c.reply('Your party is full (6).');
  const wait = 60000 - (Date.now() - (c.u.lastCatch || 0)); if (wait > 0) return c.reply('Try again in ' + Math.ceil(wait / 1000) + 's.');
  c.u.lastCatch = Date.now(); if (Math.random() < 0.35) return save(c, 'It broke free!');
  const n = pick(Object.keys(DEX)); party(c.u).push(n); c.u.caught = (c.u.caught || 0) + 1; partner(c.u); return save(c, '🐾 You caught *' + n + '*!');
});
reg.add(['pokemon', 'party'], 'POKEMON', c => c.reply(party(c.u).length ? party(c.u).map((n, i) => (i === (c.u.active || 0) ? '▶️ ' : '') + (i + 1) + '. ' + n + ' (' + DEX[n][0] + '): ' + DEX[n].slice(1).join(', ')).join('\n') : 'No pokemon yet. Send ' + P + 'catch'));
reg.add('switch', 'POKEMON', c => {
  const i = Number(c.args[0]) - 1; if (!party(c.u)[i]) return c.reply('Use ' + P + 'switch <1-6>. See ' + P + 'party');
  if (i === (c.u.active || 0)) return c.reply('That one is already out.');
  let turn = '';
  if (C.fightOf(c.u)) { const r = C.act(c.u, 'switch'); if (!r.ok) return c.reply(r.text); turn = '\n\n' + r.text; }
  c.u.active = i; partner(c.u); return save(c, '🔁 Go, ' + c.u.pokemon + '!' + turn);
});
[1, 2, 3, 4].forEach(n => reg.add('pc' + n, 'POKEMON', c => {
  partner(c.u); if (!c.u.pokemon) return c.reply('No pokemon yet. Send ' + P + 'catch');
  const name = c.u.pokemon + ' ' + DEX[c.u.pokemon][n];
  return c.reply(C.act(c.u, 'power', { id: 'pc' + n, name, mp: 8 + n * 6, cd: n, pct: 0.04 + n * 0.02 }).text);
}));

// ----- army divisions: counts of your shadow soldiers -----
const divs = u => (u.divisions = u.divisions || {});
const total = u => (H.of(u).shadows || []).length, used = u => Object.values(divs(u)).reduce((a, d) => a + d.count, 0);
const get = (u, k) => divs(u)[String(k || '').toUpperCase()];
const show = u => '🚩 *DIVISIONS*\n' + (Object.entries(divs(u)).map(([k, d]) => k + ' ' + d.name + ': ' + d.count + ' soldiers, morale ' + d.morale).join('\n') || 'None. Send ' + P + 'dcreate') + '\nUnassigned: ' + Math.max(0, total(u) - used(u));
function newDiv(u, name, count) { let i = 1; while (divs(u)['D' + i]) i++; divs(u)['D' + i] = { name: name || 'Division ' + i, count, morale: 100 }; return 'D' + i; }
reg.add('divisions', 'WAR', c => c.reply(show(c.u)));
reg.add('dcreate', 'WAR', c => { if (Object.keys(divs(c.u)).length >= 9) return c.reply('Limit: D1 to D9.'); newDiv(c.u, c.full.slice(0, 30), 0); return save(c, show(c.u)); });
reg.add('dassign', 'WAR', c => { const d = get(c.u, c.args[0]), n = Number(c.args[1]); if (!d || !Number.isInteger(n) || n < 1 || n > total(c.u) - used(c.u)) return c.reply(P + 'dassign d1 <amount>\n\n' + show(c.u)); d.count += n; return save(c, show(c.u)); });
reg.add('dmerge', 'WAR', c => { const a = get(c.u, c.args[0]), b = get(c.u, c.args[1]); if (!a || !b || a === b) return c.reply(P + 'dmerge d1 d2'); a.count += b.count; delete divs(c.u)[c.args[1].toUpperCase()]; return save(c, show(c.u)); });
reg.add('dsplit', 'WAR', c => { const d = get(c.u, c.args[0]), n = Number(c.args[1]); if (!d || !Number.isInteger(n) || n < 1 || n >= d.count || Object.keys(divs(c.u)).length >= 9) return c.reply(P + 'dsplit d1 <amount smaller than the division>'); d.count -= n; newDiv(c.u, '', n); return save(c, show(c.u)); });
reg.add('drename', 'WAR', c => { const d = get(c.u, c.args[0]), name = c.args.slice(1).join(' ').slice(0, 30); if (!d || !name) return c.reply(P + 'drename d1 <name>'); d.name = name; return save(c, show(c.u)); });
// order: damage %, defence %, morale change, losses %
const ORDERS = { forward: [110, 90, 5, 4], retreat: [20, 120, -10, 1], siege: [130, 80, -5, 6], attack: [125, 85, 0, 7], defend: [60, 140, 5, 2], hold: [70, 125, 0, 2], flank: [135, 75, 5, 6], ambush: [150, 70, 5, 5], charge: [160, 60, 10, 12], scout: [20, 80, 0, 1], encircle: [120, 90, 5, 5], rally: [50, 100, 20, 0], heal: [0, 90, 10, 0], regroup: [30, 110, 15, 0], volley: [100, 100, 0, 3], fortify: [40, 160, 5, 1], pursue: [120, 70, 5, 6], support: [60, 110, 10, 1] };
for (let n = 1; n <= 9; n++) reg.add('d' + n, 'WAR', c => {
  const d = get(c.u, 'd' + n), k = String(c.args[0] || '').toLowerCase(), o = Object.prototype.hasOwnProperty.call(ORDERS, k) && ORDERS[k];
  if (!d || !o) return c.reply(P + 'd' + n + ' <order>: ' + Object.keys(ORDERS).join(', '));
  if (k === 'support' && !get(c.u, c.args[1])) return c.reply(P + 'd' + n + ' support <d#>');
  if (k === 'support') get(c.u, c.args[1]).morale = Math.min(150, get(c.u, c.args[1]).morale + 10);
  d.order = k; d.morale = Math.max(10, Math.min(150, d.morale + o[2]));
  return save(c, '🚩 ' + d.name + ': *' + k + '*\nDamage ' + Math.round(o[0] * d.morale / 100) + '%, defence ' + o[1] + '%, morale ' + d.morale + ', expected losses ' + o[3] + '%');
});

// ----- manual army war: you choose the division and the order; the result follows from those choices -----
// Attack = division soldiers x the order's damage % x morale. Defence = each division's soldiers x its last order's defence %
// (soldiers not in a division hold at the 'hold' defence). The stronger side wins. Losses come out of the shadow list.
const defenceOf = u => Object.values(divs(u)).reduce((s, d) => s + d.count * (((ORDERS[d.order] || ORDERS.hold)[1]) / 100) * (d.morale / 100), 0)
  + Math.max(0, total(u) - used(u)) * (ORDERS.hold[1] / 100);
function removeSoldiers(u, n) {
  let left = n; const h = H.of(u), loose = Math.max(0, total(u) - used(u)), fromLoose = Math.min(loose, left); left -= fromLoose;
  for (const d of Object.values(divs(u)).sort((a, b) => b.count - a.count)) { if (left <= 0) break; const x = Math.min(d.count, left); d.count -= x; left -= x; }
  (h.shadows || []).splice(0, n);
}
const WAR_ORDERS = Object.keys(ORDERS).filter(k => k !== 'support');
reg.add(['armywar', 'shadowwar'], 'HUNTER', c => {
  const t = c.target && c.target(), key = (c.args || []).map(a => String(a).toLowerCase()).find(a => /^d[1-9]$/.test(a)), k = (c.args || []).map(a => String(a).toLowerCase()).find(a => WAR_ORDERS.indexOf(a) > -1);
  const d = key && get(c.u, key);
  if (!t || !d || !k) return c.reply(P + 'armywar @player <division> <order>\n\nYour divisions:\n' + show(c.u) + '\n\nOrders: ' + WAR_ORDERS.join(', '));
  const o = db.getUser(db.resolve(t)); if (o.id === c.u.id) return c.reply('You cannot war with yourself.');
  const h = H.of(c.u); if (Date.now() < (h.warCd || 0)) return c.reply('⏳ Your army is resting (' + Math.ceil((h.warCd - Date.now()) / 60000) + ' min).');
  if (!d.count) return c.reply(d.name + ' has no soldiers. Assign some with ' + P + 'dassign ' + key + ' <amount>.');
  const attack = d.count * (ORDERS[k][0] / 100) * (d.morale / 100), defence = defenceOf(o);
  const win = attack > defence, mine = Math.min(d.count, Math.round(d.count * ORDERS[k][3] / 100)), theirs = Math.round(total(o) * (win ? 0.1 : 0.05));
  h.warCd = Date.now() + 600000;
  const before = d.count;
  d.count -= mine; removeSoldiers(c.u, mine); removeSoldiers(o, theirs); d.morale = Math.max(10, Math.min(150, d.morale + (win ? 5 : -10)));
  if (win) require('../lib/rpg').gainXp(c.u, 50 + Math.round((c.u.level || 1) * 2));
  db.save();
  return c.reply('「ARMY WAR」\n🚩 ' + c.u.name + ' · ' + d.name + ' (' + key.toUpperCase() + '): *' + k + '*, ' + before + ' soldiers\n⚔️ Attack strength: ' + Math.round(attack) +
    '\n🛡️ ' + o.name + ': ' + total(o) + ' soldiers\n🛡️ Defence strength: ' + Math.round(defence) + '\n\n' + (win ? '🏆 ' + d.name + ' breaks through. You lose ' + mine + ', they lose ' + theirs + '.' : '💀 ' + o.name + ' holds the field. You lose ' + mine + ', they lose ' + theirs + '.') + (win ? '\n+XP' : ''), [t]);
}, 'Manual army war: pick your division and order', { usage: 'armywar @player <division> <order>' });

// ----- origin, forged skills, comparisons, badge -----
reg.add('races', 'ORIGIN', c => c.reply('🧬 *RACES*\n' + Races.LIST.map(r => r.icon + ' ' + r.name).join('\n')));
reg.add('titles', 'ORIGIN', c => c.reply('👑 Your title: ' + (c.u.title || '—')));
reg.add('bonds', 'ORIGIN', c => { const g = G.mine(c.u); return c.reply('🤝 *BONDS*\nGuild: ' + ((g && g.name) || '—') + '\nPokemon: ' + (party(c.u).join(', ') || '—')); });
const STYLE = { Fool: 'Gambit', Chaos: 'Surge', Light: 'Halo', Darkness: 'Veil', Death: 'Scythe', Life: 'Bloom', War: 'Onslaught', Time: 'Loop', Space: 'Rift', Fate: 'Thread', Destiny: 'Ledger', Knowledge: 'Insight', Storm: 'Tempest', Flame: 'Pyre', Void: 'Null', Order: 'Decree' };
reg.add('forgeskill', 'ORIGIN', c => {
  const u = c.u, aff = H.of(u).affinity; if (!u.pathway) return c.reply('Choose a pathway first: ' + P + 'pathways');
  if (u.forged && u.forged.lvl > u.level - 10) return c.reply('Your skill: *' + u.forged.name + '*. Reforge at level ' + (u.forged.lvl + 10) + '.');
  const power = Math.min(20, 8 + Math.floor(u.level / 10) + Math.floor(Math.random() * 4));
  u.forged = { name: aff + ' ' + STYLE[u.pathway] + (u.stand ? ' of ' + u.stand.name : ''), lvl: u.level, power };
  return save(c, '⚒️ *' + u.forged.name + '* (power ' + power + '/20)\nShaped by: ' + u.pathway + ' pathway, ' + aff + ' affinity, level ' + u.level + (u.stand ? ', ' + u.stand.name : '') + '\nIt is saved to your profile.');
});
reg.add(['vs', 'cc', 'powerscale', 'battlecard'], 'VS', c => {
  const t = c.target && c.target(), mine = H.power(c.u);
  if (!t) return c.reply('⚔️ ' + c.u.name + ': power ' + mine + '\nTag a player to compare.');
  const o = db.getUser(t), theirs = H.power(o), pct = Math.round(mine / (mine + theirs || 1) * 100);
  return c.reply('⚔️ ' + c.u.name + ' (' + mine + ') ' + pct + '%\n🆚 ' + o.name + ' (' + theirs + ') ' + (100 - pct) + '%');
});
reg.add('equipbadge', 'ACHIEVEMENTS', c => { const have = Object.keys(c.u.achievements || {}), b = have.find(x => x.toLowerCase() === c.full.trim().toLowerCase()); if (!b) return c.reply('Your badges: ' + (have.join(', ') || 'none yet')); c.u.badge = b; return save(c, '🎖️ Equipped *' + b + '*'); });
