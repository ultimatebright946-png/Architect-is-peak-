const test = require('node:test'), assert = require('node:assert');
process.env.ARCH_DM_WAIT_MS = '5';
const AI = require('../lib/ai'); AI.chat = async () => null; AI.enabled = () => true;
const CONV = require('../lib/conversation');
test('when the model returns nothing, an addressed message still gets a reply', async () => {
  const said = [];
  const c = CONV.create({ send: { say: async (j, t) => said.push(t) }, fallback: () => 'built-in', log: () => {} });
  c.onMessage({ chatId: 'x', kind: 'dm', person: 'p', text: 'hello' });
  await new Promise(r => setTimeout(r, 80));
  assert.deepEqual(said, ['built-in']);
});
