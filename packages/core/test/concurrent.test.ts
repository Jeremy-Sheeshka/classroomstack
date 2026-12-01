// Changes made close together must all be kept: two quick clicks in Settings, a tool saving its own state
// while the teacher saves its settings, quick taps down the attendance list, or the board and the
// projector window at once. Each change merges into the newest copy, never into one read before another
// change landed (mergePatch in src/repo/upsert.ts). Found by e2e/home.spec.mjs, where "sounds off" was
// lost after "24-hour clock".
import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, createHistory, type Store, type PatchOptions } from '../src/index.ts';
import type { CollectionName } from '../src/schemas.ts';
import { createDexieStore } from '../src/drivers/dexie.ts';

const drivers: Record<string, () => () => Store> = {
  // each returns a way to open the same database again, as a second window would
  memory: () => { const store = createMemoryStore(); return () => store; },
  dexie: () => { const name = 'concurrent-' + Math.random().toString(36).slice(2); return () => createDexieStore({ name }); },
};

describe.each(Object.keys(drivers))('changes close together, on the %s store', (driver) => {
  const fresh = () => createRepo(drivers[driver]!()());

  it('keeps every settings change made at the same time', async () => {
    const repo = fresh();
    await repo.settings.get();
    await Promise.all([
      repo.settings.update({ prefs: { timeFormat: '24h' } }),
      repo.settings.update({ prefs: { sounds: false } }),
      repo.settings.update({ prefs: { weekStart: 0 } }),
      repo.settings.update({ lastBackupAt: '2026-10-16T12:00:00.000Z' }),
    ]);
    const s = await repo.settings.get();
    expect(s.prefs).toMatchObject({ timeFormat: '24h', sounds: false, weekStart: 0 });
    expect(s.lastBackupAt).toBe('2026-10-16T12:00:00.000Z');
  });

  it('keeps settings changed in two windows at once', async () => {
    const open = drivers[driver]!();
    const board = createRepo(open()), projector = createRepo(open());
    await board.settings.get();
    await Promise.all([board.settings.update({ prefs: { locale: 'fr-CA' } }), projector.settings.update({ prefs: { tips: false } })]);
    expect((await board.settings.get()).prefs).toMatchObject({ locale: 'fr-CA', tips: false });
  });

  it("keeps a tool's own state and its settings, saved at the same moment", async () => {
    const repo = fresh();
    const { stack, screen } = await repo.stacks.create({ title: 'Morning' });
    const timer = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 300, h: 200, data: { seconds: 300 } });
    await Promise.all([repo.widgets.patchData(timer.id, { remaining: 120 }), repo.widgets.patchData(timer.id, { sound: 'chime' })]);
    expect((await repo.widgets.get(timer.id))!.data).toMatchObject({ seconds: 300, remaining: 120, sound: 'chime' });
  });

  it('keeps every attendance mark from quick taps, and every planner cell', async () => {
    const repo = fresh();
    const cls = await repo.classes.create({ title: 'Div 3' });
    const list = await repo.classLists.create({ title: 'Div 3', classId: cls.id, names: ['Ava', 'Ben', 'Chloé', 'Dev'] });
    const ids = list.students.map((s) => s.id);
    await repo.attendance.mark(cls.id, '2026-10-15', { [ids[0]!]: 'present' }); // the day's record exists
    await Promise.all(ids.slice(1).map((id) => repo.attendance.mark(cls.id, '2026-10-15', { [id]: 'late' })));
    expect(Object.keys((await repo.attendance.forDay(cls.id, '2026-10-15'))!.marks).sort()).toEqual([...ids].sort());
    await repo.plans.setCell(cls.id, '2026-10-15', '0:0', { text: 'Gym' });
    await Promise.all([repo.plans.setCell(cls.id, '2026-10-15', '0:1', { text: 'Math' }), repo.plans.setCell(cls.id, '2026-10-15', '0:2', { text: 'French' })]);
    expect(Object.keys((await repo.plans.forWeek(cls.id, '2026-10-15'))!.cells).sort()).toEqual(['0:0', '0:1', '0:2']);
  });

  it('keeps student edits made close together', async () => {
    const repo = fresh();
    const list = await repo.classLists.create({ title: 'Div 3', names: ['Ava', 'Ben'] });
    const [ava, ben] = list.students;
    await Promise.all([
      repo.classLists.updateStudent(list.id, ava!.id, { hidden: true }),
      repo.classLists.updateStudent(list.id, ben!.id, { group: 'Blue' }),
      repo.classLists.addStudents(list.id, ['Chloé']),
    ]);
    const after = (await repo.classLists.get(list.id))!;
    expect(after.students.map((s) => s.name)).toEqual(['Ava', 'Ben', 'Chloé']);
    expect(after.students[0]).toMatchObject({ hidden: true });
    expect(after.students[1]).toMatchObject({ group: 'Blue' });
  });

  it('keeps two quick edits to one student (a group, then a note)', async () => {
    const repo = fresh();
    const list = await repo.classLists.create({ title: 'Div 3', names: ['Ava', 'Ben'] });
    const ava = list.students[0]!;
    await Promise.all([
      repo.classLists.updateStudent(list.id, ava.id, { tags: ['Reading group B'] }),
      repo.classLists.updateStudent(list.id, ava.id, { notes: 'Loves maps' }),
    ]);
    expect((await repo.classLists.get(list.id))!.students[0]).toMatchObject({ tags: ['Reading group B'], notes: 'Loves maps' });
  });

  it("the class list editor's save keeps a profile change made while it was open", async () => {
    const repo = fresh();
    const list = await repo.classLists.create({ title: 'Div 3', names: ['Ava', 'Ben'] });
    const ava = list.students[0]!;
    await Promise.all([
      repo.classLists.updateStudent(list.id, ava.id, { notes: 'Loves maps', birthday: '03-14' }),
      repo.classLists.setNames(list.id, ['Ava', 'Ben', 'Chloé']),
    ]);
    const after = (await repo.classLists.get(list.id))!;
    expect(after.students.map((s) => s.name)).toEqual(['Ava', 'Ben', 'Chloé']);
    expect(after.students[0]).toMatchObject({ id: ava.id, notes: 'Loves maps', birthday: '03-14' });
    expect(after.students[2]).toMatchObject({ notes: '', tags: [], birthday: '', hidden: false });
  });

  it("the editor's names: who stays keeps everything (a new spelling too), who's gone goes, new names join", async () => {
    const repo = fresh();
    const list = await repo.classLists.create({ title: 'Div 3', names: ['Ava', 'Ben'] });
    const [ava, ben] = list.students;
    await repo.classLists.updateStudent(list.id, ben!.id, { group: 'Blue', hidden: true });
    const after = await repo.classLists.setNames(list.id, ['Dev', 'BEN']);
    expect(after.students.map((s) => s.name)).toEqual(['Dev', 'BEN']);
    expect(after.students[1]).toMatchObject({ id: ben!.id, group: 'Blue', hidden: true });
    expect(after.students.some((s) => s.id === ava!.id)).toBe(false);
  });

  it("undo after a change that had to be worked out again keeps the other window's change", async () => {
    const base = drivers[driver]!()();
    const projector = createRepo(base);
    const { stack, screen } = await projector.stacks.create({ title: 'Morning' });
    const timer = await projector.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 300, h: 200, data: { seconds: 300 } });
    // The projector window's save lands once, between this window's read and its write.
    let raced = false;
    const racy = Object.assign(Object.create(base), {
      async patch(coll: CollectionName, id: string, p: never, o?: PatchOptions) {
        if (!raced && coll === 'widgets') { raced = true; await projector.widgets.patchData(timer.id, { sound: 'chime' }); }
        return base.patch(coll, id, p, o);
      },
    }) as Store;
    const history = createHistory(racy);
    const board = createRepo(history.store);
    await history.record('Pause', () => board.widgets.patchData(timer.id, { remaining: 120 }));
    expect(raced).toBe(true);
    expect((await board.widgets.get(timer.id))!.data).toMatchObject({ seconds: 300, remaining: 120, sound: 'chime' });
    await history.undo();
    const data = (await board.widgets.get(timer.id))!.data;
    expect(data).toMatchObject({ seconds: 300, sound: 'chime' });
    expect(data).not.toHaveProperty('remaining');
  });
});
