// Accounts, sessions and password resets, in the database. The HTTP routes are in routes.ts.
import { atomically, ensureWorkspace, type Db } from '../db.ts';
import { hashPassword } from './passwords.ts';
import { hashToken, newId, newToken } from './tokens.ts';

export interface User { id: string; email: string; name: string; workspaceId: string; createdAt: string }
export const SESSION_DAYS = 30;
const RESET_MINUTES = 60;
const SIGNIN_LINK_MINUTES = 15;
const DAY = 24 * 60 * 60 * 1000;

const userOf = (r: Record<string, unknown> | undefined): User | undefined =>
  r ? { id: String(r['id']), email: String(r['email']), name: String(r['name']), workspaceId: String(r['workspace_id']), createdAt: String(r['created_at']) } : undefined;

export const normalEmail = (email: string) => email.trim().toLowerCase();
export const looksLikeEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;

export function userCount(db: Db): number {
  return (db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n;
}
export function findUserByEmail(db: Db, email: string): (User & { passwordHash: string | null }) | undefined {
  const r = db.prepare('SELECT * FROM users WHERE email = ?').get(normalEmail(email)) as Record<string, unknown> | undefined;
  const u = userOf(r);
  return u && { ...u, passwordHash: (r!['password_hash'] as string | null) ?? null };
}
export function findUser(db: Db, id: string): User | undefined {
  return userOf(db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined);
}

/** A new teacher and their own workspace. Throws 'email_taken' if the email has an account. No password
 *  (null) is an account made with Google: it signs in there, or sets a password with a reset link. */
export async function createUser(db: Db, { email, password, name = '' }: { email: string; password: string | null; name?: string }): Promise<User> {
  const hash = password === null ? null : await hashPassword(password);
  return atomically(db, () => {
    if (findUserByEmail(db, email)) throw Object.assign(new Error('That email already has an account.'), { code: 'email_taken' });
    const id = newId(), workspaceId = 'ws_' + newId(), now = new Date().toISOString();
    ensureWorkspace(db, workspaceId, name ? `${name}'s classroom` : 'My classroom');
    db.prepare('INSERT INTO users (id, email, name, password_hash, workspace_id, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(id, normalEmail(email), name.trim().slice(0, 80), hash, workspaceId, now);
    return findUser(db, id)!;
  });
}

/** A new password; `temporary` (the admin command) means it must be changed at the next sign-in. */
export async function setPassword(db: Db, userId: string, password: string, { temporary = false } = {}) {
  db.prepare('UPDATE users SET password_hash = ?, password_temporary = ? WHERE id = ?').run(await hashPassword(password), temporary ? 1 : 0, userId);
}
/** Turned off by an admin (a teacher who has left): no sign-in, no sessions. */
export function isTurnedOff(db: Db, userId: string): boolean {
  return !!(db.prepare('SELECT disabled_at AS d FROM users WHERE id = ?').get(userId) as { d: string | null } | undefined)?.d;
}
/** Who may use the admin page: in single mode the owner (the first account); in multi mode ADMIN_EMAILS. */
export function isAdmin(db: Db, config: { authMode: string; adminEmails: string[] }, user: User): boolean {
  if (config.authMode === 'single') return (db.prepare('SELECT id FROM users ORDER BY created_at LIMIT 1').get() as { id: string } | undefined)?.id === user.id;
  return config.adminEmails.includes(user.email.toLowerCase());
}
export function hasPassword(db: Db, userId: string): boolean {
  return !!(db.prepare('SELECT password_hash AS h FROM users WHERE id = ?').get(userId) as { h: string | null } | undefined)?.h;
}
export function mustChangePassword(db: Db, userId: string): boolean {
  return !!(db.prepare('SELECT password_temporary AS t FROM users WHERE id = ?').get(userId) as { t: number } | undefined)?.t;
}

/** A signed-in session: returns the cookie's token (stored only as a hash). */
export function createSession(db: Db, userId: string, userAgent = ''): string {
  const token = newToken(), now = Date.now();
  db.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at, seen_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)')
    .run(hashToken(token), userId, new Date(now).toISOString(), new Date(now + SESSION_DAYS * DAY).toISOString(), new Date(now).toISOString(), userAgent.slice(0, 200));
  return token;
}

/** The user behind a session cookie, if it's still good. Each day of use pushes the expiry back. */
export function sessionUser(db: Db, token: string | undefined): User | undefined {
  if (!token || token.length > 100) return undefined;
  const id = hashToken(token);
  const s = db.prepare('SELECT user_id, expires_at, seen_at FROM sessions WHERE id = ?').get(id) as { user_id: string; expires_at: string; seen_at: string } | undefined;
  if (!s) return undefined;
  const now = Date.now();
  if (Date.parse(s.expires_at) <= now) { db.prepare('DELETE FROM sessions WHERE id = ?').run(id); return undefined; }
  if (now - Date.parse(s.seen_at) > DAY) {
    db.prepare('UPDATE sessions SET seen_at = ?, expires_at = ? WHERE id = ?').run(new Date(now).toISOString(), new Date(now + SESSION_DAYS * DAY).toISOString(), id);
  }
  return isTurnedOff(db, s.user_id) ? undefined : findUser(db, s.user_id);
}

export function endSession(db: Db, token: string | undefined) {
  if (token) db.prepare('DELETE FROM sessions WHERE id = ?').run(hashToken(token));
}
export function endAllSessions(db: Db, userId: string) {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

/** A one-time emailed link's token: 'reset' (a new password, good for an hour) or 'signin' (15 minutes). */
function createToken(db: Db, userId: string, kind: 'reset' | 'signin', minutes: number): string {
  const token = newToken(), now = Date.now();
  db.prepare('INSERT INTO tokens (id, user_id, kind, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
    .run(hashToken(token), userId, kind, new Date(now).toISOString(), new Date(now + minutes * 60 * 1000).toISOString());
  return token;
}
export const createResetToken = (db: Db, userId: string) => createToken(db, userId, 'reset', RESET_MINUTES);
export const createSignInToken = (db: Db, userId: string) => createToken(db, userId, 'signin', SIGNIN_LINK_MINUTES);

/** The user a reset token is for, without using it up (undefined if it's wrong, used or too old). */
export function resetTokenUser(db: Db, token: string): User | undefined {
  const t = db.prepare("SELECT user_id, expires_at, used_at FROM tokens WHERE id = ? AND kind = 'reset'").get(hashToken(token)) as { user_id: string; expires_at: string; used_at: string | null } | undefined;
  return t && !t.used_at && Date.parse(t.expires_at) > Date.now() ? findUser(db, t.user_id) : undefined;
}

/** Use an emailed link's token once: returns its user, or undefined if it's wrong, used or too old. */
function useToken(db: Db, token: string, kind: 'reset' | 'signin'): User | undefined {
  return atomically(db, () => {
    const id = hashToken(token);
    const t = db.prepare('SELECT user_id, expires_at, used_at FROM tokens WHERE id = ? AND kind = ?').get(id, kind) as { user_id: string; expires_at: string; used_at: string | null } | undefined;
    if (!t || t.used_at || Date.parse(t.expires_at) <= Date.now()) return undefined;
    db.prepare('UPDATE tokens SET used_at = ? WHERE id = ?').run(new Date().toISOString(), id);
    return findUser(db, t.user_id);
  });
}
export const useResetToken = (db: Db, token: string) => useToken(db, token, 'reset');
export const useSignInToken = (db: Db, token: string) => useToken(db, token, 'signin');
