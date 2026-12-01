// Undo / redo for the board. Wrap a Store; while an action runs inside record(), every write it
// makes is captured with the document's before and after state. Undo puts the "before" states back
// (and redo the "after" states) as NEW versions, so sync treats an undo as an ordinary change.
import type { CollectionName } from './schemas.ts';
import type { AnyDoc, Store } from './store.ts';

interface Change { coll: CollectionName; id: string; before?: AnyDoc; after?: AnyDoc }
interface Entry { label: string; changes: Change[] }

export interface History {
  /** Use this store for the repo so its writes can be recorded. */
  readonly store: Store;
  record<T>(label: string, fn: () => Promise<T>): Promise<T>;
  undo(): Promise<void>;
  redo(): Promise<void>;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undoLabel: string | null;
  readonly redoLabel: string | null;
  onChange(listener: () => void): () => void;
  clear(): void;
}

export function createHistory(inner: Store, opts: { limit?: number; now?: () => string } = {}): History {
  const limit = opts.limit ?? 100;
  const now = opts.now ?? (() => new Date().toISOString());
  const undoStack: Entry[] = [];
  const redoStack: Entry[] = [];
  const listeners = new Set<() => void>();
  let recording: Map<string, Change> | null = null;

  const notify = () => { for (const l of listeners) l(); };
  const key = (coll: string, id: string) => `${coll}/${id}`;

  // Wrap a store (the base one, or a transaction's handle) so every write made while an action is
  // being recorded is captured with the document's state before and after.
  function wrap(target: Store): Store {
    // Note the document's state before the action's first write to it. If that write fails (a
    // compare-and-set refused because another window's change landed first), the note is dropped, so
    // the retry notes the newer state and undo doesn't take the other change away with it.
    async function write<R>(coll: CollectionName, id: string, run: () => Promise<R>, after: (r: R) => AnyDoc | undefined): Promise<R> {
      const rec = recording;
      const k = key(coll, id);
      const fresh = !!rec && !rec.has(k);
      if (rec && fresh) rec.set(k, { coll, id, before: await target.get(coll, id) });
      let r: R;
      try {
        r = await run();
      } catch (err) {
        if (rec && fresh) rec.delete(k);
        throw err;
      }
      const c = rec?.get(k);
      if (c) c.after = after(r);
      return r;
    }
    return {
      kind: target.kind,
      get: (c, id) => target.get(c, id),
      list: (c, q) => target.list(c, q),
      insert: (coll, doc) => write(coll, doc.id, () => target.insert(coll, doc), (r) => r),
      put: (coll, doc) => write(coll, doc.id, () => target.put(coll, doc), (r) => r),
      patch: (coll, id, p, o) => write(coll, id, () => target.patch(coll, id, p, o), (r) => r),
      remove: (coll, id) => write(coll, id, () => target.remove(coll, id), () => undefined),
      transaction: (fn) => target.transaction((tx) => fn(wrap(tx))),
      subscribe: (l) => target.subscribe(l),
      blobs: target.blobs,
    };
  }
  const store = wrap(inner);

  // Put each document back to `target` state as a fresh version.
  async function apply(changes: Change[], pick: 'before' | 'after') {
    await inner.transaction(async (tx) => {
      for (const c of changes) {
        const target = c[pick];
        const cur = await tx.get(c.coll, c.id);
        if (!target) { if (cur) await tx.remove(c.coll, c.id); continue; }
        const version = Math.max(cur?.version ?? 0, target.version) + 1;
        await tx.put(c.coll, { ...target, version, updatedAt: now() } as never);
      }
    });
  }

  return {
    store,
    async record(label, fn) {
      if (recording) return fn(); // nested: belongs to the outer action
      recording = new Map();
      try {
        const result = await fn();
        const changes = [...recording.values()].filter((c) => JSON.stringify(c.before) !== JSON.stringify(c.after));
        if (changes.length) {
          undoStack.push({ label, changes });
          if (undoStack.length > limit) undoStack.shift();
          redoStack.length = 0;
          notify();
        }
        return result;
      } finally {
        recording = null;
      }
    },
    async undo() {
      const e = undoStack.pop();
      if (!e) return;
      await apply([...e.changes].reverse(), 'before');
      redoStack.push(e);
      notify();
    },
    async redo() {
      const e = redoStack.pop();
      if (!e) return;
      await apply(e.changes, 'after');
      undoStack.push(e);
      notify();
    },
    get canUndo() { return undoStack.length > 0; },
    get canRedo() { return redoStack.length > 0; },
    get undoLabel() { return undoStack.at(-1)?.label ?? null; },
    get redoLabel() { return redoStack.at(-1)?.label ?? null; },
    onChange(l) { listeners.add(l); return () => { listeners.delete(l); }; },
    clear() { undoStack.length = 0; redoStack.length = 0; notify(); },
  };
}
