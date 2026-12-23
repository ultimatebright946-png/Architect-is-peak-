const H = require('./helpers'), test = require('node:test'), assert = require('node:assert');
process.env.DATA_DIR = H.tmpDir('creator2');
require('../commands/creator2');
const reg = require('../lib/registry'), db = require('../lib/db'), Races = require('../lib/races');
test('creator tools are locked to the creator; new races resolve', async () => {
  const u = db.getUser('2348000000041@s.whatsapp.net'), out = [];
  const run = isOwner => reg.get('givetitle').fn({ u, isOwner, args: ['Tester'], target: () => null, reply: t => out.push(t) });
  await run(false); assert.equal(u.title === 'Tester', false); await run(true); assert.equal(u.title, 'Tester');
  assert.equal(Races.get('chrono sapien').id, 'chronosapien'); assert.equal(Races.get('celestial').id, 'celestial');
});
