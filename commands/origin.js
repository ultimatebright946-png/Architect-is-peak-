// Pathways, affinity matchups, stands and achievements.
const reg = require('../lib/registry'), db = require('../lib/db'), H = require('../lib/hunter');
const { pick } = require('../lib/util');
const P = process.env.PREFIX || '.';
const PATHS = { Fool: 'trickery', Chaos: 'random surges', Light: 'healing and radiance', Darkness: 'stealth and fear', Death: 'finishing blows', Life: 'regeneration', War: 'raw offence', Time: 'speed and delay', Space: 'positioning', Fate: 'critical luck', Destiny: 'foresight and fated luck', Knowledge: 'reading the enemy', Storm: 'chain attacks', Flame: 'burning damage', Void: 'cancelling effects', Order: 'defence and control' };
const MATCH = { Fire: ['Ice', 'Water'], Water: ['Fire', 'Lightning'], Wind: ['Earth', 'Ice'], Earth: ['Lightning', 'Wind'], Lightning: ['Water', 'Earth'], Ice: ['Wind', 'Fire'], Light: ['Dark', 'Void'], Dark: ['Void', 'Light'], Void: ['Light', 'Dark'] };
const JOJO = [['Star Platinum', 'Close range', ['Ora Rush', 'Precision Jab', 'Star Finger', 'Time Stop']], ['The World', 'Close range', ['Muda Rush', 'Knife Volley', 'Road Roller', 'Time Stop']], ['Crazy Diamond', 'Close range', ['Dora Rush', 'Restore', 'Trap Rebuild', 'Shard Shot']], ['Gold Experience', 'Close range', ['Life Giver', 'Sense Overload', 'Vine Bind', 'Seven Page Muda']], ['Killer Queen', 'Close range', ['First Bomb', 'Sheer Heart Attack', 'Air Bomb', 'Bites the Dust']], ['Stone Free', 'Utility', ['String Lash', 'String Net', 'Stitch Up', 'Mobius Guard']]];
const find = (list, q) => list.find(x => x.toLowerCase() === String(q || '').toLowerCase());
const BUDGET = 400, STATS = ['Power', 'Speed', 'Range', 'Durability', 'Precision'];
// Every stand totals the same budget, so a custom one cannot be overpowered.
function roll() { const w = STATS.map(() => 1 + Math.random()), sum = w.reduce((a, b) => a + b, 0); const s = w.map(x => Math.floor(x / sum * BUDGET)); s[0] += BUDGET - s.reduce((a, b) => a + b, 0); return Object.fromEntries(STATS.map((k, i) => [k, s[i]])); }
const card = s => '👊 *' + s.name + '* (' + s.type + ')\n' + STATS.map(k => k + ': ' + s.stats[k]).join('\n') + '\n\n' + s.abilities.map((a, i) => (i + 1) + '. ' + a).join('\n');

const ACH = [
  ['Stand User', 'awaken your stand', u => u.stand ? 1 : 0, 1],
  ['Millionaire', 'hold 1,000,000 gold', u => u.coins || 0, 1e6],
  ['First Blood', 'win your first battle', u => H.of(u).wins, 1],
  ['Veteran', 'win 25 battles', u => H.of(u).wins, 25],
  ['Warlord', 'win 100 battles', u => H.of(u).wins, 100],
  ['Duelist', 'win 10 PvP duels', u => H.of(u).pvp, 10],
  ['Boss Breaker', 'defeat 5 bosses', u => H.of(u).bosses, 5],
  ['Dungeon Delver', 'clear 10 dungeons', u => H.of(u).dungeons, 10],
  ['Tycoon', 'hold 100,000 gold', u => u.coins || 0, 1e5],
  ['Ascendant', 'reach level 50', u => u.level || 1, 50],
];
// Returns newly unlocked names, so each is announced and rewarded once.
function unlock(u) { u.achievements = u.achievements || {}; const got = ACH.filter(a => !u.achievements[a[0]] && a[2](u) >= a[3]); got.forEach(a => { u.achievements[a[0]] = Date.now(); u.coins += 500; }); if (got.length) db.save(); return got.map(a => '🏆 Unlocked *' + a[0] + '* (+500 gold)'); }
function give(c, name, type, abilities) {
  if (c.u.stand) return c.reply('You already have *' + c.u.stand.name + '*. A stand is forever.');
  c.u.stand = { name, type, abilities, stats: roll(), level: 0 }; db.save();
  return c.reply(card(c.u.stand) + '\n\n' + unlock(c.u).join('\n'));
}
reg.add('standawaken', 'STANDS', c => { if (!c.full) return c.reply('Choose once, forever:\n' + JOJO.map(s => '• ' + s[0]).join('\n') + '\n\n' + P + 'standawaken <name>\nOr ' + P + 'standcreate'); const s = JOJO.find(x => x[0].toLowerCase() === c.full.trim().toLowerCase()); return s ? give(c, s[0], s[1], s[2]) : c.reply('No such stand. Send ' + P + 'standawaken for the list.'); });
reg.add('standcreate', 'STANDS', c => { const p = c.full.split('|').map(x => x.trim()).filter(Boolean); if (p.length !== 6 || p.some(x => x.length > 40)) return c.reply(P + 'standcreate name | type | ability1 | ability2 | ability3 | ability4'); return give(c, p[0], p[1], p.slice(2)); });
// Creator only: replace your stand with a new one (same format as standcreate)
reg.add('changestand', 'STANDS', c => { if (!require('../lib/roles').isRealCreator(c.u)) return c.reply('🔒 Only the Creator can change a stand.'); const p = c.full.split('|').map(x => x.trim()).filter(Boolean); if (p.length !== 6 || p.some(x => x.length > 40)) return c.reply(P + 'changestand name | type | ability1 | ability2 | ability3 | ability4'); delete c.u.stand; return give(c, p[0], p[1], p.slice(2)); }, 'Creator: replace your stand', { usage: 'changestand name | type | a1 | a2 | a3 | a4' });
reg.add(['mystand', 'standinfo'], 'STANDS', c => c.reply(c.u.stand ? card(c.u.stand) : 'No stand yet. Send ' + P + 'standawaken'));
reg.add('pathways', 'ORIGIN', c => c.reply('🛤️ *PATHWAYS*\n' + Object.entries(PATHS).map(e => e[0] + ': ' + e[1]).join('\n')));
reg.add('pathway', 'ORIGIN', c => { if (c.u.pathway) return c.reply('🛤️ Your pathway: *' + c.u.pathway + '*'); const k = find(Object.keys(PATHS), c.args[0]); if (!k) return c.reply('Choose once: ' + P + 'pathway <name>\nSee ' + P + 'pathways'); c.u.pathway = k; db.save(); return c.reply('🛤️ You now walk the *' + k + '* pathway.'); });
reg.add('affinity', 'ORIGIN', c => { const mine = H.of(c.u).affinity; return c.reply('🔥 Yours: *' + (mine || '—') + '*\n\n' + Object.entries(MATCH).map(e => e[0] + ': strong vs ' + e[1][0] + ', weak to ' + e[1][1]).join('\n')); });
reg.add(['achievements', 'achievement', 'badges'], 'ACHIEVEMENTS', c => { const news = unlock(c.u); return c.reply((news.length ? news.join('\n') + '\n\n' : '') + '🏆 *ACHIEVEMENTS*\n' + ACH.map(a => (c.u.achievements[a[0]] ? '✅ ' : '🔒 ') + a[0] + ': ' + a[1] + ' (' + Math.min(a[2](c.u), a[3]) + '/' + a[3] + ')').join('\n')); });
