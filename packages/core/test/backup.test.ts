import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, ValidationError } from '../src/index.ts';
import { exportBackup, importBackup } from '../src/backup.ts';
import { zipSync, strToU8 } from 'fflate';

async function filled() {
  const store = createMemoryStore();
  const repo = createRepo(store);
  const c = await repo.classes.create({ title: 'Div 3' });
  const { stack, screen } = await repo.stacks.create({ title: 'Morning', classId: c.id });
  await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'text', w: 240, h: 140, data: { text: 'Bonjour' } });
  await repo.classLists.create({ title: 'Div 3', classId: c.id, names: ['Ava', 'Ben'] });
  await store.blobs.put('file-1', new Uint8Array([9, 8, 7]));
  return { store, repo, stackId: stack.id };
}

describe('backup', () => {
  it('round-trips everything, including files, into an empty store', async () => {
    const { store } = await filled();
    const zip = await exportBackup(store);
    const fresh = createMemoryStore();
    const r = await importBackup(fresh, zip);
    expect(r.added).toBeGreaterThanOrEqual(5);
    for (const coll of ['classes', 'stacks', 'screens', 'widgets', 'classLists'] as const) {
      expect(await fresh.list(coll, { includeTrashed: true })).toEqual(await store.list(coll, { includeTrashed: true }));
    }
    expect(Array.from((await fresh.blobs.get('file-1'))!)).toEqual([9, 8, 7]);
  });

  it('merging keeps newer local changes and adds what is missing', async () => {
    const { store, repo, stackId } = await filled();
    const zip = await exportBackup(store);
    await repo.stacks.update(stackId, { title: 'Changed after backup' });
    const r = await importBackup(store, zip, { mode: 'merge' });
    expect(r.updated).toBe(0);
    expect((await repo.stacks.get(stackId))!.title).toBe('Changed after backup');
  });

  it('merging takes the copy that changed last, even when the other was saved more often', async () => {
    // a lesson moved to school by backup, used there in class (three saves), then changed once at home that evening
    const { store: home, stackId } = await filled();
    const school = createMemoryStore();
    await importBackup(school, await exportBackup(home));
    for (const [title, now] of [['In class', '2030-01-07T09:00:00.000Z'], ['Still in class', '2030-01-07T09:20:00.000Z'], ['After class', '2030-01-07T10:00:00.000Z']]) {
      await school.patch('stacks', stackId, { title }, { now });
    }
    await home.patch('stacks', stackId, { title: 'Planned that evening' }, { now: '2030-01-07T19:00:00.000Z' });
    const r = await importBackup(school, await exportBackup(home), { mode: 'merge' });
    expect(r.updated).toBe(1);
    expect((await school.get('stacks', stackId))!.title).toBe('Planned that evening');
  });

  it('replace puts the store back exactly to the backup', async () => {
    const { store, repo } = await filled();
    const zip = await exportBackup(store);
    await repo.stacks.create({ title: 'Made later' });
    await importBackup(store, zip, { mode: 'replace' });
    expect((await repo.stacks.list()).map((s) => s.title)).toEqual(['Morning']);
  });

  it('refuses something that is not a Classroom Stack backup, and changes nothing', async () => {
    const { store, repo } = await filled();
    const bad = zipSync({ 'manifest.json': strToU8(JSON.stringify({ format: 'other' })) });
    await expect(importBackup(store, bad)).rejects.toBeInstanceOf(ValidationError);
    await expect(importBackup(store, new Uint8Array([1, 2, 3]))).rejects.toBeInstanceOf(ValidationError);
    expect((await repo.stacks.list()).length).toBe(1);
  });

  it('refuses a backup with an invalid document before writing anything', async () => {
    const { store } = await filled();
    const zip = zipSync({
      'manifest.json': strToU8(JSON.stringify({ format: 'classroomstack-backup', version: 1, createdAt: '2026-10-14T08:00:00.000Z', counts: {} })),
      'data/classes.json': strToU8(JSON.stringify([{ id: 'x', title: '' }])),
    });
    const before = (await store.list('classes')).length;
    await expect(importBackup(store, zip)).rejects.toBeInstanceOf(ValidationError);
    expect((await store.list('classes')).length).toBe(before);
  });
});
