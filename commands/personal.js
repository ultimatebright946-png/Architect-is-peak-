// Choose-once class and pokemon, a signature skill unique to each player, Creator affinity control, and your own GIFs on commands.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const reg = require('../lib/registry'), db = require('../lib/db'), H = require('../lib/hunter'), Classes = require('../lib/classes'), C = require('../lib/combat'), RO = require('../lib/roles');
const P = process.env.PREFIX || '.';

reg.add('chooseclass', 'ORIGIN', c => {
  if (c.u.classChosen) return c.reply('You already chose your class. Only the Creator can change it now.');
  const cl = c.full && Classes.get(c.full); if (!cl) return c.reply('Use: ' + P + 'chooseclass <name>. See ' + P + 'classes. You choose once.');
  H.of(c.u).cls = cl.id; c.u.classChosen = true; db.save(); return c.reply(cl.icon + ' Your class is now *' + cl.name + '*.');
});
const STARTERS = ['Charmander', 'Squirtle', 'Bulbasaur', 'Pikachu', 'Gastly', 'Machop', 'Dratini', 'Eevee'];
reg.add(['choosepokemon', 'starter'], 'POKEMON', c => {
  if (c.u.starter || (c.u.party || []).length) return c.reply('You already have a partner. Use ' + P + 'catch for more.');
  const n = STARTERS.find(x => x.toLowerCase() === c.full.trim().toLowerCase()); if (!n) return c.reply('Choose once: ' + P + 'choosepokemon <name>\n' + STARTERS.join(', '));
  c.u.starter = n; c.u.party = [n]; c.u.active = 0; c.u.pokemon = n; db.save(); return c.reply('🐾 *' + n + '* is your partner.');
});

// The same player always gets the same move; different players get different names, strength and effects.
const FIRST = ['Silent', 'Crimson', 'Hollow', 'Radiant', 'Savage', 'Frozen', 'Howling', 'Eternal', 'Broken', 'Gilded', 'Venomous', 'Astral', 'Iron', 'Feral', 'Sacred', 'Ashen'];
const LAST = ['Fang', 'Requiem', 'Tempest', 'Verdict', 'Lotus', 'Guillotine', 'Comet', 'Oath', 'Maelstrom', 'Talon', 'Eclipse', 'Crown', 'Torrent', 'Reaver', 'Halo', 'Spiral'];
function signature(u) {
  const d = crypto.createHash('sha256').update(u.id).digest(), h = H.of(u), status = ['burn', 'bleed', 'poison', 'freeze', 'stun', null][d[2] % 6];
  return { name: FIRST[d[0] % 16] + ' ' + (h.affinity || '') + ' ' + LAST[d[1] % 16], pct: (8 + (d[3] % 9) + Math.min(4, Math.floor(u.level / 50))) / 100, status, mp: 25 + d[4] % 30, cd: 2 + d[5] % 3 };
}
reg.add(['myskill', 'signature'], 'ORIGIN', c => {
  const s = signature(c.u);
  if (C.fightOf(c.u)) return c.reply(C.act(c.u, 'power', Object.assign({ id: 'signature' }, s)).text);
  return c.reply('✨ *' + s.name + '*\nDamage: ' + Math.round(s.pct * 100) + '% of enemy HP\nEffect: ' + (s.status || 'none') + '\nMana ' + s.mp + ' · cooldown ' + s.cd + '\nUse ' + P + 'myskill during a fight.');
});

reg.add('setaffinity', 'CREATOR', c => {
  if (!(c.isOwner || (c.u && RO.isOwner(c.u)))) return c.reply('🔒 Only the Creator can do that.');
  const jid = c.target && c.target(), u = jid ? db.getUser(jid) : c.u, word = c.args[c.args.length - 1] || '';
  const a = H.AFFINITIES.map(x => x.name || x).find(x => x.toLowerCase() === word.toLowerCase());
  if (!a) return c.reply('Use: ' + P + 'setaffinity @player <affinity>\n' + H.AFFINITIES.map(x => x.name || x).join(', '));
  H.of(u).affinity = a; db.save(); return c.reply('👑 ' + u.name + ' now has ' + a + ' affinity.');
});

// ----- your own GIFs: media/gifs/<command>.mp4 or .gif -----
const DIR = path.join(__dirname, '..', 'media', 'gifs');
function gifFor(names) {
  for (const n of names) {
    if (!/^\w+$/.test(n || '')) continue;
    const mp4 = path.join(DIR, n + '.mp4'), gif = path.join(DIR, n + '.gif');
    if (fs.existsSync(mp4)) return mp4;
    if (fs.existsSync(gif)) {
      try { let bin = 'ffmpeg'; try { bin = require('ffmpeg-static') || bin; } catch (e) {} execFileSync(bin, ['-y', '-i', gif, '-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', mp4], { stdio: 'ignore', timeout: 30000 }); return mp4; } catch (e) { console.log('[gifs] could not convert ' + n + '.gif'); }
    }
  }
  return null;
}
for (const entry of reg.entries()) {
  const original = entry.fn;
  entry.fn = c => {
    const file = c.sock && !c.web && c.platform !== 'discord' && gifFor([c.cmd, entry.main]);
    if (!file) return original(c);
    let used = false;
    const media = (text, mentions) => { used = true; return c.sock.sendMessage(c.jid, { video: { url: file }, gifPlayback: true, caption: text || '', mentions }, { quoted: c.msg }); };
    const sock = Object.assign({}, c.sock, { sendMessage: (jid, m, o) => (!used && jid === c.jid && (m.text || m.image || m.video) ? media(m.text || m.caption, m.mentions) : c.sock.sendMessage(jid, m, o)) });
    return original(Object.assign({}, c, { sock, reply: (t, ...rest) => (used ? c.reply(t, ...rest) : media(t, rest[0] && rest[0].mentions)) }));
  };
}

reg.add('addbot', 'GENERAL', c => c.reply('🤖 *ADD THE BOT TO YOUR GROUP*\nSend your request to the owner in the official group:\nhttps://chat.whatsapp.com/HbVMwUHU0p80iLPsAzNUGX'));
