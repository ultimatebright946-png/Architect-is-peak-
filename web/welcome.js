// old links into the app (and sign-in returns) keep working
if (location.hash.startsWith('#/') || location.search) location.replace('/app.html' + location.search + location.hash);
const tier = w => (w < 2 ? 'Mythic' : w < 6 ? 'Rare' : 'Common');
const el = (tag, text, parent) => { const e = document.createElement(tag); e.textContent = text; parent.appendChild(e); return e; };
const press = (box, b) => box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
const list = document.getElementById('races'), filters = document.getElementById('filters'), dossier = document.getElementById('dossier');
function open_(r, b) {
  press(list, b); dossier.textContent = '';
  el('div', r.icon, dossier).className = 'big'; el('h3', r.name, dossier); el('p', tier(r.weight) + ', ' + r.affinity + ' affinity', dossier); el('p', r.desc, dossier);
  el('p', 'Strengths: ' + r.adv.join(', '), dossier); el('p', 'Weaknesses: ' + r.dis.join(', '), dossier); el('p', 'Abilities: ' + r.special.join(', '), dossier);
}
function show(want) {
  list.textContent = '';
  window.RACES.filter(r => want === 'All' || tier(r.weight) === want).forEach((r, i) => { const b = el('button', r.icon + ' ' + r.name, list); b.onclick = () => open_(r, b); if (!i) open_(r, b); });
}
['All', 'Mythic', 'Rare', 'Common'].forEach((t, i) => { const b = el('button', t, filters); b.onclick = () => { press(filters, b); show(t); }; if (!i) b.click(); });
const S = window.SITE, $ = id => document.getElementById(id);
const duel = f => { $('duel').textContent = ['⚔️ ᴘᴠᴘ ᴅᴜᴇʟ · ʀᴏᴜɴᴅ 1', '', '╔═══『 🌍 ʙᴀᴛᴛʟᴇғɪᴇʟᴅ 』═══❖', '┃ 🏙️ ' + f.name, '┃ 🌦️ ' + f.sky, '┃ ✨ ' + f.up + ' +10%, ' + f.down + ' -10%', '╚═══════════════❖'].join('\n'); };
S.fields.forEach((f, i) => { const b = el('button', f.name, $('fields')); b.onclick = () => { press($('fields'), b); duel(f); }; if (!i) b.click(); });
S.seats.forEach(s => { const d = el('div', '', $('seats')); d.className = s.kind; el('strong', s.title, d); el('span', s.name, d); });
S.weapons.forEach(w => { const d = el('div', '', $('weapons')); el('strong', w.name, d); el('span', w.rank + ' · ' + w.atk + ' attack' + (w.note ? ' · ' + w.note : ''), d); });
function commands(q) {
  const box = $('cats'); box.textContent = ''; let n = 0;
  Object.keys(S.cmds).sort().forEach(cat => { const hit = S.cmds[cat].filter(c => c.includes(q)); if (!hit.length) return; n += hit.length;
    const d = el('details', '', box); d.open = !!q; el('summary', cat + ' (' + hit.length + ')', d); el('p', hit.map(c => '.' + c).join('   '), d); });
  $('count').textContent = n ? n + ' commands' : 'No command matches that.';
}
$('q').oninput = e => commands(e.target.value.trim().toLowerCase().replace(/^\./, ''));
commands('');
