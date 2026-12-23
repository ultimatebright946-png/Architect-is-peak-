// Extra Creator-only tools. Creator = the bot owner, same rule as the other creator commands.
const reg = require('../lib/registry'), db = require('../lib/db'), D = require('../lib/dungeons'), H = require('../lib/hunter'), RO = require('../lib/roles');
const P = process.env.PREFIX || '.';
const isCreator = c => !!(c.isOwner || (c.u && RO.isOwner(c.u)));
// .cmd @player value  (no tag = yourself)
function add(name, usage, fn) {
  reg.add(name, 'CREATOR', c => {
    if (!isCreator(c)) return c.reply('🔒 Only the Creator can do that.');
    const jid = c.target && c.target(), u = jid ? db.getUser(jid) : c.u;
    const value = c.args.filter(a => !/^@/.test(a) && !/^\+?\d{6,}$/.test(a)).join(' ').trim();
    const done = fn(u, value);
    if (!done) return c.reply('Use: ' + P + name + ' ' + usage);
    db.save(); return c.reply('👑 ' + u.name + ': ' + done);
  });
}
add('giveweapon', '@player <weapon>', (u, v) => { const w = D.wfind(v); if (!w) return null; const h = H.of(u); h.weapons = h.weapons || []; if (!h.weapons.some(x => x.id === w.id)) h.weapons.push({ id: w.id, name: w.name, rarity: w.rarity, atk: w.atk }); h.weapon = w.id; return 'now wields ' + w.name; });
add('resetstand', '@player', u => { delete u.stand; return 'stand cleared'; });
add('resetpathway', '@player', u => { delete u.pathway; delete u.forged; return 'pathway cleared'; });
add('givetitle', '@player <title>', (u, v) => { if (!v) return null; u.title = v.slice(0, 40); return 'title is now ' + u.title; });
add('givepokemon', '@player <name>', (u, v) => { if (!/^[a-z]{3,20}$/i.test(v)) return null; const n = v[0].toUpperCase() + v.slice(1).toLowerCase(); if (!['Charmander', 'Squirtle', 'Bulbasaur', 'Pikachu', 'Gastly', 'Machop', 'Dratini', 'Eevee'].includes(n)) return null; u.party = u.party || []; if (u.party.length >= 6) return null; u.party.push(n); u.pokemon = u.party[u.active || 0]; return 'received ' + n; });
add('givesoldiers', '@player <number>', (u, v) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 100000) return null; const h = H.of(u); h.shadows = h.shadows || []; for (let i = 0; i < n; i++) h.shadows.push({ name: 'Soldier', power: 1, from: 'Creator' }); return '+' + n + ' soldiers'; });
add('unlockplayer', '@player', u => { H.of(u).lockUntil = 0; return 'unbound'; });
