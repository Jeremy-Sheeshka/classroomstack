// The HTTP app: health, the API (added area by area), and the web app itself. It's made by a
// function so tests can build one with their own settings and call it without opening a port.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Hono } from 'hono';
import type { Context, MiddlewareHandler } from 'hono';
import { serveStatic } from '@hono/node-server/serve-static';
import type { Config } from './config.ts';
import type { Db } from './db.ts';
import type { Log } from './log.ts';
import type { Mailer } from './mail.ts';
import { apiError, sameOriginWrites } from './http.ts';
import { authRoutes } from './auth/routes.ts';
import { syncRoutes } from './api/sync.ts';
import { fileRoutes, usageRoute } from './api/files.ts';
import { workspaceStores } from './workspaces.ts';
import { createRooms, joinRoutes, roomRoutes } from './api/rooms.ts';
import { billingRoutes } from './api/billing.ts';
import { accountRoutes } from './api/account.ts';
import { manageRoutes } from './api/manage.ts';
import { shareRoutes } from './api/shares.ts';
import { teamRoutes } from './api/teams.ts';

export const VERSION = '0.1.0';

/** What the web app may load. It matches the static deploy, plus same-origin API and live-poll calls. */
export const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'", // pdf.js decodes some images with WebAssembly
  "style-src 'self' 'unsafe-inline'", // style attributes, and the print windows' own styles
  "img-src 'self' data: blob: https:", // pictures from the Library and links teachers paste
  "media-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "frame-src https:", // the Video and Embed widgets show pages teachers choose
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function securityHeaders(config: Config): MiddlewareHandler {
  const https = !!config.baseUrl && config.baseUrl.startsWith('https:');
  return async (c, next) => {
    await next();
    const h = c.res.headers;
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    h.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()');
    if (!h.has('Content-Security-Policy')) h.set('Content-Security-Policy', CSP);
    if (https) h.set('Strict-Transport-Security', 'max-age=15552000');
  };
}

function requestLog(log: Log): MiddlewareHandler {
  return async (c, next) => {
    const started = performance.now();
    await next();
    const entry = { method: c.req.method, path: c.req.path, status: c.res.status, ms: Math.round(performance.now() - started) };
    if (c.req.path.startsWith('/api/') || c.res.status >= 500) log.info('request', entry); else log.debug('request', entry);
  };
}

/** Built files with a hash in their name never change: cache them for a year. Check the rest each time. */
const cacheHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  if (c.res.status === 200 && !c.res.headers.has('Cache-Control')) c.res.headers.set('Cache-Control', c.req.path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
};

export interface AppDeps { config: Config; log: Log; db: Db; mailer: Mailer; fetchImpl?: typeof fetch }

export function createApp({ config, log, db, mailer, fetchImpl }: AppDeps) {
  const app = new Hono();
  app.use('*', securityHeaders(config));
  app.use('*', requestLog(log));
  app.use('/api/*', sameOriginWrites(config));
  app.use('/api/*', async (c, next) => {
    await next();
    if ((c.res.headers.get('content-type') || '').startsWith('application/json')) {
      c.res.headers.set('Cache-Control', 'no-store');
      c.res.headers.set('Content-Disposition', 'attachment; filename="api.json"');
    }
  });

  app.get('/health', (c) => c.json({ ok: true, version: VERSION, auth: config.authMode, billing: config.billing }));
  const stores = workspaceStores(db, config.dataDir);
  app.route('/api/v1/auth', authRoutes({ db, config, mailer, log, ...(fetchImpl ? { fetchImpl } : {}) }));
  app.route('/api/v1/sync', syncRoutes({ db, config, stores }));
  app.route('/api/v1/files', fileRoutes({ db, config, stores }));
  app.route('/api/v1/usage', usageRoute({ db, config, stores }));
  const rooms = createRooms();
  app.route('/api/v1/rooms', roomRoutes({ db, config, rooms }));
  app.route('/api/v1/join', joinRoutes({ config, rooms }));
  app.route('/api/v1/shares', shareRoutes({ db, config }));
  app.route('/api/v1/teams', teamRoutes({ db, config, mailer, log }));
  app.route('/api/v1/account', accountRoutes({ db, config, log, stores, ...(fetchImpl ? { fetchImpl } : {}) }));
  app.route('/api/v1/manage', manageRoutes({ db, config, log, stores, ...(fetchImpl ? { fetchImpl } : {}) }));
  app.route('/api/v1/billing', billingRoutes({ db, config, log, mailer, stripe: config.stripe, ...(fetchImpl ? { fetchImpl } : {}) }));
  app.all('/api/*', (c) => apiError(c, 404, 'not_found', 'There is no such API route.'));

  // The web app's page carries a mark that it has a server (and which sign-in mode), so the app only
  // talks to the API here; on the free static site there's no mark and no request is made.
  // On a classroom network, the join address students' devices use (the teacher stays on localhost).
  const joinAt = config.joinUrl ? `<meta name="classroomstack-join" content="${config.joinUrl.replace(/[&"<>]/g, '')}">` : '';
  const mark = `<meta name="classroomstack-server" content="${config.authMode}">${joinAt}`;
  const page = (c: Context) => {
    let html: string;
    try { html = readFileSync(join(config.webDir, 'index.html'), 'utf8'); } catch { return c.notFound(); }
    c.header('Cache-Control', 'no-cache');
    return c.html(html.includes('</head>') ? html.replace('</head>', mark + '</head>') : mark + html);
  };
  app.get('/', page);
  app.get('/index.html', page);
  // The student join page is its own small page.
  app.get('/join', (c) => c.redirect('/join/', 301));
  app.use('/*', cacheHeaders, serveStatic({ root: config.webDir }));
  // Anything else that looks like a page opens the app (it has no other routes today).
  app.get('*', (c, next) => (/\.[a-z0-9]+$/i.test(c.req.path) ? next() : page(c)));

  app.onError((err, c) => {
    log.error('unhandled', { path: c.req.path, err });
    return apiError(c, 500, 'server_error', 'Something went wrong on the server.');
  });
  return app;
}
