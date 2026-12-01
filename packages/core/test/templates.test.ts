import { describe, it, expect, beforeEach } from 'vitest';
import { createMemoryStore, createRepo, ValidationError, type Repo } from '../src/index.ts';

let repo: Repo;
beforeEach(() => { repo = createRepo(createMemoryStore()); });

async function sampleStack() {
  const { stack, screen } = await repo.stacks.create({ title: 'Morning meeting' });
  await repo.stacks.update(stack.id, { notes: 'Start at 8:45' });
  const s2 = await repo.screens.create(stack.id, { title: 'Brain break' });
  await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'clock', x: 40, y: 40, w: 180, h: 120 });
  await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'text', x: 260, y: 40, w: 300, h: 160, data: { text: 'Good morning!' } });
  await repo.widgets.add({ stackId: stack.id, screenId: s2.id, type: 'timer', x: 40, y: 40, w: 200, h: 140, data: { minutes: 3 } });
  await repo.widgets.add({ stackId: stack.id, screenId: null, type: 'traffic-light', x: 1400, y: 40, w: 130, h: 180 });
  return stack;
}

describe('templates', () => {
  it('captures a stack as a template payload without ids', async () => {
    const stack = await sampleStack();
    const t = await repo.templates.fromStack(stack.id);
    expect(t.format).toBe('classroomstack-template');
    expect(t.stack).toMatchObject({ title: 'Morning meeting', notes: 'Start at 8:45' });
    expect(t.screens.map((s) => s.title)).toEqual(['Screen 1', 'Brain break']);
    expect(t.screens[0]!.widgets.map((w) => w.type)).toEqual(['clock', 'text']);
    expect(t.stackWidgets.map((w) => w.type)).toEqual(['traffic-light']);
    expect(JSON.stringify(t)).not.toContain(stack.id);
  });

  it('applies a template as a new stack in a class', async () => {
    const stack = await sampleStack();
    const payload = await repo.templates.fromStack(stack.id);
    const c = await repo.classes.create({ title: 'Div 3' });
    const made = await repo.templates.apply(payload, { classId: c.id, title: 'Tuesday meeting' });
    expect(made).toMatchObject({ title: 'Tuesday meeting', classId: c.id, notes: 'Start at 8:45' });
    const screens = await repo.screens.list(made.id);
    expect(screens.map((s) => s.title)).toEqual(['Screen 1', 'Brain break']);
    const onFirst = await repo.widgets.forScreen(made.id, screens[0]!.id);
    expect(onFirst.map((w) => w.type).sort()).toEqual(['clock', 'text', 'traffic-light']);
    expect(onFirst.find((w) => w.type === 'text')!.data).toEqual({ text: 'Good morning!' });
  });

  it('refuses a payload in the wrong format', async () => {
    await expect(repo.templates.apply({ format: 'nope' } as never)).rejects.toBeInstanceOf(ValidationError);
  });

  it('saves a stack as one of my templates and lists it', async () => {
    const stack = await sampleStack();
    const saved = await repo.templates.save(stack.id, { name: 'My morning', category: 'daily' });
    expect(saved).toMatchObject({ name: 'My morning', category: 'daily' });
    expect((await repo.templates.list()).map((t) => t.name)).toEqual(['My morning']);
    await repo.templates.remove(saved.id);
    expect(await repo.templates.list()).toEqual([]);
  });
});
