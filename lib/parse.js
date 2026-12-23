'use strict';
// Reads the model's reply and catches repeats and loops.
const norm = t => String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function repeats(bubbles, own, n) { const mine = own.slice(-n).map(norm).filter(Boolean); return bubbles.some(b => { const x = norm(b); return x.length > 6 && mine.some(m => m === x || (x.length > 14 && (m.indexOf(x) > -1 || x.indexOf(m) > -1))); }); }
function inLoop(bubbles, own) { const f = b => norm(b).split(' ').slice(0, 3).join(' '); const last = own.slice(-3).map(f); return bubbles.length > 0 && last.length === 3 && last.every(x => x && x === f(bubbles[0])); }
function stripTags(t) { return String(t || '').replace(/@\d{6,}/g, '').replace(/^\s*(architect|the architect|bot)\s*:\s*/i, '').trim(); }
function parse(raw, c) {
  const t = String(raw || '').trim();
  if (!t || /^SILENT\b/i.test(t)) return { action: 'silent', bubbles: [] };
  const rx = /^REACT\s+(\S+)/i.exec(t); if (rx) return { action: 'react', bubbles: [rx[1]] };
  const bubbles = t.split(/\n\s*---+\s*\n/).map(stripTags).filter(Boolean).slice(0, c.maxBubbles).map(b => b.slice(0, c.maxChars));
  return bubbles.length ? { action: 'reply', bubbles } : { action: 'silent', bubbles: [] };
}

module.exports = { parse, repeats, inLoop };
