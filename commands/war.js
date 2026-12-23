// .guildwars: two guilds, up to 5 matches, each fought turn by turn like a PvP duel.
const A = require('../lib/arena'), reg = require('../lib/registry'), db = require('../lib/db'), G = require('../lib/guilds'), C = require('../lib/combat'), H = require('../lib/hunter'), RM = require('../lib/realm');
const P = process.env.PREFIX || '.';
const wars = new Map(); // one per chat
const roster = g => G.members(g).filter(u => !RM.staff(u)).sort((a, b) => H.power(b) - H.power(a)).slice(0, 5);
const score = w => '*' + w.a.name + '* ' + w.score[0] + ' - ' + w.score[1] + ' *' + w.b.name + '*';

function next(c, chat, w) {
  while (w.pairs.length) {
    const [x, y] = w.pairs.shift(), ch = C.challenge(x, y, chat);
    if (!ch.ok) { w.lines.push('⏭️ ' + x.name + ' vs ' + y.name + ' skipped (already fighting).'); continue; }
    const f = C.accept(y).fight; w.fight = f; A.start(f, [x, y]); w.show = [f, [x, y]]; w.at = Date.now();
    f.onDone = done => { w.score[done.winner]++; w.at = Date.now(); return '🏰 ' + score(w) + '\n\n' + next(c, chat, w); };
    return '⚔️ *MATCH BEGIN:* ' + x.name + ' 🆚 ' + y.name;
  }
  wars.delete(chat);
  const [s, t] = w.score;
  if (s !== t) { const win = s > t ? w.a : w.b, lose = s > t ? w.b : w.a; win.warWins = (win.warWins || 0) + 1; lose.warLosses = (lose.warLosses || 0) + 1; db.save(); return '🏆 *' + win.name + ' wins the war!* ' + score(w); }
  return '🤝 The war ends in a draw. ' + score(w);
}

const tags = c => { const m = c.msg && c.msg.message && c.msg.message.extendedTextMessage; return (c.mentions || (m && m.contextInfo && m.contextInfo.mentionedJid) || []).map(j => db.getUser(j)); };
// two fighters per guild: the tagged members, or the two strongest when nobody is tagged
function pickTwo(c, g) {
  const t = tags(c); if (!t.length) return roster(g).slice(0, 2);
  const ok = t.length === 2 && t[0].id !== t[1].id && t.every(u => { const m = G.mine(u); return m && m.id === g.id; });
  return ok ? t : null;
}
const line = u => u.name + ' · Lv' + u.level + ' · ' + H.rankOf(u).name;
const announce = async (c, w, before) => { const text = next(c, c.jid, w), show = w.show; w.show = null; return show ? A.show(c, show[0], show[1], before + '\n' + text) : c.reply(before + '\n' + text); };
reg.add(['guildwars', 'gwars'], 'GUILD', c => {
  const mine = G.mine(c.u), w = wars.get(c.jid), word = (c.args[0] || '').toLowerCase(), master = g => g && g.owner === c.u.id;
  if (w && w.fight && word === 'skip') {
    if (!master(w.a) && !master(w.b)) return c.reply('Only a guild master in this war can skip.');
    if (Date.now() - w.at < 120000) return c.reply('Give them 2 minutes first.');
    w.at = Date.now();
    return c.reply(C.forfeit(w.fight).text);
  }
  if (w && word === 'accept' && !w.fight) {
    if (!master(w.b)) return c.reply('Only the master of ' + w.b.name + ' can accept.');
    const x = w.x, y = pickTwo(c, w.b);
    if (!y || y.length < 2 || x.length < 2) return c.reply('Each guild needs two of its own members: ' + P + 'guildwars accept @fighter1 @fighter2');
    w.pairs = x.map((u, i) => [u, y[i]]);
    const card = ['╔══════════════════════╗', '   🏰 *ɢᴜɪʟᴅ ᴡᴀʀs* 🏰', '╚══════════════════════╝', '🔵 *' + w.a.name + '*', '           ⚡ *ᴠs* ⚡', '🔴 *' + w.b.name + '*', '',
      ...w.pairs.map(([p, q], i) => ['╔═══『 ⚔️ ᴍᴀᴛᴄʜ ' + (i + 1) + ' 』═══❖', '┃ 🔵 ' + line(p), '┃      *ᴠs*', '┃ 🔴 ' + line(q), '╚═══════════════❖'].join('\n'))].join('\n');
    return announce(c, w, card);
  }
  if (w) return c.reply('A guild war is already on here: ' + score(w));
  if (!mine || !master(mine)) return c.reply('Only a guild master can start a guild war.');
  const name = c.full.replace(/@\S+/g, '').trim(), t = name && G.find(name);
  if (!t || t.id === mine.id) return c.reply('Use: ' + P + 'guildwars <other guild name>');
  const x = pickTwo(c, mine);
  if (!x || x.length < 2) return c.reply('Pick two of your members: ' + P + 'guildwars <guild> @fighter1 @fighter2');
  const fresh = { x, a: mine, b: t, score: [0, 0], lines: [], pairs: [], fight: null, at: Date.now() };
  wars.set(c.jid, fresh);
  setTimeout(() => { if (wars.get(c.jid) === fresh && !fresh.fight) wars.delete(c.jid); }, 300000).unref();
  return c.reply('🏰 *' + mine.name + '* challenges *' + t.name + '*!\nTheir guild master: send ' + P + 'guildwars accept (5 minutes).');
}, 'Turn-based team war between two guilds', { usage: 'guildwars <guild>' });
