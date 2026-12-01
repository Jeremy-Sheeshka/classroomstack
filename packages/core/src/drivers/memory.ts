// In-memory Store: used by tests, and as the model the other drivers must behave like.
import { parseDoc, type CollectionName, type DocByCollection } from '../schemas.ts';
import { ConflictError, NotFoundError } from '../errors.ts';
import { matchesQuery, type ChangeEvent, type PatchOptions, type Query, type Store } from '../store.ts';
import { createTxView } from '../txview.ts';

type Tables = Map<CollectionName, Map<string, unknown>>;


const clone = <T>(v: T): T => structuredClone(v);

export function createMemoryStore(): Store {
  const tables: Tables = new Map();
  const blobs = new Map<string, Uint8Array>();
  const listeners = new Set<(e: ChangeEvent) => void>();

  const table = (coll: CollectionName) => {
    let t = tables.get(coll);
    if (!t) { t = new Map(); tables.set(coll, t); }
    return t;
  };
  const emit = (e: ChangeEvent) => { for (const l of listeners) l(e); };

  const store: Store = {
    kind: 'memory',

    async get(coll, id) {
      const d = table(coll).get(id);
      return d === undefined ? undefined : clone(d) as never;
    },

    async list<C extends CollectionName>(coll: C, query?: Query) {
      const out: DocByCollection[C][] = [];
      for (const d of table(coll).values()) {
        if (matchesQuery(d as Record<string, unknown>, query)) out.push(clone(d) as DocByCollection[C]);
      }
      return out;
    },

    async insert(coll, doc) {
      const t = table(coll);
      if (t.has(doc.id)) throw new ConflictError(`${coll}/${doc.id} already exists`);
      const saved = parseDoc(coll, { ...doc, version: 1 });
      t.set(saved.id, clone(saved));
      emit({ coll, id: saved.id, kind: 'put', doc: clone(saved) });
      return clone(saved) as never;
    },

    async put(coll, doc) {
      const saved = parseDoc(coll, doc);
      table(coll).set(saved.id, clone(saved));
      emit({ coll, id: saved.id, kind: 'put', doc: clone(saved) });
      return clone(saved) as never;
    },

    async patch(coll, id, patch, opts: PatchOptions = {}) {
      const t = table(coll);
      const cur = t.get(id) as Record<string, unknown> | undefined;
      if (!cur) throw new NotFoundError(`${coll}/${id} not found`);
      if (opts.expectedVersion !== undefined && cur['version'] !== opts.expectedVersion) {
        throw new ConflictError(`${coll}/${id} changed (version ${String(cur['version'])}, expected ${opts.expectedVersion})`, clone(cur));
      }
      const next = parseDoc(coll, {
        ...cur,
        ...patch,
        id,
        createdAt: cur['createdAt'],
        version: (cur['version'] as number) + 1,
        updatedAt: opts.now ?? new Date().toISOString(),
      });
      t.set(id, clone(next));
      emit({ coll, id, kind: 'put', doc: clone(next) });
      return clone(next) as never;
    },

    async remove(coll, id) {
      if (table(coll).delete(id)) emit({ coll, id, kind: 'remove' });
    },

    async transaction(fn) {
      const { view, changes } = createTxView(store);
      const result = await fn(view);
      const c = changes();
      for (const ch of c.docs) {
        if (ch.doc) table(ch.coll).set(ch.id, clone(ch.doc)); else table(ch.coll).delete(ch.id);
      }
      for (const b of c.blobs) {
        if (b.data) blobs.set(b.key, new Uint8Array(b.data)); else blobs.delete(b.key);
      }
      for (const ch of c.docs) emit(ch.doc ? { coll: ch.coll, id: ch.id, kind: 'put', doc: clone(ch.doc) } : { coll: ch.coll, id: ch.id, kind: 'remove' });
      return result;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },

    blobs: {
      async put(key, data) { blobs.set(key, new Uint8Array(data)); },
      async get(key) { const b = blobs.get(key); return b ? new Uint8Array(b) : undefined; },
      async delete(key) { blobs.delete(key); },
      async keys() { return [...blobs.keys()]; },
    },
  };
  return store;
}
