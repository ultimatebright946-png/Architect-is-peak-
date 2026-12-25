'use strict';
// .stats: the status window in the boxed layout, with the profile picture when there is one.
// Loaded after the hunter commands so it replaces the older 'stats' window.
const reg = require('../lib/registry'), H = require('../lib/hunter'), M = require('../lib/media');

// small-capital letters, as used in the window's title
const SC = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
const sc = s => String(s || '').replace(/[a-z]/gi, ch => SC[ch.toLowerCase()] || ch);

// the stand's stats are numbers out of a 400 budget spread over five stats; show them as letter grades
const grade = v => (v >= 120 ? 'S' : v >= 100 ? 'A' : v >= 80 ? 'B' : v >= 60 ? 'C' : 'D');

function window(c) {
  const u = c.u, v = H.view(u), s = H.stats(u), st = u.stand, vit = H.vitals(u);
  const stand = st ? [
    '┃ ✫ 🗿 ɴᴀᴍᴇ: ' + st.name,
    '┃ ✫ ✦ ᴛʏᴘᴇ: ' + st.type,
    '┃ ✫ ✦ ᴘᴏᴡᴇʀ: ' + grade((st.stats || {}).Power || 0),
    '┃ ✫ ✦ sᴘᴇᴇᴅ: ' + grade((st.stats || {}).Speed || 0),
    '┃ ✫ ✦ ᴅᴜʀᴀʙɪʟɪᴛʏ: ' + grade((st.stats || {}).Durability || 0),
    '┃ ✫ ✦ sᴋɪʟʟ: ' + (st.abilities || []).slice(0, 2).join(' / '),
    '┃ ✫ ✦ ʟᴇᴠᴇʟ: ' + (st.level || 0),
  ] : ['┃ ✫ 🗿 ɴᴀᴍᴇ: No stand yet. Send .standawaken or .standcreate'];
  return [
    '╭━━〔 📊 sᴛᴀᴛᴜs ᴡɪɴᴅᴏᴡ · ' + sc(u.name) + ' 〕━━┈⊷',
    '┃ ✫ 👋 ɴᴀᴍᴇ: ' + u.name,
    '┃ ✫ 🎖️ ʀᴀɴᴋ: ' + v.rank + ' · Lv ' + u.level + (H.thrown(u) ? ' · ᴅᴜɴɢᴇᴏɴ ꜰɪɢʜᴛᴇʀ' : ''),
    '┃ ✫ 🌑 ʀᴀᴄᴇ: ' + v.race,
    '┃ ✫ 🌌 ᴄʟᴀss: ' + v.cls,
    '┃ ✫ ❤️ ʜᴘ: ' + vit.hp + '/' + vit.maxHp,
    '┃ ✫ 🔵 ᴍᴘ: ' + (H.mon(u) ? '∞' : vit.mp + '/' + vit.maxMp),
    '┃ ✫ ✨ xᴘ: ' + u.xp + '/' + u.xpNeeded,
    '┃ ✫ 🪙 ɢᴏʟᴅ: ' + (u.coins || 0),
    '╰━━━━━━━━━━━━┈⊷',
    '',
    '╭━━〔 ⚔️ sᴛᴀᴛs 〕━━┈⊷',
    '┃ ✫✧│ 💪 STR: ' + s.str,
    '┃ ✫✧│ 🏃 AGI: ' + s.agi,
    '┃ ✫✧│ 🧠 INT: ' + s.int,
    '┃ ✫✧│ 🛡️ VIT: ' + s.vit,
    '┃ ✫✧│ 🧱 DEF: ' + s.def,
    '┃ ✫✧│ ✨ CHA: ' + s.eva,
    '┃ ✫✧│ 🍀 LUK: ' + Math.round(s.crit),
    '┃ ✫✧│ 📍 sᴛᴀᴛ ᴘᴏɪɴᴛs: ' + H.points(u),
    '╰━━━━━━━━━━━━┈⊷',
    '',
    '╭━━〔 🗿 sᴛᴀɴᴅ 〕━━┈⊷',
    ...stand,
    '╰━━━━━━━━━━━━┈⊷',
  ].join('\n');
}

reg.add(['stats', 'statuswindow', 'window'], 'HUNTER', async c => {
  const text = window(c);
  const pic = c.sock && !c.web ? await M.pfp(c.sock, c.u.id).catch(() => null) : null;
  if (pic) return c.sock.sendMessage(c.jid, { image: pic, caption: text }, { quoted: c.msg });
  return c.reply(text);
}, 'Your status window: stats, rank, stand and points', { usage: 'stats' });
