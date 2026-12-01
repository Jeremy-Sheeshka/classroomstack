import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, NotFoundError, ValidationError } from '../src/index.ts';

async function setup() {
  const repo = createRepo(createMemoryStore());
  const { stack, screen } = await repo.stacks.create({ title: 'Monday' });
  const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'checklist', w: 400, h: 300, data: { title: 'Arrival', items: [{ id: 'a', text: 'Hang up your coat', done: true }] } });
  return { repo, stack, screen, w };
}

describe('saved widgets', () => {
  it('keeps what the widget is (type, size, title, data), not where it was', async () => {
    const { repo, w } = await setup();
    const saved = await repo.savedWidgets.save(w.id, '  Arrival routine ');
    expect(saved).toMatchObject({ name: 'Arrival routine', type: 'checklist', w: 400, h: 300, data: { title: 'Arrival' } });
    expect(saved).not.toHaveProperty('x');
    expect(saved).not.toHaveProperty('stackId');
  });
  it('is a copy: changing the widget later leaves the saved one alone', async () => {
    const { repo, w } = await setup();
    const saved = await repo.savedWidgets.save(w.id, 'Arrival');
    await repo.widgets.patchData(w.id, { title: 'Changed' });
    expect((await repo.savedWidgets.get(saved.id))!.data['title']).toBe('Arrival');
  });
  it('lists by name, renames and removes', async () => {
    const { repo, w } = await setup();
    await repo.savedWidgets.save(w.id, 'Zebra');
    const b = await repo.savedWidgets.save(w.id, 'apple');
    expect((await repo.savedWidgets.list()).map((x) => x.name)).toEqual(['apple', 'Zebra']);
    await repo.savedWidgets.rename(b.id, 'Banana');
    await repo.savedWidgets.remove(b.id);
    expect((await repo.savedWidgets.list()).map((x) => x.name)).toEqual(['Zebra']);
  });
  it('falls back to the widget type for an empty name, and refuses a missing widget', async () => {
    const { repo, w } = await setup();
    expect((await repo.savedWidgets.save(w.id, '   ')).name).toBe('checklist');
    await expect(repo.savedWidgets.save('nope', 'x')).rejects.toBeInstanceOf(NotFoundError);
    await expect(repo.savedWidgets.rename((await repo.savedWidgets.list())[0]!.id, '   ')).rejects.toBeInstanceOf(ValidationError);
  });
  it('travels in a backup', async () => {
    const { repo, w } = await setup();
    await repo.savedWidgets.save(w.id, 'Arrival');
    const { exportBackup, importBackup } = await import('../src/backup.ts');
    const zip = await exportBackup(repo.store, { now: '2026-10-15T09:00:00.000Z' });
    const other = createRepo(createMemoryStore());
    await importBackup(other.store, zip);
    expect((await other.savedWidgets.list()).map((x) => x.name)).toEqual(['Arrival']);
  });
});
