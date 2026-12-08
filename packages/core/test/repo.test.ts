import { describe, it, expect, beforeEach } from 'vitest';
import { createMemoryStore, createRepo, ValidationError, type Repo } from '../src/index.ts';

function fixedClock() {
  let t = Date.parse('2026-10-14T08:00:00.000Z');
  return () => new Date((t += 1000)).toISOString();
}
function counterIds() {
  let n = 0;
  return () => 'id' + ++n;
}

let repo: Repo;
beforeEach(() => {
  repo = createRepo(createMemoryStore(), { now: fixedClock(), newId: counterIds() });
});

describe('classes', () => {
  it('creates classes in order with a colour and lists them in order', async () => {
    const a = await repo.classes.create({ title: 'Div 3' });
    const b = await repo.classes.create({ title: 'Div 4' });
    expect(a.colour).toMatch(/^#[0-9A-F]{6}$/i);
    expect(b.order).toBeGreaterThan(a.order);
    expect((await repo.classes.list()).map((c) => c.title)).toEqual(['Div 3', 'Div 4']);
  });

  it('renames, keeps notes per unit, and reorders', async () => {
    const a = await repo.classes.create({ title: 'A' });
    const b = await repo.classes.create({ title: 'B' });
    await repo.classes.update(a.id, { title: 'Science', unitNotes: { Ecosystems: 'Bring soil samples' } });
    await repo.classes.reorder([b.id, a.id]);
    const list = await repo.classes.list();
    expect(list.map((c) => c.title)).toEqual(['B', 'Science']);
    expect(list[1]!.unitNotes).toEqual({ Ecosystems: 'Bring soil samples' });
  });

  it('trashing a class trashes its stacks, and restoring brings both back', async () => {
    const c = await repo.classes.create({ title: 'Div 3' });
    const { stack } = await repo.stacks.create({ title: 'Monday', classId: c.id });
    const { stack: other } = await repo.stacks.create({ title: 'Loose' });
    await repo.classes.trash(c.id);
    expect(await repo.classes.list()).toEqual([]);
    expect((await repo.stacks.list()).map((s) => s.id)).toEqual([other.id]);
    await repo.classes.restore(c.id);
    expect((await repo.stacks.list()).map((s) => s.id).sort()).toEqual([stack.id, other.id].sort());
  });
});

describe('stacks and screens', () => {
  it('a new stack comes with its first screen', async () => {
    const { stack, screen } = await repo.stacks.create({ title: 'Morning' });
    expect(screen).toMatchObject({ stackId: stack.id, title: 'Screen 1', order: 0 });
    expect(await repo.screens.list(stack.id)).toHaveLength(1);
  });

  it('defaults a blank title and filters stacks by class', async () => {
    const c = await repo.classes.create({ title: 'Div 3' });
    const { stack } = await repo.stacks.create({ classId: c.id });
    await repo.stacks.create({ title: 'Other' });
    expect(stack.title).toBe('Untitled stack');
    expect((await repo.stacks.list({ classId: c.id })).map((s) => s.id)).toEqual([stack.id]);
  });

  it('moves a stack between classes and sets its unit and notes', async () => {
    const c = await repo.classes.create({ title: 'Div 3' });
    const { stack } = await repo.stacks.create({ title: 'Plants' });
    await repo.stacks.update(stack.id, { classId: c.id, unit: 'Ecosystems', notes: 'Week 2' });
    expect(await repo.stacks.get(stack.id)).toMatchObject({ classId: c.id, unit: 'Ecosystems', notes: 'Week 2' });
  });

  it('adds numbered screens, renames and reorders them', async () => {
    const { stack, screen } = await repo.stacks.create({ title: 'Morning' });
    const s2 = await repo.screens.create(stack.id);
    const s3 = await repo.screens.create(stack.id, { title: 'Exit ticket' });
    expect(s2.title).toBe('Screen 2');
    await repo.screens.reorder(stack.id, [s3.id, screen.id, s2.id]);
    expect((await repo.screens.list(stack.id)).map((s) => s.title)).toEqual(['Exit ticket', 'Screen 1', 'Screen 2']);
  });

  it('will not delete the last screen of a stack', async () => {
    const { screen } = await repo.stacks.create({ title: 'Morning' });
    await expect(repo.screens.trash(screen.id)).rejects.toBeInstanceOf(ValidationError);
  });

  it('duplicates a screen with its widgets, right after the original', async () => {
    const { stack, screen } = await repo.stacks.create({ title: 'Morning' });
    const last = await repo.screens.create(stack.id, { title: 'Last' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140, data: { minutes: 5 } });
    const copy = await repo.screens.duplicate(screen.id);
    const titles = (await repo.screens.list(stack.id)).map((s) => s.title);
    expect(titles).toEqual(['Screen 1', 'Screen 1 (copy)', 'Last']);
    const copied = await repo.widgets.list(stack.id, { screenId: copy.id });
    expect(copied).toHaveLength(1);
    expect(copied[0]!.data).toEqual({ minutes: 5 });
    expect(last.order).toBeGreaterThan(0);
  });

  it('duplicates a whole stack with screens and widgets under new ids', async () => {
    const { stack, screen } = await repo.stacks.create({ title: 'Morning' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'clock', w: 180, h: 120 });
    await repo.widgets.add({ stackId: stack.id, screenId: null, type: 'text', w: 240, h: 140, data: { text: 'Every screen' } });
    const copy = await repo.stacks.duplicate(stack.id);
    expect(copy.title).toBe('Morning (copy)');
    const screens = await repo.screens.list(copy.id);
    expect(screens).toHaveLength(1);
    const widgets = await repo.widgets.list(copy.id);
    expect(widgets.map((w) => w.type).sort()).toEqual(['clock', 'text']);
    expect(widgets.find((w) => w.type === 'clock')!.screenId).toBe(screens[0]!.id);
    expect(widgets.find((w) => w.type === 'text')!.screenId).toBeNull();
    expect(new Set(widgets.map((w) => w.id)).has(screen.id)).toBe(false);
  });

  it('remembers when a stack was opened and lists recent stacks first', async () => {
    const { stack: a } = await repo.stacks.create({ title: 'A' });
    const { stack: b } = await repo.stacks.create({ title: 'B' });
    await repo.stacks.markOpened(a.id);
    await repo.stacks.markOpened(b.id);
    await repo.stacks.markOpened(a.id);
    expect((await repo.stacks.recent(5)).map((s) => s.title)).toEqual(['A', 'B']);
  });
});

describe('widgets', () => {
  async function setup() {
    const { stack, screen } = await repo.stacks.create({ title: 'Morning' });
    return { stack, screen };
  }

  it('adds a widget on top of the others, in a free spot when no position is given', async () => {
    const { stack, screen } = await setup();
    const a = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 });
    const b = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'clock', w: 180, h: 120 });
    expect(b.z).toBeGreaterThan(a.z);
    const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    expect(overlap).toBe(false);
  });

  it.each([[680, 880], [880, 680]])('keeps the clock and PDF side by side when the first widget is %ipx wide', async (firstWidth, secondWidth) => {
    const { stack, screen } = await setup();
    const add = (w: number) => repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: w === 680 ? 'teaching-clock' : 'pdf', w, h: w === 680 ? 460 : 620 });
    const first = await add(firstWidth);
    const second = await add(secondWidth);
    expect(second.x).toBeGreaterThanOrEqual(first.x + first.w);
    expect(second.y).toBe(first.y);
    expect(second.x + second.w).toBeLessThanOrEqual(1600);
  });

  it('places widgets with whole-pixel positions', async () => {
    const { stack, screen } = await setup();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 });
    const moved = await repo.widgets.place(w.id, { x: 101.6, y: 50.2 });
    expect(moved).toMatchObject({ x: 102, y: 50, w: 200, h: 140 });
  });

  it('saving a widget\'s own data never moves it back (regression: old app reset positions)', async () => {
    const { stack, screen } = await setup();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'scoreboard', x: 40, y: 40, w: 240, h: 160, data: { home: 0 } });
    await repo.widgets.place(w.id, { x: 500, y: 300 });
    await repo.widgets.patchData(w.id, { home: 3 });
    const now = await repo.widgets.get(w.id);
    expect(now).toMatchObject({ x: 500, y: 300, data: { home: 3 } });
  });

  it('merges data patches into the latest stored data', async () => {
    const { stack, screen } = await setup();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'scoreboard', w: 240, h: 160, data: { home: 0, away: 0 } });
    await repo.widgets.patchData(w.id, { home: 1 });
    await repo.widgets.patchData(w.id, { away: 2 });
    expect((await repo.widgets.get(w.id))!.data).toEqual({ home: 1, away: 2 });
  });

  it('skips a write when nothing in the data changed', async () => {
    const { stack, screen } = await setup();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'scoreboard', w: 240, h: 160, data: { home: 1 } });
    const same = await repo.widgets.patchData(w.id, { home: 1 });
    expect(same.version).toBe(w.version);
  });

  it('cannot change identity or placement through data or add options', async () => {
    const { stack, screen } = await setup();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'text', x: 10, y: 10, w: 240, h: 140, data: { id: 'evil', x: 999, text: 'hi' } });
    expect(w.id).not.toBe('evil');
    expect(w.x).toBe(10);
    expect(w.data).toEqual({ id: 'evil', x: 999, text: 'hi' });
  });

  it('lists a screen\'s widgets together with the stack-wide ones', async () => {
    const { stack, screen } = await setup();
    const s2 = await repo.screens.create(stack.id);
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 });
    await repo.widgets.add({ stackId: stack.id, screenId: s2.id, type: 'dice', w: 160, h: 160 });
    await repo.widgets.add({ stackId: stack.id, screenId: null, type: 'clock', w: 180, h: 120 });
    const onFirst = await repo.widgets.forScreen(stack.id, screen.id);
    expect(onFirst.map((w) => w.type).sort()).toEqual(['clock', 'timer']);
  });

  it('brings a widget to the front and sends it to the back', async () => {
    const { stack, screen } = await setup();
    const a = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 });
    const b = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'clock', w: 180, h: 120 });
    const front = await repo.widgets.bringToFront(a.id);
    expect(front.z).toBeGreaterThan(b.z);
    const back = await repo.widgets.sendToBack(a.id);
    expect(back.z).toBeLessThan(b.z);
  });

  it('duplicates a widget slightly offset, and locks and titles widgets', async () => {
    const { stack, screen } = await setup();
    const a = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', x: 40, y: 40, w: 200, h: 140, data: { minutes: 5 } });
    const copy = await repo.widgets.duplicate(a.id);
    expect(copy).toMatchObject({ x: 64, y: 64, data: { minutes: 5 }, type: 'timer' });
    expect(copy.id).not.toBe(a.id);
    expect(await repo.widgets.update(a.id, { locked: true, title: 'Clean-up' })).toMatchObject({ locked: true, title: 'Clean-up' });
  });

  it('trashes and restores widgets', async () => {
    const { stack, screen } = await setup();
    const a = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 });
    await repo.widgets.trash(a.id);
    expect(await repo.widgets.list(stack.id)).toEqual([]);
    await repo.widgets.restore(a.id);
    expect((await repo.widgets.list(stack.id)).map((w) => w.id)).toEqual([a.id]);
  });
});

describe('trash', () => {
  it('lists trashed things and purges ones older than 30 days with their children', async () => {
    const clock = fixedClock();
    let offsetDays = 0;
    const now = () => new Date(Date.parse(clock()) + offsetDays * 86400000).toISOString();
    const r = createRepo(createMemoryStore(), { now, newId: counterIds() });
    const { stack, screen } = await r.stacks.create({ title: 'Old' });
    await r.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 });
    await r.stacks.trash(stack.id);
    expect((await r.trash.list()).stacks.map((s) => s.id)).toEqual([stack.id]);
    offsetDays = 31;
    const purged = await r.trash.purgeOlderThan(30);
    expect(purged).toBeGreaterThanOrEqual(3);
    expect(await r.stacks.get(stack.id)).toBeUndefined();
    expect(await r.store.list('widgets', { includeTrashed: true })).toEqual([]);
  });
});
