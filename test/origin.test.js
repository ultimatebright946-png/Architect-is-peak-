const H = require('./helpers'), test = require('node:test'), assert = require('node:assert');
process.env.DATA_DIR = H.tmpDir('origin');
require('../commands/origin');
const reg = require('../lib/registry'), db = require('../lib/db');
test('a stand is chosen once, stays in budget, and unlocks once', async () => {
  const u = db.getUser('2348000000001@s.whatsapp.net'), out = [];
  const run = (n, full) => reg.get(n).fn({ u, full, args: full.split(' '), reply: t => out.push(t) });
  await run('standcreate', 'A | B | 1 | 2 | 3 | 4');
  assert.equal(Object.values(u.stand.stats).reduce((a, b) => a + b), 400);
  assert.match(out[0], /Unlocked/);
  await run('standawaken', 'The World'); assert.equal(u.stand.name, 'A');
  await run('achievements', ''); assert.doesNotMatch(out[2], /Unlocked \*/);
  await run('pathway', 'void'); assert.equal(u.pathway, 'Void');
});
