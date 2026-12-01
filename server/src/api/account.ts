// A teacher's own data, whole (PIPA and ASVS 8.3.2):
//   GET  /api/v1/account/export   everything in the account as a backup zip (the same format the app
//                                 makes, so it opens in any browser or on another server)
//   POST /api/v1/account/delete   { password, confirm: "DELETE" }: cancel any subscription, then
//                                 remove the account's documents, files, sessions and the account.
// Deletion is immediate. Copies in the server's own backups roll off within 30 days.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { Hono } from 'hono';
import { deleteCookie } from 'hono/cookie';
import { z } from 'zod';
import { exportBackup } from '@classroomstack/core/backup';
import type { Config } from '../config.ts';
import type { Db } from '../db.ts';
import type { Log } from '../log.ts';
import { atomically } from '../db.ts';
import { apiError, ownOrigin, readJson } from '../http.ts';
import { requireUser, SECURE_COOKIE, SESSION_COOKIE, type AuthVars } from '../auth/routes.ts';
import { findUserByEmail } from '../auth/accounts.ts';
import { verifyPassword } from '../auth/passwords.ts';
import type { StoreFor } from '../workspaces.ts';

/** Delete an account: cancel any subscription first (nothing is deleted if that fails), then its sessions,
 *  links and the account, and its workspace with every document and file if nobody else shares it. */
export async function deleteAccountData({ db, config, fetchImpl = fetch }: { db: Db; config: Config; fetchImpl?: typeof fetch }, user: { id: string; workspaceId: string }): Promise<'ok' | 'billing'> {
  const ws = db.prepare('SELECT stripe_subscription FROM workspaces WHERE id = ?').get(user.workspaceId) as { stripe_subscription: string | null } | undefined;
  if (ws?.stripe_subscription && config.stripe) {
    const res = await fetchImpl(config.stripe.apiUrl + 'subscriptions/' + encodeURIComponent(ws.stripe_subscription), { method: 'DELETE', headers: { authorization: `Bearer ${config.stripe.secretKey}` } });
    if (!res.ok && res.status !== 404) return 'billing';
  }
  atomically(db, () => {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM tokens WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    if (!db.prepare('SELECT 1 FROM users WHERE workspace_id = ?').get(user.workspaceId)) db.prepare('DELETE FROM workspaces WHERE id = ?').run(user.workspaceId);
  });
  rmSync(join(config.dataDir, 'files', user.workspaceId), { recursive: true, force: true });
  return 'ok';
}

const Delete = z.object({ password: z.string().max(400), confirm: z.enum(['DELETE', 'SUPPRIMER'], 'Type DELETE to confirm.') });

export function accountRoutes({ db, config, log, stores, fetchImpl = fetch }: { db: Db; config: Config; log: Log; stores: StoreFor; fetchImpl?: typeof fetch }) {
  const r = new Hono<AuthVars>();
  r.use('*', requireUser(db));

  r.get('/export', async (c) => {
    const zip = await exportBackup(stores(c.var.user.workspaceId), { appVersion: 'server' });
    c.header('Content-Type', 'application/zip');
    c.header('Content-Disposition', `attachment; filename="classroomstack-backup-${new Date().toISOString().slice(0, 10)}.zip"`);
    c.header('Cache-Control', 'no-store');
    return c.body(zip as unknown as ArrayBuffer);
  });

  r.post('/delete', async (c) => {
    const body = await readJson(c, Delete);
    if (body instanceof Response) return body;
    const user = c.var.user;
    const hash = findUserByEmail(db, user.email)?.passwordHash;
    // an account made with Google has no password: the typed confirmation is the check
    if (hash && !(await verifyPassword(body.password, hash))) return apiError(c, 401, 'wrong_password', 'That password isn\'t right.');
    if (await deleteAccountData({ db, config, fetchImpl }, user) === 'billing') return apiError(c, 500, 'billing', 'The subscription couldn\'t be cancelled, so nothing was deleted. Try again in a minute.');
    deleteCookie(c, ownOrigin(c, config).startsWith('https:') ? SECURE_COOKIE : SESSION_COOKIE, { path: '/', secure: ownOrigin(c, config).startsWith('https:') });
    log.info('account deleted', { user: user.id });
    return c.json({ ok: true });
  });

  return r;
}
