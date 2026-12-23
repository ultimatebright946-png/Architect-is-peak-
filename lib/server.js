'use strict';
// Shared HTTP bootstrap used by every platform entry point: website + API + (optionally) the Discord interactions endpoint.
const mini = require('./mini');
const db = require('./db');

function start(opts) {
  opts = opts || {};
  const app = mini();
  if (opts.routes) opts.routes(app);                     // platform specific routes (e.g. WhatsApp /qr) go first
  app.get('/health', (q, r) => r.send('ok'));
  require('./web').mount(app);
  const PORT = process.env.PORT || 3000;
  const server = app.listen(PORT, '0.0.0.0', () => console.log('HTTP on ' + PORT + ' | data dir ' + db.store.paths.DATA_DIR));
  try { require('./duel').attach(server, require('./web').userFromReq); } catch (e) { console.log('[duel] websocket duels disabled: ' + e.message); }
  if (process.env.RENDER_EXTERNAL_URL) setInterval(() => { fetch(process.env.RENDER_EXTERNAL_URL + '/health').catch(() => {}); }, 10 * 60 * 1000).unref();
  process.on('unhandledRejection', e => console.log('UNHANDLED', e && e.message || e));
  process.on('uncaughtException', e => console.log('UNCAUGHT', e && e.message || e));
  return { app, server };
}
module.exports = { start };
