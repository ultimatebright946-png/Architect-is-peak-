// Fills the .menu template with live data.
const fs = require('fs'), path = require('path');
const reg = require('./registry'), D = require('./data'), M = require('./menu');
const TEMPLATE = fs.readFileSync(path.join(__dirname, 'menu_template.txt'), 'utf8');
module.exports = (c, platform) => {
  const u = c.u, s = Math.floor(process.uptime()), label = x => (x && (x.name || x.n)) || (typeof x === 'string' ? x : '—');
  const v = { name: (u && u.name) || (c.msg && c.msg.pushName) || 'Hunter', status: 'Online', uptime: Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm',
    version: M.VERSION, total: reg.entries().filter(e => e.platforms.indexOf(platform) > -1).length, mode: 'PUBLIC', website: require('./webcore').baseUrl() };
  if (u) {
    const HU = require('./hunter'), st = HU.stats(u), need = u.xpNeeded || 1, z = D.ZONES[u.rpg.zone];
    Object.assign(v, { race: label(HU.race(u)), class: label(HU.cls(u)), pathway: label(u.pathway), affinity: label(HU.of(u).affinity), stand: label(u.stand),
      pokemon: label(u.pokemon), title: label(u.title), rank: HU.isCreator(u) ? 'Creator' : HU.isMonarch(u) ? 'Monarch' : HU.rankOf(u).name,
      level: u.level, hp: st.maxHp, mp: HU.mon(u) ? '∞' : st.maxMp, xp: u.xp, xpnext: need, bar: M.bar(u.xp, need), gold: u.coins, zone: z ? z.n : '—' });
  }
  return TEMPLATE.replace(/\{(\w+)\}/g, (m, k) => String(v[k] === undefined ? '—' : v[k]));
};
