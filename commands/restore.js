'use strict';
// .rc makes a 5-character restore code that carries a player's progress to the new bot.
// .redeem <code> is for the new bot, which is not live yet. In this bot it only replies.
const crypto = require('crypto'), reg = require('../lib/registry'), db = require('../lib/db'), H = require('../lib/hunter');
const P = process.env.PREFIX || '.';
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0, O, 1 or I, so the code is easy to read out
const newCode = () => { let s = ''; for (let i = 0; i < 5; i++) s += ALPHA[crypto.randomInt(0, ALPHA.length)]; return s; };

reg.add(['rc'], 'PLAYER', c => {
  const u = c.u, h = H.of(u);
  db.data.restoreCodes = db.data.restoreCodes || {};
  // one live code per player: a new one cancels the old one
  Object.keys(db.data.restoreCodes).forEach(k => { if (db.data.restoreCodes[k].owner === u.id) delete db.data.restoreCodes[k]; });
  let code; do { code = newCode(); } while (db.data.restoreCodes[code]);
  db.data.restoreCodes[code] = { owner: u.id, name: u.name, at: Date.now(), level: u.level || 1, coins: u.coins || 0, points: H.points(u), attr: Object.assign({}, h.attr), rank: H.rankOf(u).name };
  db.save();
  return c.reply('🔑 Your restore code: *' + code + '*\nIt carries your level, rank, coins, unspent points and stats. Once the new bot is live, send ' + P + 'redeem ' + code + ' there. Making a new code cancels this one.');
}, 'Make a restore code for the new bot', { usage: 'rc' });

reg.add(['redeem'], 'PLAYER', c => c.reply('Madoka: baka'), 'Redeem a restore code (works in the new bot)', { usage: 'redeem <code>' });
