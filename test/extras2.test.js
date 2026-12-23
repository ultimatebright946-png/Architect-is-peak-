const H = require('./helpers'), test = require('node:test'), assert = require('node:assert');
process.env.DATA_DIR = H.tmpDir('extras2');
require('../commands/extras2');
const reg = require('../lib/registry'), db = require('../lib/db'), HU = require('../lib/hunter');
test('every new command runs; divisions keep their counts', async () => {
  const u = db.getUser('2348000000021@s.whatsapp.net'), out = [];
  const run = (n, full = '') => reg.get(n).fn({ u, full, args: full.split(' ').filter(Boolean), sender: u.id, target: () => null, reply: t => out.push(t) });
  HU.of(u).shadows = [{ power: 1 }, { power: 1 }, { power: 1 }];
  for (const n of 'races titles bonds catch pokemon party switch pc1 pc2 pc3 pc4 divisions vs cc powerscale battlecard equipbadge forgeskill'.split(' ')) await run(n);
  await run('pathway' in {} ? 'pathway' : 'dcreate'); await run('dassign', 'd1 3'); await run('dsplit', 'd1 1'); await run('dmerge', 'd1 d2'); await run('drename', 'd1 Vanguard'); await run('d1', 'forward');
  assert.equal(u.divisions.D1.count, 3); assert.match(out.at(-1), /forward/);
});
