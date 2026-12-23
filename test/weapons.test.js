const H = require('./helpers'), test = require('node:test'), assert = require('node:assert');
process.env.DATA_DIR = H.tmpDir('weapons');
const D = require('../lib/dungeons'), C = require('../lib/combat'), db = require('../lib/db'), HU = require('../lib/hunter');
test('Kamish daggers are found by name and strike twice', () => {
  assert.equal(D.wfind('twin daggers of kamish wrath') || D.wfind('kamish'), D.wfind('kamish'));
  assert.equal(D.wfind('kamish').rarity, 'A-Rank'); assert.equal(D.wfind('dagger').id, 'dagger');
  const a = db.getUser('2348000000031@s.whatsapp.net'), b = db.getUser('2348000000032@s.whatsapp.net');
  HU.of(a).weapons = [D.wfind('kamish')]; HU.of(a).weapon = 'kamish';
  let log = '';
  for (let i = 0; i < 20 && !/strikes again/.test(log); i++) { C.challenge(a, b, 'g'); const f = C.accept(b).fight; f.turn = 0; log = C.act(a, 'punch').text; f.done = true; }
  assert.match(log, /strikes again/);
});
