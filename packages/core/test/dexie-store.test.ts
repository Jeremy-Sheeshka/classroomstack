import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { Dexie } from 'dexie';
import { runStoreContract } from './contract.ts';
import { createDexieStore } from '../src/drivers/dexie.ts';
import { createRepo } from '../src/index.ts';

let n = 0;
runStoreContract('dexie (IndexedDB)', () => createDexieStore({ name: `test-${Date.now()}-${++n}` }));

describe('dexie upgrades', () => {
  it('a version 1 database (before saved widgets) opens with everything kept, and gains the new table', async () => {
    const name = `upgrade-${Date.now()}`;
    // The first released schema, written out by hand so this test keeps checking the real upgrade.
    const v1 = new Dexie(name);
    v1.version(1).stores({
      classes: 'id', stacks: 'id, classId, lastOpenedAt', screens: 'id, stackId', widgets: 'id, stackId, screenId',
      classLists: 'id, classId', files: 'id, rootId, folder', linkedRoots: 'id', events: 'id, date', settings: 'id',
      templates: 'id', blobs: 'key', handles: 'id',
    });
    const at = '2026-10-14T08:00:00.000Z';
    await v1.table('classes').put({ id: 'c1', title: 'Div 3', colour: '#2B5CE6', notes: '', order: 0, unitNotes: {}, createdAt: at, updatedAt: at, version: 1, trashedAt: null });
    v1.close();

    const store = createDexieStore({ name });
    const repo = createRepo(store);
    expect((await repo.classes.list()).map((c) => c.title)).toEqual(['Div 3']);
    const { stack, screen } = await repo.stacks.create({ title: 'Monday' });
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 300, h: 200 });
    await repo.savedWidgets.save(w.id, 'Five-minute timer');
    expect((await repo.savedWidgets.list()).map((x) => x.name)).toEqual(['Five-minute timer']);
    expect(store.db.verno).toBe(4);
    store.close();
  });

  it('a version 3 database (before routines) opens with everything kept, and gains the routines table', async () => {
    const name = `upgrade3-${Date.now()}`;
    const v3 = new Dexie(name);
    const first = {
      classes: 'id', stacks: 'id, classId, lastOpenedAt', screens: 'id, stackId', widgets: 'id, stackId, screenId',
      classLists: 'id, classId', files: 'id, rootId, folder', linkedRoots: 'id', events: 'id, date', settings: 'id',
      templates: 'id', blobs: 'key', handles: 'id',
    };
    v3.version(1).stores(first);
    v3.version(2).stores({ savedWidgets: 'id' });
    v3.version(3).stores({ attendance: 'id, classId, date', logEntries: 'id, classId, studentId', rewards: 'id, classId', plans: 'id, classId, week', lessons: 'id, classId' });
    const at = '2026-10-20T08:00:00.000Z';
    await v3.table('classes').put({ id: 'c1', title: 'Div 3', colour: '#2B5CE6', notes: '', order: 0, unitNotes: {}, createdAt: at, updatedAt: at, version: 1, trashedAt: null });
    await v3.table('rewards').put({ id: 'r1', classId: 'c1', name: 'Extra recess', cost: 20, emoji: '⚽', order: 0, createdAt: at, updatedAt: at, version: 0, trashedAt: null });
    v3.close();

    const store = createDexieStore({ name });
    const repo = createRepo(store);
    expect((await repo.rewards.list('c1')).map((r) => r.name)).toEqual(['Extra recess']);
    await repo.routines.create('c1', { title: 'Morning arrival', start: { kind: 'time', time: '08:40' } });
    expect((await repo.routines.list('c1')).map((r) => r.title)).toEqual(['Morning arrival']);
    expect(store.db.verno).toBe(4);
    store.close();
  });
});
