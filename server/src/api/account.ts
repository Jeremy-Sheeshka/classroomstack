// A teacher's own data, whole (PIPA and ASVS 8.3.2):
//   GET  /api/v1/account/export   everything in the account as a backup zip (the same format the app
//                                 makes, so it opens in any browser or on another server)
//   POST /api/v1/account/delete   { password, confirm: "DELETE" }: confirm and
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

/**
 * Remove the account and its sessions. A workspace shared by another account keeps its files.
 */
export function deleteAccountData({ db, config }: { db: Db; config: Config }, user: { id: string; workspaceId: string }) {
  const removedWorkspace = atomically(db, () => {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM tokens WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    if (db.prepare('SELECT 1 FROM users WHERE workspace_id = ?').get(user.workspaceId)) return false;
    db.prepare('DELETE FROM workspaces WHERE id = ?').run(user.workspaceId);
    return true;
  });
  if (removedWorkspace) rmSync(join(config.dataDir, 'files', user.workspaceId), { recursive: true, force: true });
}

const Delete = z.object({ password: z.string().max(400), confirm: z.enum(['DELETE', 'SUPPRIMER'], 'Type DELETE to confirm.') });

export function accountRoutes({ db, config, log, stores }: { db: Db; config: Config; log: Log; stores: StoreFor }) {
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
    deleteAccountData({ db, config }, user);
    deleteCookie(c, ownOrigin(c, config).startsWith('https:') ? SECURE_COOKIE : SESSION_COOKIE, { path: '/', secure: ownOrigin(c, config).startsWith('https:') });
    log.info('account deleted', { user: user.id });
    return c.json({ ok: true });
  });

  return r;
}
