// Start the server: npm start -w server (or node server/src/index.ts). Settings come from the
// environment; see src/config.ts and docs/self-host.md.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from '@hono/node-server';
import { loadConfig, type Config } from './config.ts';
import { createLog } from './log.ts';
import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { logMailer, smtpMailer } from './mail.ts';
import { createUser, userCount } from './auth/accounts.ts';

let config: Config;
try {
  config = loadConfig();
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
const log = createLog(config.logLevel);
mkdirSync(config.dataDir, { recursive: true });
const db = openDb(join(config.dataDir, 'classroomstack.sqlite'));
if (config.authMode === 'single' && config.admin && userCount(db) === 0) {
  await createUser(db, { email: config.admin.email, password: config.admin.password, name: '' });
  log.info('owner account made from ADMIN_EMAIL');
}
const app = createApp({ config, log, db, mailer: config.smtp ? smtpMailer(config.smtp) : logMailer(log) });

const server = serve({ fetch: app.fetch, port: config.port, hostname: config.host }, (info) => {
  log.info('listening', { url: `http://${info.address}:${info.port}`, auth: config.authMode, billing: config.billing, data: config.dataDir });
});

// Finish the requests in flight, then stop (Docker and systemd send SIGTERM).
let stopping = false;
function stop(signal: string) {
  if (stopping) return;
  stopping = true;
  log.info('stopping', { signal });
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
