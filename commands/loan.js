'use strict';
const reg = require('../lib/registry'), L = require('../lib/loan');
const P = process.env.PREFIX || '.';
const say = (c, r) => c.reply((r.ok ? '✅ ' : '❌ ') + r.msg);
reg.add(['loan', 'borrow'], 'ECONOMY', c => {
  const sub = String(c.args[0] || '').toLowerCase();
  if (sub === 'request') return say(c, L.take(c.u, c.args[1], c.args[2]));
  if (sub === 'repay') return say(c, L.repay(c.u, c.args[1]));
  if (sub === 'status') return c.reply(L.status(c.u));
  if (sub === 'cards') return c.reply(L.cardList(c.u));
  return c.reply(L.menu(P));
}, 'System loans, staked on a card', { usage: 'loan request <amount> <card index>' });
reg.add(['repay', 'payloan'], 'ECONOMY', c => say(c, L.repay(c.u, c.args[0])), 'Repay your loan', { usage: 'repay [amount|all]' });
reg.add(['debt', 'myloan'], 'ECONOMY', c => c.reply(L.status(c.u)), 'See what you owe');
