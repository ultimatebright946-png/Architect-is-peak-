'use strict';
// The Second Throne (Zarkiel) and dungeon throws. Loaded last.
//   .setsecondthrone @player     Creator only: the player becomes Zarkiel (one at a time)
//   .removesecondthrone          Creator only: Zarkiel is removed
//   .throwdungeon @player [time] Creator or Zarkiel: the player becomes a dungeon fighter (half stats)
//   .releasedungeon @player      Creator or Zarkiel: the player is released
// Time uses the mute format: 30s, 10m, 2h, 3d, 1w, 2mon, 1yrs. No time means until released.
const reg = require('../lib/registry'), db = require('../lib/db'), RO = require('../lib/roles'), MU = require('../lib/mute');
const P = process.env.PREFIX || '.';
const realOnly = fn => c => (RO.isRealCreator(c.u) ? fn(c) : c.reply('🔒 Only the Creator can do that.'));
const staffOnly = fn => c => (RO.isOwner(c.u) ? fn(c) : c.reply('🔒 Only the Creator and Zarkiel can do that.'));
const tgt = c => { const t = c.target && c.target(); return t ? db.getUser(db.resolve(t)) : null; };
// the words after the tag, e.g. "10m" in ".throwdungeon @player 10m"
const after = c => (c.args || []).filter(a => !String(a).startsWith('@')).join(' ').trim();

reg.add(['setsecondthrone'], 'THRONE', realOnly(c => {
  const t = tgt(c); if (!t) return c.reply('Use: ' + P + 'setsecondthrone @player');
  if (RO.isRealCreator(t)) return c.reply('The Creator cannot take the Second Throne.');
  db.data.secondThrone = t.id; db.save();
  return c.reply('👑 *' + t.name + '* now holds the Second Throne as *Zarkiel*. Zarkiel has the Creator\'s powers.', [c.target()]);
}), 'Creator: give the Second Throne (Zarkiel) to a player', { usage: 'setsecondthrone @player' });

reg.add(['removesecondthrone'], 'THRONE', realOnly(c => {
  if (!db.data.secondThrone) return c.reply('The Second Throne is already empty.');
  db.data.secondThrone = null; db.save();
  return c.reply('The Second Throne is empty. Zarkiel has been removed.');
}), 'Creator: remove Zarkiel from the Second Throne', { usage: 'removesecondthrone' });

reg.add(['throwdungeon'], 'THRONE', staffOnly(c => {
  const t = tgt(c); if (!t) return c.reply('Use: ' + P + 'throwdungeon @player [time]\nTime: 30s, 10m, 2h, 3d, 1w, 2mon, 1yrs. No time means until released.');
  if (RO.isRealCreator(t)) return c.reply('The Creator cannot be thrown into a dungeon.');
  const txt = after(c); let ms = 0;
  if (txt) { ms = MU.parseDuration(txt); if (!ms) return c.reply('I did not understand the time. Use 30s, 10m, 2h, 3d, 1w, 2mon or 1yrs.'); }
  t.dungeonThrow = { until: ms ? Date.now() + ms : 0, by: c.u.name, at: Date.now() }; db.save();
  return c.reply('🌀 *' + t.name + '* has been thrown into a dungeon. They are a dungeon fighter ' + (ms ? 'for ' + MU.human(ms) : 'until released') + '.', [c.target()]);
}), 'Creator or Zarkiel: throw a player into a dungeon as a dungeon fighter', { usage: 'throwdungeon @player [time]' });

reg.add(['releasedungeon'], 'THRONE', staffOnly(c => {
  const t = tgt(c); if (!t) return c.reply('Use: ' + P + 'releasedungeon @player');
  if (!t.dungeonThrow) return c.reply(t.name + ' is not in a dungeon.');
  delete t.dungeonThrow; db.save();
  return c.reply('🚪 *' + t.name + '* has been released from the dungeon.', [c.target()]);
}), 'Creator or Zarkiel: release a player from the dungeon', { usage: 'releasedungeon @player' });

// .monarchboard: every Monarch and Ruler, ranked by power from strongest to weakest
reg.add(['monarchboard', 'rulerboard', 'monarchleaderboard'], 'THRONE', c => {
  const MON = require('../lib/monarchs'), H = require('../lib/hunter');
  const rows = MON.holders().map(u => ({ u, seat: MON.seatOf(u), p: H.power(u) })).sort((a, b) => b.p - a.p);
  if (!rows.length) return c.reply('No Monarchs or Rulers have been appointed yet.');
  return c.reply('👑 *MONARCH & RULER RANKINGS* (strongest to weakest)\n\n' + rows.map((r, i) => (i + 1) + '. ' + r.u.name + ' · ' + r.seat.title + ' · power ' + r.p).join('\n'));
}, 'Monarchs and Rulers ranked by power, strongest first', { usage: 'monarchboard' });
