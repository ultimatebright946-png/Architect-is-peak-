'use strict';
// .mute @person [5m | 2 hrs | 1 mon | 3 yrs] : deletes the replied-to message and mutes that person in this group.
// Without a duration the mute lasts forever. .unmute @person cancels it.
// Only group admins, Monarchs, Rulers and the Creator can mute or unmute.
const reg = require('../lib/registry'), G = require('../lib/groups'), M = require('../lib/mute'), MON = require('../lib/monarchs');
const num = jid => String(jid || '').split('@')[0];
async function allowed(c) {
  if (c.isOwner || MON.seatOf(c.u)) return true;
  const g = await G.check(c, false); return !!g.ok;
}
async function deleteReplied(c) {
  if (!c.quotedId || !c.quotedSender) return false;
  const g = await G.check(c, true); if (!g.ok) return false;
  await c.sock.sendMessage(c.jid, { delete: { remoteJid: c.jid, fromMe: false, id: c.quotedId, participant: c.quotedSender } }).catch(() => {});
  return true;
}
reg.add(['mute'], 'ADMIN', async c => {
  if (!c.isGroup) return c.reply('Only in groups.');
  if (!(await allowed(c))) return c.reply('🔒 Only admins, Monarchs, Rulers and the Creator can mute.');
  const target = c.target && c.target();
  if (!target) return c.reply('Reply to a message or tag someone: .mute @person 5m  (no time = forever)');
  const ms = M.parseDuration(c.args.join(' '));
  const deleted = await deleteReplied(c);
  M.setMute(c.jid, target, ms, c.sender);
  return c.reply('🔇 @' + num(target) + ' is muted ' + (ms ? 'for ' + M.human(ms) : 'forever') + '.' + (deleted ? ' Their message was deleted.' : ''), [target]);
}, 'Mute a person in this group, deleting their messages', { usage: 'mute @person [5m|2 hrs|1 mon|3 yrs]' });
reg.add(['unmute'], 'ADMIN', async c => {
  if (!c.isGroup) return c.reply('Only in groups.');
  if (!(await allowed(c))) return c.reply('🔒 Only admins, Monarchs, Rulers and the Creator can unmute.');
  const target = c.target && c.target();
  if (!target) return c.reply('Tag the person: .unmute @person');
  if (!M.clearMute(c.jid, target)) return c.reply('@' + num(target) + ' is not muted.', [target]);
  return c.reply('🔊 @' + num(target) + ' can talk again.', [target]);
}, 'Unmute a person in this group', { usage: 'unmute @person' });
