// Browser Store on IndexedDB (via Dexie). This is where a Free-mode teacher's work lives.
import { Dexie, type Table } from 'dexie';
import { parseDoc, type CollectionName, type DocByCollection } from '../schemas.ts';
import { ConflictError, NotFoundError, StorageFullError } from '../errors.ts';
import { matchesQuery, type ChangeEvent, type PatchOptions, type Query, type Store } from '../store.ts';
import { createTxView } from '../txview.ts';

// Secondary indexes per collection (IndexedDB can't index null, so null filters fall back to a scan).
const INDEXES: Record<CollectionName, string> = {
  classes: 'id',
  stacks: 'id, classId, lastOpenedAt',
  screens: 'id, stackId',
  widgets: 'id, stackId, screenId',
  classLists: 'id, classId',
  files: 'id, rootId, folder',
  linkedRoots: 'id',
  events: 'id, date',
  settings: 'id',
  templates: 'id',
  savedWidgets: 'id',
  attendance: 'id, classId, date',
  logEntries: 'id, classId, studentId',
  rewards: 'id, classId',
  plans: 'id, classId, week',
  lessons: 'id, classId',
  routines: 'id, classId',
};
// Tables added after the first version, by the version that added them (IndexedDB upgrades in place).
const ADDED_IN: Record<number, CollectionName[]> = { 2: ['savedWidgets'], 3: ['attendance', 'logEntries', 'rewards', 'plans', 'lessons'], 4: ['routines'] };
const INDEXED_FIELDS: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(INDEXES).map(([c, spec]) => [c, new Set(spec.split(',').map((s) => s.trim()).slice(1))]),
);

class ClassroomDB extends Dexie {
  blobs!: Table<{ key: string; data: Uint8Array }, string>;
  /** Folder handles from the File System Access API (structured-cloneable, browser only). */
  handles!: Table<{ id: string; handle: unknown }, string>;
  constructor(name: string) {
    super(name);
    const later = new Set(Object.values(ADDED_IN).flat());
    const first = Object.fromEntries(Object.entries(INDEXES).filter(([c]) => !later.has(c as CollectionName)));
    this.version(1).stores({ ...first, blobs: 'key', handles: 'id' });
    for (const [v, colls] of Object.entries(ADDED_IN)) this.version(Number(v)).stores(Object.fromEntries(colls.map((c) => [c, INDEXES[c]])));
  }
}

function mapError(err: unknown): never {
  const name = (err as { name?: string })?.name;
  if (name === 'QuotaExceededError' || (err as { inner?: { name?: string } })?.inner?.name === 'QuotaExceededError') {
    throw new StorageFullError('This browser is out of space for Classroom Stack. Download a backup, then delete stacks or pictures you no longer need and empty Recently deleted.');
  }
  throw err;
}

export interface DexieStoreOptions {
  /** IndexedDB database name (one per teacher profile). */
  name?: string;
}

/** Folder handles (File System Access API) for linked folders: the browser keeps them between visits. */
export interface HandleStore { get(id: string): Promise<unknown>; put(id: string, handle: unknown): Promise<void>; delete(id: string): Promise<void> }

export function createDexieStore(opts: DexieStoreOptions = {}): Store & { db: ClassroomDB; close(): void; handles: HandleStore } {
  const db = new ClassroomDB(opts.name ?? 'classroomstack');
  const listeners = new Set<(e: ChangeEvent) => void>();

  const table = (coll: CollectionName) => db.table(coll) as Table<Record<string, unknown>, string>;
  const emit = (e: ChangeEvent) => { for (const l of listeners) l(e); };

  const store: Store & { db: ClassroomDB; close(): void; handles: HandleStore } = {
    kind: 'dexie',
    db,
    close: () => db.close(),
    handles: {
      get: async (id) => (await db.handles.get(id))?.handle,
      put: async (id, handle) => { await db.handles.put({ id, handle }); },
      delete: async (id) => { await db.handles.delete(id); },
    },

    async get(coll, id) {
      return (await table(coll).get(id)) as never;
    },

    async list<C extends CollectionName>(coll: C, query?: Query) {
      const where = query?.where ?? {};
      const indexed = Object.entries(where).find(([k, v]) => INDEXED_FIELDS[coll]!.has(k) && (typeof v === 'string' || typeof v === 'number'));
      const rows = indexed
        ? await table(coll).where(indexed[0]).equals(indexed[1] as string).toArray()
        : await table(coll).toArray();
      return rows.filter((d) => matchesQuery(d, query)) as DocByCollection[C][];
    },

    async insert(coll, doc) {
      const saved = parseDoc(coll, { ...doc, version: 1 });
      try {
        await table(coll).add(saved as never);
      } catch (err) {
        if ((err as { name?: string }).name === 'ConstraintError') throw new ConflictError(`${coll}/${doc.id} already exists`);
        mapError(err);
      }
      emit({ coll, id: saved.id, kind: 'put', doc: saved });
      return saved as never;
    },

    async put(coll, doc) {
      const saved = parseDoc(coll, doc);
      try { await table(coll).put(saved as never); } catch (err) { mapError(err); }
      emit({ coll, id: saved.id, kind: 'put', doc: saved });
      return saved as never;
    },

    async patch(coll, id, patch, opts: PatchOptions = {}) {
      let next: DocByCollection[typeof coll] | undefined;
      // Our errors are thrown after the IndexedDB transaction, not inside it: Dexie re-wraps
      // errors whose name matches a DOMException name (e.g. NotFoundError) as its own classes.
      let missing = false;
      let conflict: Record<string, unknown> | undefined;
      try {
        await db.transaction('rw', table(coll), async () => {
          const cur = await table(coll).get(id);
          if (!cur) { missing = true; return; }
          if (opts.expectedVersion !== undefined && cur['version'] !== opts.expectedVersion) { conflict = cur; return; }
          next = parseDoc(coll, {
            ...cur,
            ...patch,
            id,
            createdAt: cur['createdAt'],
            version: (cur['version'] as number) + 1,
            updatedAt: opts.now ?? new Date().toISOString(),
          });
          await table(coll).put(next as never);
        });
      } catch (err) {
        if ((err as { name?: string }).name === 'ValidationError') throw err;
        mapError(err);
      }
      if (missing) throw new NotFoundError(`${coll}/${id} not found`);
      if (conflict) throw new ConflictError(`${coll}/${id} changed (version ${String(conflict['version'])}, expected ${opts.expectedVersion})`, conflict);
      emit({ coll, id, kind: 'put', doc: next });
      return next as never;
    },

    async remove(coll, id) {
      const existed = (await table(coll).get(id)) !== undefined;
      await table(coll).delete(id);
      if (existed) emit({ coll, id, kind: 'remove' });
    },

    async transaction(fn) {
      // Buffer the whole unit of work, then commit it in one short IndexedDB transaction that only
      // awaits Dexie calls (IndexedDB commits early if a transaction waits on anything else).
      const { view, changes } = createTxView(store);
      const result = await fn(view);
      const c = changes();
      if (!c.docs.length && !c.blobs.length) return result;
      const colls = [...new Set(c.docs.map((d) => d.coll))];
      const tables = [...colls.map((x) => table(x)), ...(c.blobs.length ? [db.blobs] : [])];
      try {
        await db.transaction('rw', tables, async () => {
          for (const coll of colls) {
            const dels = c.docs.filter((d) => d.coll === coll && !d.doc).map((d) => d.id);
            const puts = c.docs.filter((d) => d.coll === coll && d.doc).map((d) => d.doc as unknown as Record<string, unknown>);
            if (dels.length) await table(coll).bulkDelete(dels);
            if (puts.length) await table(coll).bulkPut(puts);
          }
          const bdel = c.blobs.filter((b) => !b.data).map((b) => b.key);
          const bput = c.blobs.filter((b) => b.data).map((b) => ({ key: b.key, data: b.data! }));
          if (bdel.length) await db.blobs.bulkDelete(bdel);
          if (bput.length) await db.blobs.bulkPut(bput);
        });
      } catch (err) { mapError(err); }
      for (const ch of c.docs) emit(ch.doc ? { coll: ch.coll, id: ch.id, kind: 'put', doc: ch.doc } : { coll: ch.coll, id: ch.id, kind: 'remove' });
      return result;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },

    blobs: {
      async put(key, data) { try { await db.blobs.put({ key, data: new Uint8Array(data) }); } catch (err) { mapError(err); } },
      async get(key) { const r = await db.blobs.get(key); return r ? new Uint8Array(r.data) : undefined; },
      async delete(key) { await db.blobs.delete(key); },
      async keys() { return (await db.blobs.toCollection().primaryKeys()) as string[]; },
    },
  };
  return store;
}
