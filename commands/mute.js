'use strict';
// .mute 5m | .mute off : silences the Architect's chat replies in this group for a while (admins only).
const reg = require('../lib/registry'), db = require('../lib/db'), A = require('../lib/architect');
const UNIT = { s: 1000, m: 60000, h: 3600000 };
reg.add(['mute'], 'ADMIN', c => {
  if (!c.isGroup) return c.reply('Only in groups');
  const a = String(c.args[0] || '').toLowerCase();
  if (a === 'off' || a === 'unmute') { A.cfg(c.jid).mutedUntil = 0; db.save(); return c.reply('🔊 The Architect is back.'); }
  const m = /^(\d+)(s|m|h)?$/.exec(a);
  const ms = m ? Number(m[1]) * UNIT[m[2] || 'm'] : 0;
  if (!(ms > 0) || ms > 86400000) return c.reply('Use: .mute 5m (1s to 24h), or .mute off');
  A.cfg(c.jid).mutedUntil = Date.now() + ms; db.save();
  return c.reply('🔇 The Architect is muted here for ' + a + '. Commands still work.');
}, 'Mute the Architect in this group for a while', { usage: 'mute <5m|off>' });
