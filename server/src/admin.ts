// Admin commands for whoever runs the server (self-hosters, and the hosted service's owner):
//   node server/src/admin.ts users                     list the accounts
//   node server/src/admin.ts stats                     how many accounts, plans, documents and files (no one's details)
//   node server/src/admin.ts create-user <email> [name]   make an account with a temporary password
//   node server/src/admin.ts reset-password <email>    give an account a new temporary password
//   node server/src/admin.ts grant <plan> <YYYY-MM-DD> <email>... [--note "School, PO 123"]
//                                                      give teachers a plan until a date (a school paying by invoice)
//   node server/src/admin.ts grants                    list the plans given that way
//   node server/src/admin.ts revoke <email>...         take a given plan back
//   node server/src/admin.ts backup <folder>           a consistent copy of the database and files
//   node server/src/admin.ts prune-backups <folder> <days>   delete backups older than that many days
//   node server/src/admin.ts sign-out-everyone         end every session and unused reset link (after a suspected breach)
// They read the same settings as the server (DATA_DIR above all). Backups can run while it's running.
import { backup } from 'node:sqlite';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { openDb, type Db } from './db.ts';
import { loadConfig } from './config.ts';
import { createUser, endAllSessions, findUserByEmail, setPassword } from './auth/accounts.ts';
import { grantPlan, listGrants, revokeGrants, workspacePlan } from './plans.ts';

export function listUsers(db: Db) {
  return db.prepare('SELECT email, name, created_at AS createdAt FROM users ORDER BY created_at').all() as { email: string; name: string; createdAt: string }[];
}

export interface Stats { accounts: number; newIn30Days: number; activeIn30Days: number; plans: Record<string, number>; grants: number; documents: number; files: number; fileBytes: number }

/** Counts for whoever runs the server. Nothing in it identifies anyone. */
export function stats(db: Db): Stats {
  const n = (sql: string, ...args: string[]) => Number((db.prepare(sql).get(...args) as { n: number | null }).n ?? 0);
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const plans: Record<string, number> = {};
  for (const { ws } of db.prepare('SELECT workspace_id AS ws FROM users').all() as { ws: string }[]) {
    const p = workspacePlan(db, ws);
    plans[p] = (plans[p] || 0) + 1;
  }
  return {
    accounts: n('SELECT COUNT(*) AS n FROM users'),
    newIn30Days: n('SELECT COUNT(*) AS n FROM users WHERE created_at > ?', monthAgo),
    activeIn30Days: n('SELECT COUNT(DISTINCT user_id) AS n FROM sessions WHERE seen_at > ?', monthAgo),
    plans,
    grants: n('SELECT COUNT(*) AS n FROM plan_grants WHERE until > ?', new Date().toISOString()),
    documents: n('SELECT COUNT(*) AS n FROM docs WHERE deleted = 0'),
    files: n('SELECT COUNT(*) AS n FROM blobs'),
    fileBytes: n('SELECT SUM(size) AS n FROM blobs'),
  };
}

/** An account made by the admin, with a temporary password to change at the first sign-in. */
export async function makeUser(db: Db, email: string, name = ''): Promise<string> {
  const password = randomBytes(12).toString('base64url');
  const user = await createUser(db, { email, password, name });
  await setPassword(db, user.id, password, { temporary: true });
  return password;
}

/** A new random password for an account (shown once), and every session of it signed out. */
export async function resetPassword(db: Db, email: string): Promise<string> {
  const user = findUserByEmail(db, email);
  if (!user) throw new Error(`There is no account for ${email}.`);
  const password = randomBytes(12).toString('base64url');
  await setPassword(db, user.id, password, { temporary: true });
  endAllSessions(db, user.id);
  return password;
}

/** Copy the database (safely, even while the server runs) and every file into `folder`. */
export async function backupTo(db: Db, dataDir: string, folder: string) {
  const out = resolve(folder, 'classroomstack-backup-' + new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(out, { recursive: true });
  await backup(db, join(out, 'classroomstack.sqlite'));
  if (existsSync(join(dataDir, 'files'))) cpSync(join(dataDir, 'files'), join(out, 'files'), { recursive: true });
  return out;
}

/** Delete the backups backupTo made in `folder` that are older than `days`, so a deleted account doesn't
 *  live on in old copies (the privacy policy promises 30 days). Returns the folders it deleted. */
export function pruneBackups(folder: string, days: number, now = Date.now()): string[] {
  if (!(days >= 1)) throw new Error('Keep at least one day of backups.');
  const cutoff = now - days * 24 * 60 * 60 * 1000;
  const gone: string[] = [];
  for (const name of readdirSync(folder)) {
    const m = /^classroomstack-backup-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/.exec(name);
    if (!m || Date.parse(`${m[1]}T${m[2]}:${m[3]}:${m[4]}.${m[5]}Z`) >= cutoff) continue;
    rmSync(join(folder, name), { recursive: true, force: true });
    gone.push(name);
  }
  return gone;
}

/** Sign every account out everywhere, and cancel unused reset links. Returns how many sessions ended. */
export function signOutEveryone(db: Db): number {
  db.prepare('DELETE FROM tokens WHERE used_at IS NULL').run();
  return Number(db.prepare('DELETE FROM sessions').run().changes);
}

async function main(argv: string[]) {
  const [command, arg, arg2] = argv;
  const noteAt = argv.indexOf('--note');
  const note = noteAt > 0 ? argv[noteAt + 1] || '' : '';
  const rest = (from: number) => argv.slice(from).filter((a, i, all) => a !== '--note' && all[i - 1] !== '--note');
  const config = loadConfig();
  const db = openDb(join(config.dataDir, 'classroomstack.sqlite'));
  try {
    if (command === 'users') {
      for (const u of listUsers(db)) console.log(`${u.email}\t${u.name}\t${u.createdAt}`);
    } else if (command === 'stats') {
      console.log(JSON.stringify(stats(db), null, 2));
    } else if (command === 'create-user' && arg) {
      const pw = await makeUser(db, arg, rest(2).join(' '));
      console.log(`Made an account for ${arg}. Temporary password: ${pw}\nIt's shown only this once; they choose their own at the first sign-in.`);
    } else if (command === 'grant' && arg && arg2 && rest(3).length) {
      const count = grantPlan(db, rest(3), arg, arg2, note);
      console.log(`Gave ${count} teacher(s) ${arg} until ${arg2}${note ? ` (${note})` : ''}. It applies when they sign in, or when they make an account with that email.`);
    } else if (command === 'grants') {
      for (const g of listGrants(db)) console.log(`${g.email}\t${g.plan}\tuntil ${g.until.slice(0, 10)}\t${g.note}`);
    } else if (command === 'revoke' && arg) {
      console.log(`Took the plan back from ${revokeGrants(db, rest(1))} teacher(s).`);
    } else if (command === 'reset-password' && arg) {
      const pw = await resetPassword(db, arg);
      console.log(`New password for ${arg}: ${pw}\nIt's shown only this once. Sign in with it; every other session was signed out.`);
    } else if (command === 'backup' && arg) {
      console.log(`Backed up to ${await backupTo(db, config.dataDir, arg)}`);
    } else if (command === 'prune-backups' && arg && arg2) {
      const gone = pruneBackups(arg, Number(arg2));
      console.log(gone.length ? `Deleted ${gone.length} backup(s) older than ${arg2} days:\n${gone.join('\n')}` : `No backups older than ${arg2} days.`);
    } else if (command === 'sign-out-everyone') {
      console.log(`Signed out ${signOutEveryone(db)} session(s). Unused password-reset links no longer work.`);
    } else {
      console.log('Usage: node server/src/admin.ts users | stats | create-user <email> [name] | reset-password <email> | grant <plan> <YYYY-MM-DD> <email>... [--note text] | grants | revoke <email>... | backup <folder> | prune-backups <folder> <days> | sign-out-everyone');
      process.exitCode = command ? 1 : 0;
    }
  } finally {
    db.close();
  }
}

if (import.meta.main) {
  main(process.argv.slice(2)).catch((e) => { console.error((e as Error).message); process.exit(1); });
}
