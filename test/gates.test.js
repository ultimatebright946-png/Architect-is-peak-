const H = require('./helpers'), test = require('node:test'), assert = require('node:assert');
process.env.DATA_DIR = H.tmpDir('gates');
process.env.GUILDWAR_GC = '1111111111@g.us'; process.env.GAMBLE_GC = '2222222222@g.us';
require('../commands/economy'); require('../commands/gamble'); require('../commands/hunter'); require('../commands/war');
const G = require('../lib/gates'), reg = require('../lib/registry');
test('each special group takes only its own commands', async () => {
  await G.ensure(null);
  const war = '1111111111@g.us', bet = '2222222222@g.us', other = '3333333333@g.us';
  const gamble = reg.entries().find(e => /gambl|casino/i.test(e.cat)); assert.ok(gamble, 'gamble commands found');
  assert.equal(G.check('punch', war), null); assert.equal(G.check('bal', war), null); assert.equal(G.check('menu', war), ''); assert.equal(G.check(gamble.main, war), '');
  assert.equal(G.check(gamble.main, bet), null); assert.equal(G.check('punch', bet), '');
  assert.ok(G.check('guildwars', other)); assert.ok(G.check(gamble.main, other)); assert.equal(G.check('punch', other), null);
});
