'use strict';
// Universes, ported from the new bot (architect-2): 22 universes, one per seat. Warping costs mana and coins.
// Mana is the hunter's current MP. Coins are the old bot's money (the new bot charges BTG).
// Creator, Monarchs and Rulers (realm.staff) can create, delete and restore universes.
const reg = require('../lib/registry'), db = require('../lib/db'), H = require('../lib/hunter'), realm = require('../lib/realm');
const P = process.env.PREFIX || '.';
const WARP_COST = { mana: 50, coins: 3 };
const CAT = 'UNIVERSES';

const SEAT_TITLES = [
  'Beast Monarch', 'Insect Monarch', 'Frost Monarch', 'Plague Monarch', 'Iron Body Monarch',
  'Transfiguration Monarch', 'White Flames Monarch', 'Dragon Monarch', 'Shadow Monarch', 'Ruler of Death',
  'Ruler of Light', 'Ruler of Harvest', 'Ruler of Time', 'Ruler of Gravity', 'Ruler of Dreams',
  'Ruler of Tides', 'Ruler of Thunder', 'Ruler of Stillness', 'Monarch of Chaos', 'Ruler of Reality',
  'Monarch of Fate', 'Ruler of Destiny',
];
const UNIVERSES = SEAT_TITLES.map((title, i) => ({
  id: i + 1,
  name: `${i + 1}`,
  locations: [`Location ${i + 1}A`, `Location ${i + 1}B`],
}));
const getUniverse = (id) => UNIVERSES.find((u) => u.id === Number(id)) || null;

// Stored at db.data.universes[n] = { exists: boolean }. Missing means it exists.
const records = () => { db.data.universes = db.data.universes || {}; return db.data.universes; };
const exists = (n) => { const rec = records()[n]; return !rec || rec.exists !== false; };
const setExists = (n, value) => { records()[n] = { exists: value }; db.save(); };
const listing = () => {
  const alive = [], gone = [];
  for (const u of UNIVERSES) (exists(u.id) ? alive : gone).push(u.id);
  return { alive, gone };
};
const cannotManage = 'Only the creator, monarchs and rulers can do that.';

reg.add(['warp_universe'], CAT, (c) => {
  const n = Number(c.args[0]);
  const u = getUniverse(n);
  if (!u) return c.reply(`Universes run 1-${UNIVERSES.length}. Usage: ${P}warp_universe <number>`);
  if (!exists(n)) return c.reply(`Universe ${n} is deleted right now.`);
  const user = c.u;
  const vitals = H.vitals(user);
  if (vitals.mp < WARP_COST.mana) return c.reply(`Warping needs ${WARP_COST.mana} mana. You have ${vitals.mp}.`);
  if ((user.coins || 0) < WARP_COST.coins) return c.reply(`Warping needs ${WARP_COST.coins} coins. You have ${user.coins || 0}.`);
  H.saveVitals(user, vitals.hp, vitals.mp - WARP_COST.mana);
  user.coins -= WARP_COST.coins;
  user.universe = n;
  db.save();
  return c.reply(`You warped into *${u.name}*.`);
}, 'Warp into a universe (50 mana and 3 coins)', { usage: 'warp_universe <number>' });

reg.add(['star_tl'], CAT, (c) => {
  const { alive } = listing();
  return c.reply(alive.map((n) => `${n}. ${getUniverse(n).name}`).join('\n') || 'No universes exist.');
}, 'The universes that still exist, in order', { usage: 'star_tl' });

reg.add(['star_info'], CAT, (c) => {
  const u = getUniverse(c.args[0]);
  if (!u) return c.reply(`Usage: ${P}star_info <1-${UNIVERSES.length}>`);
  const status = exists(u.id) ? '' : ' (deleted)';
  return c.reply(`*${u.name}*${status}\nLocations: ${u.locations.join(', ')}`);
}, 'Locations inside a universe', { usage: 'star_info <number>' });

reg.add(['create_universe'], CAT, (c) => {
  if (!realm.staff(c.u)) return c.reply(cannotManage);
  const n = Number(c.args[0]);
  if (!getUniverse(n)) return c.reply(`Usage: ${P}create_universe <1-${UNIVERSES.length}>`);
  if (exists(n)) return c.reply(`Universe ${n} already exists.`);
  setExists(n, true);
  return c.reply(`Universe ${n} is created.`);
}, 'Create a universe (staff)', { usage: 'create_universe <number>' });

reg.add(['delete_universe'], CAT, (c) => {
  if (!realm.staff(c.u)) return c.reply(cannotManage);
  const n = Number(c.args[0]);
  if (!getUniverse(n)) return c.reply(`Usage: ${P}delete_universe <1-${UNIVERSES.length}>`);
  if (!exists(n)) return c.reply(`Universe ${n} is already deleted.`);
  setExists(n, false);
  return c.reply(`Universe ${n} is deleted.`);
}, 'Delete a universe (staff)', { usage: 'delete_universe <number>' });

reg.add(['bring_back_universe'], CAT, (c) => {
  if (!realm.staff(c.u)) return c.reply(cannotManage);
  const n = Number(c.args[0]);
  if (!getUniverse(n)) return c.reply(`Usage: ${P}bring_back_universe <1-${UNIVERSES.length}>`);
  if (exists(n)) return c.reply(`Universe ${n} already exists.`);
  setExists(n, true);
  return c.reply(`Universe ${n} is back.`);
}, 'Bring back a deleted universe (staff)', { usage: 'bring_back_universe <number>' });

reg.add(['list_universe+'], CAT, (c) => {
  if (!realm.staff(c.u)) return c.reply(cannotManage);
  const { alive } = listing();
  return c.reply(alive.length ? `Existing universes: ${alive.join(', ')}` : 'No universes exist.');
}, 'List the universes that exist (staff)', { usage: 'list_universe+' });

reg.add(['list_universe-'], CAT, (c) => {
  if (!realm.staff(c.u)) return c.reply(cannotManage);
  const { gone } = listing();
  return c.reply(gone.length ? `Deleted universes: ${gone.join(', ')}` : 'No universes are deleted.');
}, 'List the deleted universes (staff)', { usage: 'list_universe-' });

module.exports = { UNIVERSES, SEAT_TITLES, getUniverse, exists, setExists, listing, WARP_COST };
