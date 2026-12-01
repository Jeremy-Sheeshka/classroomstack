// The app hands core reactive (Proxy-wrapped) objects. Core must accept them everywhere:
// structuredClone and IndexedDB both refuse to copy proxies, so core copies data as JSON.
import { it, expect } from 'vitest';
import { createMemoryStore, createRepo } from '../src/index.ts';

const deepProxy = <T extends object>(o: T): T => new Proxy(o, { get: (t, k) => { const v = Reflect.get(t, k); return v && typeof v === 'object' ? deepProxy(v as object) : v; } }) as T;

it('adds, updates and duplicates widgets whose data is a proxy', async () => {
  const repo = createRepo(createMemoryStore());
  const { stack, screen } = await repo.stacks.create({ title: 'P' });
  const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'scoreboard', w: 300, h: 200, data: deepProxy({ teams: [{ name: 'A', score: 1 }] }) });
  await repo.widgets.patchData(w.id, deepProxy({ teams: [{ name: 'A', score: 2 }] }));
  const copy = await repo.widgets.duplicate(w.id);
  expect(copy.data).toEqual({ teams: [{ name: 'A', score: 2 }] });
});

it('applies a template payload that is a proxy', async () => {
  const repo = createRepo(createMemoryStore());
  const payload = deepProxy({ format: 'classroomstack-template', version: 1, stack: { title: 'T' }, screens: [{ title: 'S', widgets: [{ type: 'journal', x: 0, y: 0, w: 300, h: 200, data: { prompts: ['a', 'b'] } }] }], stackWidgets: [] });
  const stack = await repo.templates.apply(payload as never);
  expect((await repo.widgets.list(stack.id))[0]!.data).toEqual({ prompts: ['a', 'b'] });
});

it('stores a whole document given as a proxy', async () => {
  const store = createMemoryStore();
  const t = '2026-10-14T08:00:00.000Z';
  await store.insert('classes', deepProxy({ id: 'c1', createdAt: t, updatedAt: t, version: 0, trashedAt: null, title: 'X', colour: '#2B5CE6', order: 0, notes: '', unitNotes: { u: 'n' }, behaviours: [], periods: [], syncStudents: false }));
  expect((await store.get('classes', 'c1'))!.unitNotes).toEqual({ u: 'n' });
});
