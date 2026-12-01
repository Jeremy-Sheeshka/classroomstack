// The storage contract. Every Store driver (memory, browser/Dexie, server/SQLite, HTTP) must pass
// this same suite, so the app behaves the same whichever way a teacher uses Classroom Stack.
//   import { runStoreContract } from '@classroomstack/core/contract';
//   runStoreContract('dexie', async () => makeDexieStore());
import { describe, it, expect, beforeEach } from 'vitest';
import type { Store } from '../src/store.ts';
import { ConflictError, NotFoundError, ValidationError } from '../src/errors.ts';

const T0 = '2026-10-14T08:00:00.000Z';
const T1 = '2026-10-14T09:00:00.000Z';

function cls(id: string, extra: Record<string, unknown> = {}) {
  return { id, createdAt: T0, updatedAt: T0, version: 0, trashedAt: null, title: 'Class ' + id, colour: '#2B5CE6', order: 0, notes: '', unitNotes: {}, behaviours: [], periods: [], syncStudents: false, ...extra };
}

export function runStoreContract(name: string, makeStore: () => Promise<Store> | Store) {
  describe(`Store contract: ${name}`, () => {
    let store: Store;
    beforeEach(async () => { store = await makeStore(); });

    it('inserts a document and reads it back at version 1', async () => {
      const saved = await store.insert('classes', cls('c1'));
      expect(saved.version).toBe(1);
      expect(await store.get('classes', 'c1')).toEqual(saved);
    });

    it('refuses to insert a duplicate id', async () => {
      await store.insert('classes', cls('c1'));
      await expect(store.insert('classes', cls('c1'))).rejects.toBeInstanceOf(ConflictError);
    });

    it('refuses invalid documents', async () => {
      await expect(store.insert('classes', cls('c1', { title: '' }))).rejects.toBeInstanceOf(ValidationError);
      expect(await store.get('classes', 'c1')).toBeUndefined();
    });

    it('returns undefined for a missing document', async () => {
      expect(await store.get('classes', 'nope')).toBeUndefined();
    });

    it('lists with equality filters and hides trashed documents unless asked', async () => {
      await store.insert('stacks', { id: 's1', createdAt: T0, updatedAt: T0, version: 0, trashedAt: null, classId: 'c1', title: 'A', unit: null, order: 0, notes: '', pinned: false, lastOpenedAt: null, background: null });
      await store.insert('stacks', { id: 's2', createdAt: T0, updatedAt: T0, version: 0, trashedAt: null, classId: 'c2', title: 'B', unit: null, order: 1, notes: '', pinned: false, lastOpenedAt: null, background: null });
      await store.insert('stacks', { id: 's3', createdAt: T0, updatedAt: T0, version: 0, trashedAt: T1, classId: 'c1', title: 'C', unit: null, order: 2, notes: '', pinned: false, lastOpenedAt: null, background: null });
      const c1 = await store.list('stacks', { where: { classId: 'c1' } });
      expect(c1.map((d) => d.id).sort()).toEqual(['s1']);
      const withTrash = await store.list('stacks', { where: { classId: 'c1' }, includeTrashed: true });
      expect(withTrash.map((d) => d.id).sort()).toEqual(['s1', 's3']);
      const all = await store.list('stacks');
      expect(all.map((d) => d.id).sort()).toEqual(['s1', 's2']);
      const nullClass = await store.list('stacks', { where: { classId: null } });
      expect(nullClass).toEqual([]);
    });

    it('patches shallowly, bumps the version and the timestamp', async () => {
      await store.insert('classes', cls('c1'));
      const p = await store.patch('classes', 'c1', { title: 'Div 3' }, { now: T1 });
      expect(p).toMatchObject({ title: 'Div 3', colour: '#2B5CE6', version: 2, updatedAt: T1, createdAt: T0 });
      expect(await store.get('classes', 'c1')).toEqual(p);
    });

    it('validates patches and leaves the document unchanged when one is bad', async () => {
      await store.insert('classes', cls('c1'));
      await expect(store.patch('classes', 'c1', { colour: 'blue' })).rejects.toBeInstanceOf(ValidationError);
      expect((await store.get('classes', 'c1'))?.colour).toBe('#2B5CE6');
    });

    it('never lets a patch change the id', async () => {
      await store.insert('classes', cls('c1'));
      const p = await store.patch('classes', 'c1', { id: 'c2' } as never);
      expect(p.id).toBe('c1');
      expect(await store.get('classes', 'c2')).toBeUndefined();
    });

    it('rejects a patch made against an old version', async () => {
      await store.insert('classes', cls('c1'));
      await store.patch('classes', 'c1', { title: 'One' });
      await expect(store.patch('classes', 'c1', { title: 'Two' }, { expectedVersion: 1 })).rejects.toBeInstanceOf(ConflictError);
      expect((await store.get('classes', 'c1'))?.title).toBe('One');
      await expect(store.patch('classes', 'c1', { title: 'Two' }, { expectedVersion: 2 })).resolves.toMatchObject({ title: 'Two', version: 3 });
    });

    it('reports a patch on a missing document', async () => {
      await expect(store.patch('classes', 'missing', { title: 'x' })).rejects.toBeInstanceOf(NotFoundError);
    });

    it('removes documents, and removing a missing one is harmless', async () => {
      await store.insert('classes', cls('c1'));
      await store.remove('classes', 'c1');
      expect(await store.get('classes', 'c1')).toBeUndefined();
      await expect(store.remove('classes', 'c1')).resolves.toBeUndefined();
    });

    it('put stores a document as given (used by undo, import and sync)', async () => {
      await store.put('classes', cls('c1', { version: 7, updatedAt: T1 }));
      expect(await store.get('classes', 'c1')).toMatchObject({ version: 7, updatedAt: T1 });
      await store.put('classes', cls('c1', { version: 8, title: 'Again' }));
      expect(await store.get('classes', 'c1')).toMatchObject({ version: 8, title: 'Again' });
    });

    it('hands out copies, so changing a returned object changes nothing stored', async () => {
      const saved = await store.insert('classes', cls('c1'));
      saved.title = 'Mutated';
      const got = await store.get('classes', 'c1');
      expect(got?.title).toBe('Class c1');
      got!.unitNotes['x'] = 'y';
      expect((await store.get('classes', 'c1'))?.unitNotes).toEqual({});
    });

    it('tells subscribers about changes until they unsubscribe', async () => {
      const seen: string[] = [];
      const off = store.subscribe((e) => seen.push(`${e.kind}:${e.coll}:${e.id}`));
      await store.insert('classes', cls('c1'));
      await store.patch('classes', 'c1', { title: 'x' });
      await store.remove('classes', 'c1');
      off();
      await store.insert('classes', cls('c2'));
      expect(seen).toEqual(['put:classes:c1', 'put:classes:c1', 'remove:classes:c1']);
    });

    it('rolls back everything in a transaction that throws', async () => {
      await store.insert('classes', cls('c1'));
      await expect(store.transaction(async (tx) => {
        await tx.patch('classes', 'c1', { title: 'Inside' });
        await tx.insert('classes', cls('c2'));
        await tx.blobs.put('b1', new Uint8Array([1]));
        throw new Error('boom');
      })).rejects.toThrow('boom');
      expect((await store.get('classes', 'c1'))?.title).toBe('Class c1');
      expect(await store.get('classes', 'c2')).toBeUndefined();
      expect(await store.blobs.get('b1')).toBeUndefined();
    });

    it('commits a transaction that succeeds', async () => {
      const r = await store.transaction(async (tx) => {
        await tx.insert('classes', cls('c1'));
        await tx.insert('classes', cls('c2'));
        await tx.blobs.put('b1', new Uint8Array([7]));
        return 'ok';
      });
      expect(r).toBe('ok');
      expect((await store.list('classes')).length).toBe(2);
      expect(Array.from((await store.blobs.get('b1'))!)).toEqual([7]);
    });

    it('a transaction sees its own writes; nobody else does until it commits', async () => {
      await store.insert('classes', cls('c1'));
      await store.transaction(async (tx) => {
        await tx.insert('classes', cls('c2'));
        await tx.patch('classes', 'c1', { title: 'Renamed' });
        await tx.remove('classes', 'c1');
        expect(await tx.get('classes', 'c1')).toBeUndefined();
        expect((await tx.list('classes')).map((d) => d.id)).toEqual(['c2']);
        expect(await store.get('classes', 'c2')).toBeUndefined();
        expect((await store.get('classes', 'c1'))?.title).toBe('Class c1');
        await expect(tx.insert('classes', cls('c2'))).rejects.toBeInstanceOf(ConflictError);
      });
      expect((await store.list('classes')).map((d) => d.id)).toEqual(['c2']);
    });

    it('list inside a transaction applies filters to pending changes too', async () => {
      await store.insert('stacks', { id: 's1', createdAt: T0, updatedAt: T0, version: 0, trashedAt: null, classId: 'c1', title: 'A', unit: null, order: 0, notes: '', pinned: false, lastOpenedAt: null, background: null });
      await store.transaction(async (tx) => {
        await tx.patch('stacks', 's1', { classId: 'c2' });
        expect(await tx.list('stacks', { where: { classId: 'c1' } })).toEqual([]);
        expect((await tx.list('stacks', { where: { classId: 'c2' } })).map((d) => d.id)).toEqual(['s1']);
        await tx.patch('stacks', 's1', { trashedAt: T1 });
        expect(await tx.list('stacks')).toEqual([]);
        expect((await tx.list('stacks', { includeTrashed: true })).length).toBe(1);
      });
    });

    it('tells subscribers about a transaction only after it commits', async () => {
      const seen: string[] = [];
      store.subscribe((e) => seen.push(`${e.kind}:${e.id}`));
      await store.transaction(async (tx) => {
        await tx.insert('classes', cls('c1'));
        expect(seen).toEqual([]);
      });
      expect(seen).toEqual(['put:c1']);
      await expect(store.transaction(async (tx) => { await tx.insert('classes', cls('c2')); throw new Error('no'); })).rejects.toThrow('no');
      expect(seen).toEqual(['put:c1']);
    });

    it('a transaction inside a transaction joins it', async () => {
      await expect(store.transaction(async (tx) => {
        await tx.transaction(async (inner) => { await inner.insert('classes', cls('c1')); });
        throw new Error('outer failed');
      })).rejects.toThrow('outer failed');
      expect(await store.get('classes', 'c1')).toBeUndefined();
    });

    it('stores, lists and deletes blobs', async () => {
      const bytes = new Uint8Array([1, 2, 3, 250]);
      await store.blobs.put('file-1', bytes);
      expect(Array.from((await store.blobs.get('file-1'))!)).toEqual([1, 2, 3, 250]);
      expect(await store.blobs.keys()).toContain('file-1');
      await store.blobs.delete('file-1');
      expect(await store.blobs.get('file-1')).toBeUndefined();
    });
  });
}
