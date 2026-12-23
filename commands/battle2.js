// Stand moves, domains, ultimates, and Chaos / Reality skills. All act inside the existing fight engine.
const reg = require('../lib/registry'), C = require('../lib/combat'), MON = require('../lib/monarchs');
const run = (c, action, arg) => c.reply(C.act(c.u, action, arg).text);
[1, 2, 3, 4].forEach(n => reg.add('s' + n, 'STANDS', c => {
  const s = c.u.stand; if (!s) return c.reply('No stand yet. Send .standawaken');
  return run(c, 'power', { id: 's' + n, name: s.abilities[n - 1], mp: 10 + n * 8, cd: n + 1, pct: Math.round((0.03 + n * 0.015 + s.stats.Power / 4000) * 1000) / 1000 });
}));
const holder = (c, seat) => { const m = MON.seatOf(c.u); return m && m.id === seat.id; };
const only = (name, seat, fn) => reg.add(name, seat.kind === 'ruler' ? 'RULER' : 'MONARCH', c => holder(c, seat) ? fn(c) : c.reply('Only the ' + seat.title + ' can use this.'));
[['beast', 'beastdomain', 'apexpredator'], ['insect', 'hivedomain', 'endlessswarm'], ['frost', 'winterdomain', 'iceageend'], ['plague', 'plaguedomain', 'greatpandemic'], ['iron', 'irondomain', 'immortaltitan'], ['transfiguration', 'mirrordomain', 'perfectmimic'], ['white flame', 'flamedomain', 'solarpyre'], ['dragon', 'dragondomain', 'worldburner'], ['shadow', 'shadowdomain', 'armyofeternity'], ['chaos', 'chaosdomain', 'worldunravel'], ['death', 'underworlddomain', 'deathsdecree'], ['light', 'lightdomain', 'heavensjudgment'], ['harvest', 'harvestdomain', 'worldreap'], ['time', 'timedomain', 'endofalltime'], ['gravity', 'gravitydomain', 'eventhorizon'], ['dream', 'dreamdomain', 'neverwake'], ['tide', 'oceandomain', 'greatdeluge'], ['thunder', 'stormdomain', 'godthunder'], ['stillness', 'silencedomain', 'thefinalhush'], ['reality', 'realitydomain', 'newgenesis']].forEach(([q, dom, ult]) => {
  const seat = MON.find(q); if (!seat) return console.log('[battle2] no seat for ' + q);
  const top = seat.id === 'chaos' || seat.id === 'reality';
  only(dom, seat, c => run(c, 'domain', { name: dom, top }));
  only(ult, seat, c => run(c, 'finale', { name: ult, top }));
});
const SKILLS = [['chaos', 'madnessroar', { pct: 0.1, status: 'stun' }], ['chaos', 'discordclone', { shield: 0.35 }], ['reality', 'mirrorworld', { shield: 0.35 }], ['reality', 'erasure', { pct: 0.2, status: 'freeze' }]];
SKILLS.forEach(([q, name, p]) => only(name, MON.find(q), c => run(c, 'power', Object.assign({ id: name, name, mp: 70, cd: 5 }, p))));
