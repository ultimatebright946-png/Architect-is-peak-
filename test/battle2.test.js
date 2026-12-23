const H = require('./helpers'), test = require('node:test'), assert = require('node:assert');
process.env.DATA_DIR = H.tmpDir('battle2');
require('../commands/battle2');
const reg = require('../lib/registry'), db = require('../lib/db'), C = require('../lib/combat');
test('stand move works in a duel and seat skills are holder-only', async () => {
  const a = db.getUser('2348000000011@s.whatsapp.net'), b = db.getUser('2348000000012@s.whatsapp.net'), out = [];
  C.challenge(a, b, 'g'); const f = C.accept(b).fight, u = f.p[f.turn].uid === a.id ? a : b;
  u.stand = { abilities: ['A', 'B', 'C', 'D'], stats: { Power: 80 } };
  await reg.get('s1').fn({ u, reply: t => out.push(t) }); assert.match(out[0], /invokes \*A\*/);
  await reg.get('madnessroar').fn({ u, reply: t => out.push(t) }); assert.match(out[1], /Only the Monarch of Chaos/);
});
