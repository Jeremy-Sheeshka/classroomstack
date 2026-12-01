// The server's Store: one workspace's documents and files. It behaves exactly like the browser's
// stores (the same contract suite runs against all of them). Documents are kept as JSON with their
// collection, id and version, plus a change number (seq) that sync uses to send only what's new.
// Removing a document leaves a tombstone, so other computers learn that it's gone. File contents
// live on disk (files/<workspace>/<hash of the key>); the database lists them.
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ConflictError, NotFoundError, createTxView, matchesQuery, parseDoc,
  type AnyDoc, type ChangeEvent, type CollectionName, type PatchOptions, type Query, type Store,
} from '@classroomstack/core';
import { atomically, type Db } from '../db.ts';

export interface SqlStoreOptions {
  db: Db;
  /** The workspace this store reads and writes. Every query is limited to it. */
  workspace: string;
  /** Where file contents go: <filesDir>/<workspace>/... */
  filesDir: string;
}

/** A change for sync: a document as it is now, or the news that it was removed. */
export interface SyncChange { coll: CollectionName; id: string; seq: number; doc: AnyDoc | null }

const copy = <T>(v: T): T => structuredClone(v);

export interface FileInfo { key: string; size: number; type: string }
export type SqlStore = Store & {
  changesSince(seq: number, limit?: number): { changes: SyncChange[]; seq: number; more: boolean };
  lastSeq(): number;
  putFile(key: string, data: Uint8Array, type: string): Promise<void>;
  fileInfo(key: string): FileInfo | undefined;
  filePath(key: string): string;
  files(): FileInfo[];
  usage(): { docsBytes: number; filesBytes: number };
};

export function createSqlStore({ db, workspace, filesDir }: SqlStoreOptions): SqlStore {
  const listeners = new Set<(e: ChangeEvent) => void>();
  const emit = (e: ChangeEvent) => { for (const l of listeners) l(e); };
  const dir = join(filesDir, workspace);
  const fileOf = (key: string) => join(dir, createHash('sha256').update(key).digest('hex'));

  const q = {
    get: db.prepare('SELECT data FROM docs WHERE ws = ? AND coll = ? AND id = ? AND deleted = 0'),
    list: db.prepare('SELECT data FROM docs WHERE ws = ? AND coll = ? AND deleted = 0'),
    nextSeq: db.prepare('UPDATE workspaces SET seq = seq + 1 WHERE id = ? RETURNING seq'),
    lastSeq: db.prepare('SELECT seq FROM workspaces WHERE id = ?'),
    upsert: db.prepare(`INSERT INTO docs (ws, coll, id, version, updated_at, seq, deleted, data) VALUES (?, ?, ?, ?, ?, ?, 0, ?)
      ON CONFLICT (ws, coll, id) DO UPDATE SET version = excluded.version, updated_at = excluded.updated_at, seq = excluded.seq, deleted = 0, data = excluded.data`),
    tomb: db.prepare('UPDATE docs SET deleted = 1, data = NULL, seq = ?, updated_at = ? WHERE ws = ? AND coll = ? AND id = ? AND deleted = 0'),
    since: db.prepare('SELECT coll, id, seq, deleted, data FROM docs WHERE ws = ? AND seq > ? ORDER BY seq LIMIT ?'),
    blobHas: db.prepare('SELECT 1 AS yes FROM blobs WHERE ws = ? AND key = ?'),
    blobPut: db.prepare('INSERT INTO blobs (ws, key, size, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (ws, key) DO UPDATE SET size = excluded.size, created_at = excluded.created_at'),
    blobDel: db.prepare('DELETE FROM blobs WHERE ws = ? AND key = ?'),
    blobKeys: db.prepare('SELECT key FROM blobs WHERE ws = ? ORDER BY key'),
    blobType: db.prepare('UPDATE blobs SET type = ? WHERE ws = ? AND key = ?'),
    blobInfo: db.prepare('SELECT key, size, type FROM blobs WHERE ws = ? AND key = ?'),
    blobList: db.prepare('SELECT key, size, type FROM blobs WHERE ws = ? ORDER BY key'),
    docsBytes: db.prepare('SELECT COALESCE(SUM(LENGTH(data)), 0) AS n FROM docs WHERE ws = ? AND deleted = 0'),
    filesBytes: db.prepare('SELECT COALESCE(SUM(size), 0) AS n FROM blobs WHERE ws = ?'),
  };

  const read = (coll: CollectionName, id: string): AnyDoc | undefined => {
    const row = q.get.get(workspace, coll, id) as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as AnyDoc) : undefined;
  };
  const seq = () => (q.nextSeq.get(workspace) as { seq: number } | undefined)?.seq ?? fail();
  const fail = (): never => { throw new NotFoundError(`workspace ${workspace} does not exist`); };
  const write = (coll: CollectionName, doc: AnyDoc) => { q.upsert.run(workspace, coll, doc.id, doc.version, doc.updatedAt, seq(), JSON.stringify(doc)); };
  const bury = (coll: CollectionName, id: string) => {
    if (!q.get.get(workspace, coll, id)) return false;
    q.tomb.run(seq(), new Date().toISOString(), workspace, coll, id);
    return true;
  };
  const writeFile = (key: string, data: Uint8Array) => {
    mkdirSync(dir, { recursive: true });
    const tmp = fileOf(key) + '.tmp-' + randomBytes(6).toString('hex');
    writeFileSync(tmp, data);
    renameSync(tmp, fileOf(key)); // a reader never sees half a file
  };

  const store = {
    kind: 'sqlite',

    async get(coll, id) { return read(coll, id) as never; },

    async list<C extends CollectionName>(coll: C, query?: Query) {
      const rows = q.list.all(workspace, coll) as { data: string }[];
      return rows.map((r) => JSON.parse(r.data)).filter((d) => matchesQuery(d, query)) as never;
    },

    async insert(coll, doc) {
      const saved = atomically(db, () => {
        if (read(coll, doc.id)) throw new ConflictError(`${coll}/${doc.id} already exists`);
        const d = parseDoc(coll, { ...doc, version: 1 });
        write(coll, d);
        return d;
      });
      emit({ coll, id: saved.id, kind: 'put', doc: copy(saved) });
      return saved as never;
    },

    async put(coll, doc) {
      const saved = parseDoc(coll, doc);
      atomically(db, () => write(coll, saved));
      emit({ coll, id: saved.id, kind: 'put', doc: copy(saved) });
      return copy(saved) as never;
    },

    async patch(coll, id, patch, opts: PatchOptions = {}) {
      const next = atomically(db, () => {
        const cur = read(coll, id) as Record<string, unknown> | undefined;
        if (!cur) throw new NotFoundError(`${coll}/${id} not found`);
        if (opts.expectedVersion !== undefined && cur['version'] !== opts.expectedVersion) {
          throw new ConflictError(`${coll}/${id} changed (version ${String(cur['version'])}, expected ${opts.expectedVersion})`, cur);
        }
        const d = parseDoc(coll, {
          ...cur,
          ...patch,
          id,
          createdAt: cur['createdAt'],
          version: (cur['version'] as number) + 1,
          updatedAt: opts.now ?? new Date().toISOString(),
        });
        write(coll, d);
        return d;
      });
      emit({ coll, id, kind: 'put', doc: copy(next) });
      return next as never;
    },

    async remove(coll, id) {
      if (atomically(db, () => bury(coll, id))) emit({ coll, id, kind: 'remove' });
    },

    async transaction(fn) {
      const { view, changes } = createTxView(store);
      const result = await fn(view);
      const c = changes();
      // File contents first (a file nobody lists yet is harmless), then the database in one step.
      for (const b of c.blobs) if (b.data) writeFile(b.key, b.data);
      atomically(db, () => {
        for (const ch of c.docs) { if (ch.doc) write(ch.coll, ch.doc); else bury(ch.coll, ch.id); }
        for (const b of c.blobs) { if (b.data) q.blobPut.run(workspace, b.key, b.data.length, new Date().toISOString()); else q.blobDel.run(workspace, b.key); }
      });
      for (const b of c.blobs) if (!b.data) rmSync(fileOf(b.key), { force: true });
      for (const ch of c.docs) emit(ch.doc ? { coll: ch.coll, id: ch.id, kind: 'put', doc: copy(ch.doc) } : { coll: ch.coll, id: ch.id, kind: 'remove' });
      return result;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },

    blobs: {
      async put(key, data) {
        writeFile(key, data);
        atomically(db, () => q.blobPut.run(workspace, key, data.length, new Date().toISOString()));
      },
      async get(key) {
        if (!q.blobHas.get(workspace, key)) return undefined;
        try { return new Uint8Array(readFileSync(fileOf(key))); } catch { return undefined; }
      },
      async delete(key) {
        atomically(db, () => q.blobDel.run(workspace, key));
        rmSync(fileOf(key), { force: true });
      },
      async keys() { return (q.blobKeys.all(workspace) as { key: string }[]).map((r) => r.key); },
    },

    /** The last change number handed out in this workspace. */
    lastSeq() { return (q.lastSeq.get(workspace) as { seq: number } | undefined)?.seq ?? 0; },

    /** A file with its type (the files API); blobs.put is the same without one. */
    async putFile(key: string, data: Uint8Array, type: string) {
      writeFile(key, data);
      atomically(db, () => { q.blobPut.run(workspace, key, data.length, new Date().toISOString()); q.blobType.run(type, workspace, key); });
    },
    fileInfo(key: string) { return q.blobInfo.get(workspace, key) as FileInfo | undefined; },
    filePath: fileOf,
    files() { return q.blobList.all(workspace) as unknown as FileInfo[]; },
    usage() {
      return { docsBytes: (q.docsBytes.get(workspace) as { n: number }).n, filesBytes: (q.filesBytes.get(workspace) as { n: number }).n };
    },

    /** Everything that changed after change number `since`, oldest first, for sync. */
    changesSince(since: number, limit = 500) {
      const rows = q.since.all(workspace, since, limit + 1) as { coll: CollectionName; id: string; seq: number; deleted: number; data: string | null }[];
      const more = rows.length > limit;
      const changes = rows.slice(0, limit).map((r) => ({ coll: r.coll, id: r.id, seq: r.seq, doc: r.deleted ? null : (JSON.parse(r.data as string) as AnyDoc) }));
      const last = changes.length ? changes[changes.length - 1]!.seq : ((q.lastSeq.get(workspace) as { seq: number } | undefined)?.seq ?? 0);
      return { changes, seq: more ? last : Math.max(last, since), more };
    },
  } satisfies Store & Record<string, unknown>;
  return store;
}
