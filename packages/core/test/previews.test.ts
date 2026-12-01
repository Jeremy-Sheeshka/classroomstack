// Card previews: the first screen of each stack (and of a template) as boxes the cards can draw.
import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, previewOfTemplate } from '../src/index.ts';

describe('stack previews', () => {
  it('shows the first screen with the widgets that show on every screen, in drawing order', async () => {
    const repo = createRepo(createMemoryStore());
    const { stack, screen } = await repo.stacks.create({ title: 'Morning' });
    await repo.screens.update(screen.id, { background: { kind: 'colour', value: '#DEEBE2' } });
    const second = await repo.screens.create(stack.id, { title: 'Later' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'text', x: 40, y: 40, w: 600, h: 200, data: { text: 'Good morning, everyone!' } });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', x: 700, y: 40, w: 300, h: 200 });
    await repo.widgets.add({ stackId: stack.id, screenId: null, type: 'clock', x: 1200, y: 40, w: 300, h: 160 });
    await repo.widgets.add({ stackId: stack.id, screenId: second.id, type: 'dice', x: 40, y: 400, w: 200, h: 200 });
    const gone = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'poll', x: 40, y: 400, w: 300, h: 300 });
    await repo.widgets.trash(gone.id);

    const p = (await repo.stacks.previews())[stack.id]!;
    expect(p.background).toEqual({ kind: 'colour', value: '#DEEBE2' });
    expect(p.widgets.map((w) => w.type)).toEqual(['text', 'timer', 'clock']);
    expect(p.widgets[0]).toMatchObject({ x: 40, y: 40, w: 600, h: 200, text: 'Good morning, everyone!' });
    expect(p.widgets[1]!.text).toBe('');
  });

  it('uses the stack background when the screen has none, and copes with an empty stack', async () => {
    const repo = createRepo(createMemoryStore());
    const { stack } = await repo.stacks.create({ title: 'Plain' });
    await repo.stacks.update(stack.id, { background: { kind: 'gradient', value: 'linear-gradient(#fff, #eee)' } });
    const p = (await repo.stacks.previews())[stack.id]!;
    expect(p).toEqual({ background: { kind: 'gradient', value: 'linear-gradient(#fff, #eee)' }, widgets: [] });
  });

  it('leaves out deleted stacks', async () => {
    const repo = createRepo(createMemoryStore());
    const { stack } = await repo.stacks.create({ title: 'Gone' });
    await repo.stacks.trash(stack.id);
    expect(await repo.stacks.previews()).toEqual({});
  });
});

describe('template previews', () => {
  it('shows the first screen of a template payload', () => {
    const p = previewOfTemplate({
      format: 'classroomstack-template', version: 1, stack: { title: 'T', background: null },
      screens: [{ title: 'One', background: { kind: 'colour', value: '#F4EBD9' }, notes: '', widgets: [{ type: 'journal', x: 0, y: 0, w: 400, h: 300, z: 1, rotation: 0, locked: false, title: null, data: { prompts: ['How are you?'] } }] }],
      stackWidgets: [{ type: 'clock', x: 1300, y: 0, w: 300, h: 200, z: 2, rotation: 0, locked: false, title: null, data: {} }],
    } as never);
    expect(p.background).toEqual({ kind: 'colour', value: '#F4EBD9' });
    expect(p.widgets.map((w) => [w.type, w.text])).toEqual([['journal', 'How are you?'], ['clock', '']]);
  });
});
