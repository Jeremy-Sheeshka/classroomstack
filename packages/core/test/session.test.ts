import { expect, it } from 'vitest';
import { createMemoryStore, createRepo, publicStackTemplate } from '../src/index.ts';

it('Teach again remaps links and keeps files, setup and unchecked work intact across sessions', async () => {
  const repo = createRepo(createMemoryStore());
  const { stack, screen } = await repo.stacks.create({ title: 'Example' });
  const add = (type: string, data: Record<string, unknown>) =>
    repo.widgets.add({ stackId: stack.id, screenId: screen.id, type, data, w: 440, h: 320 });
  await add('pdf', { fileId: 'handout', page: 2, ink: { 2: [1] } });
  await add('timer', { durationMs: 90000, remainingMs: 1000, label: 'Read' });
  await add('link', { screenId: screen.id });
  await add('fraction-circles', { circles: [{ d: 3, on: [2] }] });
  const opts = { classId: null, title: 'Monday', reset: ['timer', 'pdf'] };
  const session = await repo.stacks.teachAgain(stack.id, opts);
  expect(session.lessonId).toBe(stack.id);
  const copied = await repo.widgets.list(session.id);
  const data = (type: string) => copied.find(w => w.type === type)!.data;
  expect(data('pdf')).toEqual({ fileId: 'handout', page: 1, ink: {} });
  expect(data('timer')).toMatchObject({ durationMs: 90000, label: 'Read', remainingMs: null });
  expect(data('link').screenId).toBe((await repo.screens.list(session.id))[0]!.id);
  expect(data('fraction-circles').circles).toEqual([{ d: 3, on: [2] }]);
  const next = await repo.stacks.teachAgain(session.id, { ...opts, reset: ['fraction-circles'] });
  expect(next.lessonId).toBe(stack.id);
  expect((await repo.widgets.list(next.id)).find(w => w.type === 'fraction-circles')!.data.circles).toEqual([{ d: 3, on: [] }]);
  expect((await repo.widgets.list(stack.id)).find(w => w.type === 'pdf')!.data.ink).toEqual({ 2: [1] });
  expect((await repo.stacks.duplicate(session.id)).lessonId).toBeNull();
});

it('shares only the current tree goal and settings, leaving every forest and its progress with the teacher', async () => {
  const repo = createRepo(createMemoryStore());
  const { stack, screen } = await repo.stacks.create({});
  const trees = [
    { id: 'one', grove: 'Class A', title: 'Books', target: 10, shared: true, done: 3 },
    { id: 'two', grove: 'Class B', title: 'Journals', target: 24, done: 7 },
  ];
  await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'grow-tree', w: 600, h: 450,
    data: { trees, currentId: 'one', cooldown: 3 } });
  const original = await repo.templates.fromStack(stack.id);
  const shared = publicStackTemplate(original);
  expect(shared.screens[0]!.widgets[0]!.data).toEqual({ goalTitle: 'Books', classSize: 10, shared: true, cooldown: 3 });
  expect(publicStackTemplate(shared)).toEqual(shared);
  expect(original.screens[0]!.widgets[0]!.data.trees).toEqual(trees);
  const session = await repo.stacks.teachAgain(stack.id, { classId: null, title: 'Reading', reset: ['grow-tree'] });
  expect((await repo.widgets.list(session.id))[0]!.data).toMatchObject({ goalTitle: 'Books', classSize: 10, trees: [] });
});

it('a different class starts with no old roster, history or live room even if reset is unchecked', async () => {
  const repo = createRepo(createMemoryStore());
  const { stack, screen } = await repo.stacks.create({});
  const group = await repo.classes.create({ title: 'Friday' });
  for (const type of ['participation', 'name-picker', 'group-maker', 'stations', 'exit-ticket']) {
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type, w: 560, h: 320,
      data: { names: ['Private'], taskChecks: ['Private'], last: 'Private', room: 'Private', question: 'Why?' } });
  }
  const opts = { classId: group.id, title: 'Reading', reset: [] };
  const copy = await repo.stacks.teachAgain(stack.id, opts);
  expect(copy.classId).toBe(group.id);
  const tools = await repo.widgets.list(copy.id);
  expect(JSON.stringify(tools)).not.toContain('Private');
  expect(tools.find(w => w.type === 'exit-ticket')!.data.question).toBe('Why?');
  await expect(repo.stacks.teachAgain(stack.id, { ...opts, classId: 'missing' })).rejects.toThrow();
  expect(await repo.stacks.list()).toHaveLength(2);
});
