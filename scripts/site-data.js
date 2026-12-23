// Writes web/site-data.js from the bot itself. Run again after adding commands: node scripts/site-data.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
process.env.DATA_DIR = process.env.DATA_DIR || fs.mkdtempSync(path.join(require('os').tmpdir(), 'site-'));
const list = fs.readFileSync(path.join(root, 'index.js'), 'utf8').match(/\[([^\]]*)\]\.forEach\(f => require/g).join();
for (const [, f] of list.matchAll(/'(\w+)'/g)) require('../commands/' + f);
const reg = require('../lib/registry'), cmds = {};
for (const e of reg.entries()) if (!e.owner && !/owner|creator|staff|admin/i.test(e.cat) && e.platforms.includes('whatsapp')) (cmds[e.cat.toUpperCase()] = cmds[e.cat.toUpperCase()] || []).push(e.main);
const data = { cmds,
  seats: require('../lib/monarchs').SEATS.map(s => ({ title: s.title, name: s.name, kind: s.kind })),
  weapons: require('../lib/dungeons').WEAPONS.slice().sort((a, b) => b.atk - a.atk).map(w => ({ name: w.name, rank: w.rarity, atk: w.atk, note: w.note || '' })),
  fields: require('../lib/arena').ENV.map(e => ({ name: e[0], sky: e[2], up: e[3], down: e[4] })) };
fs.writeFileSync(path.join(root, 'web', 'site-data.js'), 'window.SITE=' + JSON.stringify(data) + ';\n');
console.log(Object.values(cmds).flat().length, 'commands', data.seats.length, 'seats', data.weapons.length, 'weapons'); process.exit();
