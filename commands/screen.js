// Shows the PvP screen when a duel is accepted.
const reg = require('../lib/registry'), C = require('../lib/combat'), A = require('../lib/arena'), db = require('../lib/db');
const entry = reg.get('accept');
if (entry) {
  const original = entry.fn;
  entry.fn = async c => {
    const had = C.fightOf(c.u); let said = '';
    await original(Object.assign({}, c, { reply: t => { said = t; } }));
    const f = C.fightOf(c.u);
    if (had || !f || f.mode !== 'pvp') return said ? c.reply(said) : undefined;
    const users = f.p.map(p => db.getUser(p.uid)); A.start(f, users); return A.show(c, f, users);
  };
}
