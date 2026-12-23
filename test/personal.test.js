const H = require('./helpers'), test = require('node:test'), assert = require('node:assert');
process.env.DATA_DIR = H.tmpDir('personal');
require('../commands/personal');
const reg = require('../lib/registry'), db = require('../lib/db'), HU = require('../lib/hunter');
test('class is chosen once and signature skills differ', async () => {
  const say = async (n, u, full = '') => { let t; await reg.get(n).fn({ u, full, args: full.split(' '), reply: x => { t = x; } }); return t; };
  const a = db.getUser('2348000000201@s.whatsapp.net'), b = db.getUser('2348000000202@s.whatsapp.net');
  const id = require('../lib/classes').LIST[1].id;
  await say('chooseclass', a, id); assert.equal(HU.of(a).cls, id); assert.match(await say('chooseclass', a, id), /already/);
  assert.notEqual(await say('myskill', a), await say('myskill', b));
});
