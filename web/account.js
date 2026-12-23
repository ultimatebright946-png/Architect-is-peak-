const main = document.getElementById('main'), codeForm = document.getElementById('code'), msg = document.getElementById('msg');
const page = document.body.dataset.page;
let ticket = null;
async function send(form, path, body) {
  const btn = form.querySelector('button'); btn.disabled = true; msg.textContent = '';
  try {
    const res = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' }, body: JSON.stringify(body) });
    const r = await res.json(); if (!r.ok) msg.textContent = r.msg || 'That did not work. Try again.';
    return r;
  } catch (e) { msg.textContent = 'Could not reach the server. Check your connection.'; return { ok: false }; } finally { btn.disabled = false; }
}
function askCode(text) { main.hidden = true; codeForm.hidden = false; msg.textContent = text || 'Check WhatsApp for your code.'; }
main.onsubmit = async e => {
  e.preventDefault(); const data = Object.fromEntries(new FormData(main));
  const r = await send(main, '/api/auth/' + page, data); if (!r.ok) return;
  if (page === 'register') { main.dataset.number = data.number; askCode(r.msg); }
  else if (r.need2fa) { ticket = r.ticket; askCode(r.msg); }
  else location.href = '/app.html';
};
codeForm.onsubmit = async e => {
  e.preventDefault(); const code = new FormData(codeForm).get('code').trim();
  const r = await send(codeForm, page === 'register' ? '/api/auth/verify' : '/api/auth/2fa/verify', page === 'register' ? { number: main.dataset.number, code } : { ticket, code });
  if (r.ok) location.href = '/app.html';
};
