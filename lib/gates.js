'use strict';
// The guild war group and the gamble group each accept only their own commands (plus .bal). Nobody is exempt.
const GG = require('./gamblegc'), reg = require('./registry');
const WAR = ['guildwars', 'gwars', 'guildwar'];
const FIGHT = ['punch', 'kick', 'slash', 'parry', 'dodge', 'jump', 'block', 'counter', 'charge', 'skill', 'ultimate', 'retreat', 'finish', 'transform', 's1', 's2', 's3', 's4', 'pc1', 'pc2', 'pc3', 'pc4', 'switch', 'myskill', 'signature'];
const BAL = ['bal', 'balance'];
const raw = () => String(process.env.GUILDWAR_GC || '').trim();
let warId = null;
async function ensure(sock) {
  const v = raw(), code = (/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9_-]+)/.exec(v) || [])[1];
  if (/@g\.us$/.test(v)) warId = v;
  else if (!warId && code && sock && sock.groupGetInviteInfo) { try { warId = (await sock.groupGetInviteInfo(code)).id; } catch (e) { console.log('[gates] could not read GUILDWAR_GC:', e.message); } }
  await GG.ensure(sock).catch(() => {});
}
// the join-info commands work in any chat, so people outside the gamble group can get its link
const INFO = ['gamblegc', 'casino', 'gcid'];
// returns null to run the command, '' to ignore it, or a line telling the person where to go
function check(name, jid) {
  const n = String(name).toLowerCase(), e = reg.get(n), main = (e && e.main) || n;
  const is = list => list.includes(n) || list.includes(main);
  if (is(INFO)) return null;
  const gamble = !!e && /gambl|casino/i.test(e.cat);
  if (warId && jid === warId) return is(WAR) || is(FIGHT) || is(BAL) ? null : '';
  if (GG.isOfficial(jid)) return gamble || is(BAL) ? null : '';
  if (is(WAR)) return raw() ? '🏰 Guild wars happen only in the guild war group.' + (/^http/.test(raw()) ? '\n' + raw() : '') : '🏰 Guild wars are closed. The owner has not set GUILDWAR_GC.';
  if (gamble) return GG.denied();
  return null;
}
module.exports = { check, ensure, FIGHT };
