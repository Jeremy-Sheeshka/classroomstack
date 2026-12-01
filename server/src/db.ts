// The database: one SQLite file in DATA_DIR, through Node's built-in node:sqlite (no native modules
// to compile). Changes to its shape are numbered migrations, applied once each, in order, at start.
import { DatabaseSync } from 'node:sqlite';

const MIGRATIONS: string[] = [
  // 1: workspaces (one per teacher, or one shared by a team) and their documents and files.
  `CREATE TABLE workspaces (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     created_at TEXT NOT NULL,
     seq INTEGER NOT NULL DEFAULT 0 -- the last change number handed out in this workspace
   );
   CREATE TABLE docs (
     ws TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
     coll TEXT NOT NULL,
     id TEXT NOT NULL,
     version INTEGER NOT NULL,
     updated_at TEXT NOT NULL,
     seq INTEGER NOT NULL, -- the change number of the last write, for sync
     deleted INTEGER NOT NULL DEFAULT 0, -- 1: removed (kept so other computers hear about it)
     data TEXT, -- the document as JSON; NULL once removed
     PRIMARY KEY (ws, coll, id)
   ) WITHOUT ROWID;
   CREATE INDEX docs_by_seq ON docs (ws, seq);
   CREATE TABLE blobs (
     ws TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
     key TEXT NOT NULL,
     size INTEGER NOT NULL,
     created_at TEXT NOT NULL,
     PRIMARY KEY (ws, key)
   ) WITHOUT ROWID;`,
  // 2: accounts. Each teacher has a personal workspace; sessions and emailed tokens are stored only
  // as hashes, so a copy of the database can't be used to sign in.
  `CREATE TABLE users (
     id TEXT PRIMARY KEY,
     email TEXT NOT NULL UNIQUE COLLATE NOCASE,
     name TEXT NOT NULL DEFAULT '',
     password_hash TEXT,
     workspace_id TEXT NOT NULL REFERENCES workspaces(id),
     created_at TEXT NOT NULL,
     verified_at TEXT
   );
   CREATE TABLE sessions (
     id TEXT PRIMARY KEY, -- sha256 of the cookie's token
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     seen_at TEXT NOT NULL,
     user_agent TEXT NOT NULL DEFAULT ''
   );
   CREATE INDEX sessions_by_user ON sessions (user_id);
   CREATE TABLE tokens (
     id TEXT PRIMARY KEY, -- sha256 of the emailed token
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     kind TEXT NOT NULL, -- reset
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     used_at TEXT
   );`,
  // 3: a file's type, so it's served back as what it is.
  `ALTER TABLE blobs ADD COLUMN type TEXT NOT NULL DEFAULT 'application/octet-stream';`,
  // 4: plans and payments (the hosted service). plan_until: when a paid plan runs out (then it's Free).
  `ALTER TABLE workspaces ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';
   ALTER TABLE workspaces ADD COLUMN plan_until TEXT;
   ALTER TABLE workspaces ADD COLUMN stripe_customer TEXT;
   ALTER TABLE workspaces ADD COLUMN stripe_subscription TEXT;
   CREATE TABLE billing_events (id TEXT PRIMARY KEY, type TEXT NOT NULL, received_at TEXT NOT NULL);`,
  // 5: a password the admin command made must be changed at the next sign-in.
  `ALTER TABLE users ADD COLUMN password_temporary INTEGER NOT NULL DEFAULT 0;`,
  // 6: teams (teachers who share stacks with each other) and shared stacks.
  `CREATE TABLE teams (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL
   );
   CREATE TABLE team_members (
     team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     role TEXT NOT NULL DEFAULT 'teacher', -- owner | teacher
     joined_at TEXT NOT NULL,
     PRIMARY KEY (team_id, user_id)
   ) WITHOUT ROWID;
   CREATE TABLE team_invites (
     id TEXT PRIMARY KEY, -- sha256 of the invitation's token
     team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
     email TEXT NOT NULL COLLATE NOCASE,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     used_at TEXT
   );
   CREATE TABLE shares (
     id TEXT PRIMARY KEY, -- random; it's the link
     ws TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
     team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
     title TEXT NOT NULL,
     payload TEXT NOT NULL, -- the stack as a template, with the files it shows
     size INTEGER NOT NULL,
     created_at TEXT NOT NULL
   );
   CREATE INDEX shares_by_ws ON shares (ws);
   CREATE INDEX shares_by_team ON shares (team_id);`,
  // 7: plans given by the owner rather than bought (a school paying by invoice, a pilot). By email, so a
  // school can list its teachers before they have accounts; it applies as soon as they sign up.
  `CREATE TABLE plan_grants (
     email TEXT PRIMARY KEY COLLATE NOCASE,
     plan TEXT NOT NULL,
     until TEXT NOT NULL,
     note TEXT NOT NULL DEFAULT '',
     granted_at TEXT NOT NULL
   ) WITHOUT ROWID;`,
  // 8: an admin can turn an account off (a teacher who has left): it can't sign in, and its work stays
  // until it's handed over or deleted.
  `ALTER TABLE users ADD COLUMN disabled_at TEXT;`,
];

export type Db = DatabaseSync;

/** Open (or create) the database and bring it up to date. ':memory:' makes a throwaway one for tests. */
export function openDb(file: string): Db {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
  migrate(db);
  return db;
}

export function migrate(db: Db) {
  db.exec('CREATE TABLE IF NOT EXISTS migrations (id INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)');
  const done = new Set((db.prepare('SELECT id FROM migrations').all() as { id: number }[]).map((r) => r.id));
  MIGRATIONS.forEach((sql, i) => {
    const id = i + 1;
    if (done.has(id)) return;
    atomically(db, () => {
      db.exec(sql);
      db.prepare('INSERT INTO migrations (id, applied_at) VALUES (?, ?)').run(id, new Date().toISOString());
    });
  });
}

/** Run fn as one database transaction (joining one that's already open). */
export function atomically<T>(db: Db, fn: () => T): T {
  if (db.isTransaction) return fn();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** Make sure a workspace exists (documents and files belong to one). */
export function ensureWorkspace(db: Db, id: string, name = 'My classroom') {
  db.prepare('INSERT INTO workspaces (id, name, created_at) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING').run(id, name, new Date().toISOString());
}
