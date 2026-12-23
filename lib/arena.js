'use strict';
// Battlefields, the PvP screen and the battle picture.
const fs = require('fs'), { execFile } = require('child_process');
const H = require('./hunter'), M = require('./media'), D = require('./dungeons');
// name, ground, weather, boosted element, weakened element, colour
const ENV = [['Post-Apocalyptic Seoul', 'Destroyed buildings', 'Falling ash', 'Dark', 'Light', '0x3a3a40'], ['Frozen Throne', 'Ice and broken crowns', 'Blizzard', 'Ice', 'Fire', '0x1d4e6b'], ['Lava Fields', 'Cracked rock, magma', 'Scorching heat', 'Fire', 'Ice', '0x6b1d0c'], ['Sunken City', 'Flooded streets', 'Heavy rain', 'Water', 'Fire', '0x0c3b4a'], ['Sky Temple', 'Floating stone', 'High winds', 'Wind', 'Earth', '0x4a6fa5'], ['Void Rift', 'Shattered space', 'Silent static', 'Void', 'Light', '0x24104a'], ['Jeju Ant Nest', 'Tunnels and eggs', 'Humid dark', 'Earth', 'Wind', '0x3b2a14'], ['Times Square at Midnight', 'Neon and glass', 'Storm clouds', 'Lightning', 'Water', '0x14213d']];
function start(f, users) {
  const e = ENV[Math.floor(Math.random() * ENV.length)]; f.env = e;
  f.p.forEach(p => { const u = users.find(x => x.id === p.uid); if (!u) return; const a = H.of(u).affinity; p.dmgPct = (p.dmgPct || 0) + (a === e[3] ? 10 : a === e[4] ? -10 : 0); });
}
const odds = f => { const s = f.p.map(x => Math.max(1, x.hp) * (1 + (x.dmgPct || 0) / 100) * (1 + x.lvl / 50)); return Math.round(s[0] / (s[0] + s[1]) * 100); };
// The PvP screen: zone, fighters, stands and odds, in the boxed layout.
function caption(f, users) {
  const [n, ground, sky] = f.env;
  const who = p => users.find(x => x.id === p.uid);
  const hpBar = (hp, max) => { const k = Math.max(0, Math.min(10, Math.floor(hp / max * 10))); return '▓'.repeat(k) + '▱'.repeat(10 - k); };
  const oddBar = pct => { const k = Math.max(0, Math.min(10, Math.round(pct / 10))); return '▮'.repeat(k) + '▯'.repeat(10 - k); };
  const fighter = (p, dot) => { const u = who(p), h = H.of(u), w = D.WEAPONS.find(x => x.id === h.weapon);
    return ['╭━━〔 ' + dot + ' ' + u.name + ' 〕━━┈⊷', '┃ ✫ 🎖️ ʀᴀɴᴋ: ' + H.rankOf(u).name + ' · Lv ' + u.level + ' · ' + H.race(u).name, '┃ ✫ ❤️ ʜᴘ: ' + p.hp + '/' + p.max + ' ' + hpBar(p.hp, p.max), '┃ ✫ 🔵 ᴍᴘ: ' + p.mp, '┃ ✫ 👊 ᴡᴇᴀᴘᴏɴ: ' + (w ? w.name : '—'), '┃ ✫ 🐾 ᴘᴇᴛ: ' + (u.pokemon || '—'), '╰━━━━━━━━━━━━┈⊷'].join('\n'); };
  const stand = (p, dot) => { const u = who(p), s = u.stand; return s ? ['┃ ✫ ' + dot + ' ' + u.name + "'s sᴛᴀɴᴅ: " + s.name, '┃ ✫ ✦ ᴛʏᴘᴇ: ' + s.type, '┃ ✫ ✦ sᴋɪʟʟ: ' + s.abilities[0]] : ['┃ ✫ ' + dot + ' ' + u.name + ': no stand']; };
  const pct = odds(f);
  return [
    '╭━━〔 ⚔️ ᴘᴠᴘ ᴅᴜᴇʟ · ʀᴏᴜɴᴅ ' + f.n + ' 〕━━┈⊷',
    '┃ ✫ 🌍 ᴢᴏɴᴇ: ' + n,
    '┃ ✫ ❄️ ᴛᴇʀʀᴀɪɴ: ' + ground + ' · ' + sky,
    '┃ ✫ 🔔 ᴛᴜʀɴ: ' + f.p[f.turn].name + ' moves first.',
    '╰━━━━━━━━━━━━┈⊷', '',
    fighter(f.p[0], '🔵'), '',
    fighter(f.p[1], '🔴'), '',
    '╭━━〔 🗿 sᴛᴀɴᴅs 〕━━┈⊷', ...stand(f.p[0], '🔵'), ...stand(f.p[1], '🔴'), '╰━━━━━━━━━━━━┈⊷', '',
    '╭━━〔 📊 ᴏᴅᴅs 〕━━┈⊷', '┃ ✫ 🔵 ' + f.p[0].name + ' ' + oddBar(pct) + ' ' + pct + '%', '┃ ✫ 🔴 ' + f.p[1].name + ' ' + oddBar(100 - pct) + ' ' + (100 - pct) + '%', '╰━━━━━━━━━━━━┈⊷', '',
    '⚡ Powered by EMILIA x THE ARCHITECT · SOLO LEVELING',
  ].join('\n');
}
async function picture(sock, f) {
  const files = [];
  try {
    const args = ['-y', '-f', 'lavfi', '-i', 'color=c=' + f.env[5] + ':s=720x360'];
    for (const p of f.p) { const b = await M.pfp(sock, p.uid); if (b) { const file = M.tmp('.jpg'); fs.writeFileSync(file, b); files.push(file); args.push('-i', file); } else args.push('-f', 'lavfi', '-i', 'color=c=0x777777:s=260x260'); }
    const out = M.tmp('.jpg'); files.push(out);
    const base = '[1]scale=260:260[a];[2]scale=260:260[b];[0][a]overlay=40:50[t];[t][b]overlay=420:50';
    let bin = 'ffmpeg'; try { bin = require('ffmpeg-static') || bin; } catch (e) {}
    const run = graph => new Promise((ok, no) => execFile(bin, args.concat('-filter_complex', graph, '-frames:v', '1', out), { timeout: 20000 }, e => (e ? no(e) : ok())));
    await run(base + ",drawtext=text=VS:fontcolor=white:fontsize=72:x=(w-tw)/2:y=(h-th)/2").catch(() => run(base));
    return fs.readFileSync(out);
  } catch (e) { console.log('[arena] picture failed:', e.message); return null; } finally { files.forEach(x => fs.rmSync(x, { force: true })); }
}
async function show(c, f, users, before) {
  const text = (before ? before + '\n\n' : '') + caption(f, users);
  const img = c.sock && !c.web ? await picture(c.sock, f) : null;
  if (img) return c.sock.sendMessage(c.jid, { image: img, caption: text }, { quoted: c.msg });
  return c.reply(text);
}
module.exports = { start, show, caption, odds, ENV };
