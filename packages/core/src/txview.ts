// Transactions as a unit of work. Inside store.transaction((tx) => ...), every write goes to an
// in-memory buffer; reads through `tx` see those pending writes; nothing outside sees them. When the
// callback finishes, the driver commits the whole buffer in one short atomic step (one IndexedDB
// transaction, one SQLite transaction...). If the callback throws, the buffer is simply dropped.
// This never relies on a database keeping a transaction open across our own async code, which real
// browsers don't allow (IndexedDB commits as soon as it is idle).
import { parseDoc, type CollectionName } from './schemas.ts';
import { ConflictError, NotFoundError } from './errors.ts';
import { matchesQuery, type AnyDoc, type PatchOptions, type Query, type Store } from './store.ts';

export interface DocChange { coll: CollectionName; id: string; doc?: AnyDoc } // doc undefined = remove
export interface BlobChange { key: string; data?: Uint8Array } // data undefined = delete
export interface TxChanges { docs: DocChange[]; blobs: BlobChange[] }

const clone = <T>(v: T): T => structuredClone(v);
const k = (coll: string, id: string) => `${coll}\u0000${id}`;

export function createTxView(base: Store): { view: Store; changes: () => TxChanges } {
  const puts = new Map<string, { coll: CollectionName; doc: AnyDoc }>();
  const removes = new Map<string, { coll: CollectionName; id: string }>();
  const blobPuts = new Map<string, Uint8Array>();
  const blobDels = new Set<string>();

  const stagePut = (coll: CollectionName, doc: AnyDoc) => {
    removes.delete(k(coll, doc.id));
    puts.set(k(coll, doc.id), { coll, doc: clone(doc) });
  };

  const view: Store = {
    kind: `${base.kind}:tx`,

    async get(coll, id) {
      const key = k(coll, id);
      if (removes.has(key)) return undefined;
      const p = puts.get(key);
      if (p) return clone(p.doc) as never;
      return base.get(coll, id);
    },

    async list(coll, query?: Query) {
      const rows = await base.list(coll, { includeTrashed: true, ...(query?.where ? { where: query.where } : {}) });
      const out = new Map<string, AnyDoc>(rows.map((d) => [d.id, d]));
      for (const r of removes.values()) if (r.coll === coll) out.delete(r.id);
      for (const p of puts.values()) if (p.coll === coll) out.set(p.doc.id, clone(p.doc));
      return [...out.values()].filter((d) => matchesQuery(d as unknown as Record<string, unknown>, query)) as never;
    },

    async insert(coll, doc) {
      if (await view.get(coll, doc.id)) throw new ConflictError(`${coll}/${doc.id} already exists`);
      const saved = parseDoc(coll, { ...doc, version: 1 });
      stagePut(coll, saved);
      return clone(saved) as never;
    },

    async put(coll, doc) {
      const saved = parseDoc(coll, doc);
      stagePut(coll, saved);
      return clone(saved) as never;
    },

    async patch(coll, id, patch, opts: PatchOptions = {}) {
      const cur = (await view.get(coll, id)) as Record<string, unknown> | undefined;
      if (!cur) throw new NotFoundError(`${coll}/${id} not found`);
      if (opts.expectedVersion !== undefined && cur['version'] !== opts.expectedVersion) {
        throw new ConflictError(`${coll}/${id} changed (version ${String(cur['version'])}, expected ${opts.expectedVersion})`, cur);
      }
      const next = parseDoc(coll, {
        ...cur,
        ...patch,
        id,
        createdAt: cur['createdAt'],
        version: (cur['version'] as number) + 1,
        updatedAt: opts.now ?? new Date().toISOString(),
      });
      stagePut(coll, next);
      return clone(next) as never;
    },

    async remove(coll, id) {
      if (!(await view.get(coll, id))) return;
      puts.delete(k(coll, id));
      removes.set(k(coll, id), { coll, id });
    },

    // A transaction started inside a transaction simply joins it.
    async transaction(fn) { return fn(view); },

    subscribe: (l) => base.subscribe(l),

    blobs: {
      async put(key, data) { blobDels.delete(key); blobPuts.set(key, new Uint8Array(data)); },
      async get(key) {
        if (blobDels.has(key)) return undefined;
        const b = blobPuts.get(key);
        return b ? new Uint8Array(b) : base.blobs.get(key);
      },
      async delete(key) { blobPuts.delete(key); blobDels.add(key); },
      async keys() {
        const keys = new Set((await base.blobs.keys()).filter((x) => !blobDels.has(x)));
        for (const x of blobPuts.keys()) keys.add(x);
        return [...keys];
      },
    },
  };

  return {
    view,
    changes: () => ({
      docs: [
        ...[...removes.values()].map((r) => ({ coll: r.coll, id: r.id })),
        ...[...puts.values()].map((p) => ({ coll: p.coll, id: p.doc.id, doc: p.doc })),
      ],
      blobs: [
        ...[...blobDels].map((key) => ({ key })),
        ...[...blobPuts].map(([key, data]) => ({ key, data })),
      ],
    }),
  };
}
