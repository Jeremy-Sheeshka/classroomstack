// The admin commands: list accounts, reset a password, back up while running.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, ensureWorkspace } from '../src/db.ts';
import { createSqlStore } from '../src/store/sql.ts';
import { createUser, createSession, sessionUser, findUserByEmail } from '../src/auth/accounts.ts';
import { verifyPassword } from '../src/auth/passwords.ts';
import { listUsers, resetPassword, backupTo, pruneBackups, signOutEveryone, stats, makeUser } from '../src/admin.ts';
import { grantPlan } from '../src/plans.ts';
import { mustChangePassword } from '../src/auth/accounts.ts';

const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));

describe('admin commands', () => {
  it('list accounts and reset a password, signing out its sessions', async () => {
    const db = openDb(':memory:');
    const u = await createUser(db, { email: 'owner@school.ca', password: 'the first password', name: 'Ms. Lee' });
    const session = createSession(db, u.id);
    expect(listUsers(db).map((x) => x.email)).toEqual(['owner@school.ca']);
    const pw = await resetPassword(db, 'owner@school.ca');
    expect(await verifyPassword(pw, findUserByEmail(db, 'owner@school.ca')!.passwordHash)).toBe(true);
    expect(sessionUser(db, session)).toBeUndefined();
    await expect(resetPassword(db, 'nobody@school.ca')).rejects.toThrow(/no account/);
  });

  it('back up the database and files while the server has them open', async () => {
    const data = tmp('data');
    const db = openDb(join(data, 'classroomstack.sqlite'));
    ensureWorkspace(db, 'w1');
    const store = createSqlStore({ db, workspace: 'w1', filesDir: join(data, 'files') });
    await store.blobs.put('pic', new Uint8Array([4, 5, 6]));
    const out = await backupTo(db, data, tmp('backups'));
    const copy = openDb(join(out, 'classroomstack.sqlite'));
    expect((copy.prepare('SELECT COUNT(*) AS n FROM blobs').get() as { n: number }).n).toBe(1);
    copy.close();
    expect(existsSync(join(out, 'files', 'w1'))).toBe(true);
    const restored = createSqlStore({ db: openDb(join(out, 'classroomstack.sqlite')), workspace: 'w1', filesDir: join(out, 'files') });
    expect(Array.from((await restored.blobs.get('pic'))!)).toEqual([4, 5, 6]);
    db.close();
  });

  it('prune backups older than the days given, and nothing else in the folder', () => {
    const dir = tmp('old-backups');
    const now = Date.parse('2026-11-30T12:00:00.000Z');
    const stamp = (iso: string) => 'classroomstack-backup-' + iso.replace(/[:.]/g, '-');
    for (const name of [stamp('2026-10-01T02:00:00.000Z'), stamp('2026-11-01T02:00:00.000Z'), stamp('2026-11-29T02:00:00.000Z'), 'notes', 'classroomstack-backup-odd']) mkdirSync(join(dir, name));
    expect(pruneBackups(dir, 30, now)).toEqual([stamp('2026-10-01T02:00:00.000Z')]);
    expect(readdirSync(dir).sort()).toEqual([stamp('2026-11-01T02:00:00.000Z'), stamp('2026-11-29T02:00:00.000Z'), 'classroomstack-backup-odd', 'notes'].sort());
    expect(() => pruneBackups(dir, 0, now)).toThrow(/at least one day/);
  });

  it('make an account with a temporary password, and count what the server holds without naming anyone', async () => {
    const db = openDb(':memory:');
    const pw = await makeUser(db, 'new@school.ca', 'Mx. Rivera');
    const u = findUserByEmail(db, 'new@school.ca')!;
    expect(await verifyPassword(pw, u.passwordHash)).toBe(true);
    expect(mustChangePassword(db, u.id)).toBe(true);
    await expect(makeUser(db, 'NEW@school.ca')).rejects.toThrow(/already has an account/);
    grantPlan(db, ['new@school.ca'], 'school', '2099-06-30');
    createSession(db, u.id);
    const s = stats(db);
    expect(s).toMatchObject({ accounts: 1, newIn30Days: 1, activeIn30Days: 1, plans: { school: 1 }, grants: 1, documents: 0, files: 0, fileBytes: 0 });
    expect(JSON.stringify(s)).not.toContain('new@school.ca');
  });

  it('sign everyone out after a suspected breach', async () => {
    const db = openDb(':memory:');
    const a = await createUser(db, { email: 'a@school.ca', password: 'the first password' });
    const b = await createUser(db, { email: 'b@school.ca', password: 'the other password' });
    const sa = createSession(db, a.id), sb = createSession(db, b.id);
    expect(signOutEveryone(db)).toBe(2);
    expect(sessionUser(db, sa)).toBeUndefined();
    expect(sessionUser(db, sb)).toBeUndefined();
  });
});
