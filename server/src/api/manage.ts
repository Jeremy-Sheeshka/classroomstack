// The admin page (Settings → This server), for whoever runs the server: single mode's owner, or the
// ADMIN_EMAILS in multi mode. Everyone else gets 403.
//   GET  /api/v1/manage/overview                   counts (nobody's details) and how the server is set up
//   GET  /api/v1/manage/teachers?q=                the accounts: email, name, files, plan, last seen
//   POST /api/v1/manage/teachers                   { email, name }: an account with a temporary password (shown once)
//   POST /api/v1/manage/teachers/:id/reset         a temporary password (shown once); signed out everywhere
//   POST /api/v1/manage/teachers/:id/sign-out      signed out everywhere
//   POST /api/v1/manage/teachers/:id/turn-off      { off }: a teacher who has left can't sign in; their work stays
//   GET  /api/v1/manage/teachers/:id/export        their work as a backup zip, to hand over to whoever takes on the class.
//                                                  A school's or district's own server only: on the paid service a
//                                                  teacher's work is theirs, and the people who run it don't hand it on.
//   POST /api/v1/manage/teachers/:id/delete        { confirm: their email }
//   GET/POST /api/v1/manage/grants, POST /grants/revoke   plans given by email (the paid service only)
// No admin can turn off or delete their own account here (Settings does that), so a server is never locked out.
import { Hono } from 'hono';
import { z } from 'zod';
import { exportBackup } from '@classroomstack/core/backup';
import type { Config } from '../config.ts';
import type { Db } from '../db.ts';
import type { Log } from '../log.ts';
import { apiError, readJson } from '../http.ts';
import { requireUser, type AuthVars } from '../auth/routes.ts';
import { endAllSessions, findUser, isAdmin } from '../auth/accounts.ts';
import { makeUser, resetPassword, stats } from '../admin.ts';
import { grantPlan, listGrants, revokeGrants, workspacePlan } from '../plans.ts';
import { deleteAccountData } from './account.ts';
import type { StoreFor } from '../workspaces.ts';

const Add = z.object({ email: z.email('That doesn\'t look like an email address.').max(254), name: z.string().max(80).default('') });
const TurnOff = z.object({ off: z.boolean() });
const Delete = z.object({ confirm: z.string().max(254) });
const Grant = z.object({ plan: z.enum(['pro', 'school']), until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), emails: z.array(z.string().max(254)).min(1).max(500), note: z.string().max(200).default('') });
const Revoke = z.object({ emails: z.array(z.string().max(254)).min(1).max(500) });

export function manageRoutes({ db, config, log, stores, fetchImpl = fetch }: { db: Db; config: Config; log: Log; stores: StoreFor; fetchImpl?: typeof fetch }) {
  const r = new Hono<AuthVars>();
  r.use('*', requireUser(db));
  r.use('*', async (c, next) => {
    if (!isAdmin(db, config, c.var.user)) return apiError(c, 403, 'not_admin', 'Only whoever runs this server can do that.');
    return next();
  });
  /** The teacher an action is for, or a 404 (and never the admin themselves, for turning off and deleting). */
  const teacher = (id: string) => findUser(db, id);

  r.get('/overview', (c) => c.json({
    stats: stats(db),
    server: { mode: config.authMode, billing: config.billing, signupDomains: config.signupDomains, quotaMb: Math.round(config.quotaBytes / 1048576), google: !!config.google, email: !!config.smtp },
  }));

  r.get('/teachers', (c) => {
    const q = (c.req.query('q') || '').trim().toLowerCase().slice(0, 100);
    const like = '%' + q.replace(/[%_\\]/g, (m) => '\\' + m) + '%';
    const rows = db.prepare(`SELECT u.id, u.email, u.name, u.created_at AS createdAt, u.workspace_id AS ws, u.disabled_at AS disabledAt,
        u.password_hash IS NOT NULL AS hasPassword,
        (SELECT MAX(seen_at) FROM sessions s WHERE s.user_id = u.id) AS lastSeen,
        (SELECT COALESCE(SUM(size), 0) FROM blobs b WHERE b.ws = u.workspace_id) AS fileBytes
      FROM users u WHERE lower(u.email) LIKE ? ESCAPE '\\' OR lower(u.name) LIKE ? ESCAPE '\\' ORDER BY u.email LIMIT 500`).all(like, like) as Record<string, unknown>[];
    return c.json({ teachers: rows.map((t) => ({
      id: t['id'], email: t['email'], name: t['name'], createdAt: t['createdAt'], lastSeen: t['lastSeen'] ?? null, fileBytes: Number(t['fileBytes'] ?? 0),
      plan: config.billing ? workspacePlan(db, String(t['ws'])) : null, off: !!t['disabledAt'], hasPassword: !!t['hasPassword'], you: t['id'] === c.var.user.id,
    })) });
  });

  r.post('/teachers', async (c) => {
    const body = await readJson(c, Add);
    if (body instanceof Response) return body;
    try {
      const password = await makeUser(db, body.email.toLowerCase(), body.name.trim());
      log.info('admin made an account', { admin: c.var.user.id });
      return c.json({ password }, 201);
    } catch (e) {
      if ((e as { code?: string }).code === 'email_taken') return apiError(c, 409, 'email_taken', 'That email already has an account.');
      throw e;
    }
  });

  r.post('/teachers/:id/reset', async (c) => {
    const t = teacher(c.req.param('id'));
    if (!t) return apiError(c, 404, 'not_found', 'There\'s no such account.');
    const password = await resetPassword(db, t.email);
    log.info('admin reset a password', { admin: c.var.user.id, user: t.id });
    return c.json({ password });
  });

  r.post('/teachers/:id/sign-out', (c) => {
    const t = teacher(c.req.param('id'));
    if (!t) return apiError(c, 404, 'not_found', 'There\'s no such account.');
    endAllSessions(db, t.id);
    return c.json({ ok: true });
  });

  r.post('/teachers/:id/turn-off', async (c) => {
    const body = await readJson(c, TurnOff);
    if (body instanceof Response) return body;
    const t = teacher(c.req.param('id'));
    if (!t) return apiError(c, 404, 'not_found', 'There\'s no such account.');
    if (t.id === c.var.user.id) return apiError(c, 409, 'yourself', 'You can\'t turn off your own account here.');
    db.prepare('UPDATE users SET disabled_at = ? WHERE id = ?').run(body.off ? new Date().toISOString() : null, t.id);
    if (body.off) endAllSessions(db, t.id);
    log.info(body.off ? 'admin turned an account off' : 'admin turned an account on', { admin: c.var.user.id, user: t.id });
    return c.json({ ok: true });
  });

  r.get('/teachers/:id/export', async (c) => {
    if (config.billing) return apiError(c, 404, 'not_found', 'On the paid service, a teacher\'s work is theirs to share.');
    const t = teacher(c.req.param('id'));
    if (!t) return apiError(c, 404, 'not_found', 'There\'s no such account.');
    const zip = await exportBackup(stores(t.workspaceId), { appVersion: 'server' });
    log.info('admin downloaded an account\'s work', { admin: c.var.user.id, user: t.id });
    const who = t.email.replace(/[^a-z0-9.@_-]/gi, '_');
    c.header('Content-Type', 'application/zip');
    c.header('Content-Disposition', `attachment; filename="classroomstack-${who}-${new Date().toISOString().slice(0, 10)}.zip"`);
    c.header('Cache-Control', 'no-store');
    return c.body(zip as unknown as ArrayBuffer);
  });

  r.post('/teachers/:id/delete', async (c) => {
    const body = await readJson(c, Delete);
    if (body instanceof Response) return body;
    const t = teacher(c.req.param('id'));
    if (!t) return apiError(c, 404, 'not_found', 'There\'s no such account.');
    if (t.id === c.var.user.id) return apiError(c, 409, 'yourself', 'Delete your own account in your Settings.');
    if (body.confirm.trim().toLowerCase() !== t.email.toLowerCase()) return apiError(c, 400, 'confirm', 'Type the account\'s email to confirm.');
    if (await deleteAccountData({ db, config, fetchImpl }, t) === 'billing') return apiError(c, 500, 'billing', 'Their subscription couldn\'t be cancelled, so nothing was deleted. Try again in a minute.');
    log.info('admin deleted an account', { admin: c.var.user.id, user: t.id });
    return c.json({ ok: true });
  });

  // Plans given by email: the paid service only (self-hosting has everything already).
  r.get('/grants', (c) => (config.billing ? c.json({ grants: listGrants(db) }) : apiError(c, 404, 'not_found', 'Plans are only for the paid service.')));
  r.post('/grants', async (c) => {
    if (!config.billing) return apiError(c, 404, 'not_found', 'Plans are only for the paid service.');
    const body = await readJson(c, Grant);
    if (body instanceof Response) return body;
    try {
      const n = grantPlan(db, body.emails, body.plan, body.until, body.note);
      log.info('admin gave a plan', { admin: c.var.user.id, plan: body.plan, count: n });
      return c.json({ granted: n });
    } catch (e) { return apiError(c, 400, 'invalid', (e as Error).message); }
  });
  r.post('/grants/revoke', async (c) => {
    if (!config.billing) return apiError(c, 404, 'not_found', 'Plans are only for the paid service.');
    const body = await readJson(c, Revoke);
    if (body instanceof Response) return body;
    return c.json({ revoked: revokeGrants(db, body.emails) });
  });

  return r;
}
