const H = require('./helpers'), test = require('node:test'), assert = require('node:assert');
process.env.DATA_DIR = H.tmpDir('war');
require('../commands/war');
const reg = require('../lib/registry'), db = require('../lib/db'), G = require('../lib/guilds'), C = require('../lib/combat');
test('guild war runs match by match to a winner', async () => {
  const us = [1, 2, 3, 4].map(i => db.getUser('234800000005' + i + '@s.whatsapp.net', 'P' + i));
  us.forEach(u => { u.coins = 1e7; });
  assert.ok(G.create(us[0], 'Alpha', 'AAA').ok); assert.ok(G.create(us[1], 'Beta', 'BBB').ok);
  G.join(us[2], 'Alpha'); G.join(us[3], 'Beta');
  let last = '';
  const run = (u, full) => reg.get('guildwars').fn({ u, full, args: full.split(' '), jid: 'g', reply: t => { last = t; }, msg: null });
  await run(us[0], 'Beta'); await run(us[1], 'accept'); assert.match(last, /MATCH BEGIN/);
  for (let i = 0; i < 2; i++) { const u = us.find(x => C.fightOf(x)), f = C.fightOf(u); last = C.forfeit(f).text; us.forEach(x => C.fightOf(x)); }
  assert.match(last, /wins the war|draw/);
});
