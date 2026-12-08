// Edges of the repo: the 30-day purge, event ranges, file kinds and filters, screens, history details.
import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, createHistory, kindOf, defaultRng, NotFoundError, ValidationError } from '../src/index.ts';

const DAY = 86400000;
function clock(start = '2026-10-01T08:00:00.000Z') {
  let t = Date.parse(start);
  return { now: () => new Date(t).toISOString(), advance: (days: number) => { t += days * DAY; } };
}

describe('purging things deleted more than 30 days ago', () => {
  it('removes old classes, stacks with their screens and widgets, and old single widgets', async () => {
    const c = clock();
    const store = createMemoryStore();
    const repo = createRepo(store, { now: c.now });
    const cls = await repo.classes.create({ title: 'Old class' });
    const { stack, screen } = await repo.stacks.create({ title: 'Old stack' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'clock', w: 200, h: 100 });
    const keep = await repo.stacks.create({ title: 'Keep' });
    const oldWidget = await repo.widgets.add({ stackId: keep.stack.id, screenId: keep.screen.id, type: 'dice', w: 200, h: 100 });
    const newWidget = await repo.widgets.add({ stackId: keep.stack.id, screenId: keep.screen.id, type: 'timer', w: 200, h: 100 });
    await repo.classes.trash(cls.id);
    await repo.stacks.trash(stack.id);
    await repo.widgets.trash(oldWidget.id);
    c.advance(25);
    await repo.widgets.trash(newWidget.id);
    c.advance(10);

    const removed = await repo.trash.purgeOlderThan(30);
    expect(removed).toBe(5); // class, stack, its screen, its widget, the old widget
    expect(await store.get('classes', cls.id)).toBeUndefined();
    expect(await store.list('screens', { includeTrashed: true, where: { stackId: stack.id } })).toEqual([]);
    expect(await store.get('widgets', oldWidget.id)).toBeUndefined();
    expect((await store.get('widgets', newWidget.id))!.trashedAt).not.toBeNull(); // only 10 days ago: still restorable
    expect(await repo.trash.purgeOlderThan(30)).toBe(0);
  });

  it('removes old deleted files with their stored bytes, and old class lists', async () => {
    const c = clock();
    const store = createMemoryStore();
    const repo = createRepo(store, { now: c.now });
    const old = await repo.files.add({ name: 'old.png', mime: 'image/png', bytes: new Uint8Array([1, 2, 3]) });
    const recent = await repo.files.add({ name: 'recent.png', mime: 'image/png', bytes: new Uint8Array([4]) });
    const list = await repo.classLists.create({ title: 'Old list', names: ['Test A'] });
    await repo.files.trash(old.id);
    await repo.classLists.trash(list.id);
    c.advance(31);
    await repo.files.trash(recent.id);
    await repo.trash.purgeOlderThan(30);
    expect(await store.get('files', old.id)).toBeUndefined();
    expect(await store.blobs.get(old.blobKey!)).toBeUndefined();
    expect(await store.get('files', recent.id)).toBeDefined();
    expect(await store.blobs.get(recent.blobKey!)).toBeDefined();
    expect(await store.get('classLists', list.id)).toBeUndefined();
  });

  it('lists what is in the trash, newest kinds included', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const f = await repo.files.addLink({ name: 'Site', url: 'https://example.org' });
    await repo.files.trash(f.id);
    const t = await repo.trash.list();
    expect(t.files.map((x) => x.id)).toEqual([f.id]);
    expect(t.classes).toEqual([]);
  });
});

describe('events', () => {
  it('filters by date range and class, sorted by date then time', async () => {
    const repo = createRepo(createMemoryStore());
    await repo.events.create({ title: 'Assembly', date: '2026-11-11', time: '10:30' });
    await repo.events.create({ title: 'Bus duty', date: '2026-11-11', time: '08:15' });
    await repo.events.create({ title: 'Field trip', date: '2026-12-01', classId: 'c1' });
    await repo.events.create({ title: 'Pizza', date: '2026-10-31' });
    expect((await repo.events.list({ from: '2026-11-01', to: '2026-11-30' })).map((e) => e.title)).toEqual(['Bus duty', 'Assembly']);
    expect((await repo.events.list({ classId: 'c1' })).map((e) => e.title)).toEqual(['Field trip']);
    expect((await repo.events.list()).map((e) => e.title)).toEqual(['Pizza', 'Bus duty', 'Assembly', 'Field trip']);
  });
});

describe('files', () => {
  it.each([
    [{ name: 'a.PNG', mime: '' }, 'image'], [{ name: 'scan', mime: 'image/jpeg' }, 'image'], [{ name: 'unit.pdf', mime: '' }, 'pdf'],
    [{ name: 'song.mp3', mime: '' }, 'audio'], [{ name: 'x', mime: 'audio/ogg' }, 'audio'], [{ name: 'clip.webm', mime: '' }, 'video'],
    [{ name: 'plan.docx', mime: '' }, 'document'], [{ name: 'words.csv', mime: 'text/csv' }, 'document'], [{ name: 'thing.bin', mime: '' }, 'other'],
  ])('%o is %s', (f, kind) => {
    expect(kindOf({ source: 'stored', ...f } as never)).toBe(kind);
  });

  it('filters by folder, kind, favourites and linked folder, in natural name order', async () => {
    const repo = createRepo(createMemoryStore());
    const a = await repo.files.add({ name: 'Unit 10.pdf', mime: 'application/pdf', bytes: new Uint8Array([1]), folder: '/Math' });
    await repo.files.add({ name: 'Unit 2.pdf', mime: 'application/pdf', bytes: new Uint8Array([1]), folder: '/Math' });
    await repo.files.add({ name: 'cat.png', mime: 'image/png', bytes: new Uint8Array([1]), folder: '/Pictures' });
    const link = await repo.files.addLink({ name: '', url: 'https://example.org/song' });
    await repo.files.update(a.id, { favourite: true });
    expect((await repo.files.list({ folder: '/Math' })).map((f) => f.name)).toEqual(['Unit 2.pdf', 'Unit 10.pdf']);
    expect((await repo.files.list({ kind: 'image' })).map((f) => f.name)).toEqual(['cat.png']);
    expect((await repo.files.list({ favourites: true })).map((f) => f.name)).toEqual(['Unit 10.pdf']);
    expect((await repo.files.list({ rootId: null })).length).toBe(4);
    expect(link.name).toBe('https://example.org/song');
    expect(kindOf(link)).toBe('link');
    expect(await repo.files.bytes(link.id)).toBeUndefined();
    await expect(repo.files.bytes('missing')).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('screens', () => {
  it('moves only the chosen screen, respects both ends, and keeps its widgets attached', async () => {
    const repo = createRepo(createMemoryStore());
    const { stack, screen } = await repo.stacks.create({ firstScreenTitle: 'Écran 1' });
    const second = await repo.screens.create(stack.id, { title: (n) => `Écran ${n}` });
    const third = await repo.screens.create(stack.id);
    await repo.widgets.add({ stackId: stack.id, screenId: second.id, type: 'timer', w: 340, h: 260 });
    const titles = async () => (await repo.screens.list(stack.id)).map((s) => s.title);
    const ids = async () => (await repo.screens.list(stack.id)).map((s) => s.id);
    await repo.screens.move(stack.id, second.id, -1);
    await repo.screens.move(stack.id, second.id, -1); // already first: nothing changes
    // default names follow the order, like slide numbers
    expect(await ids()).toEqual([second.id, screen.id, third.id]);
    expect(await titles()).toEqual(['Écran 1', 'Écran 2', 'Screen 3']);
    await repo.screens.trash(third.id);
    await repo.screens.move(stack.id, third.id, -1);
    await repo.screens.move(stack.id, screen.id, 1);
    await repo.screens.move(stack.id, second.id, 1);
    expect(await ids()).toEqual([screen.id, second.id]);
    expect(await titles()).toEqual(['Écran 1', 'Écran 2']);
    expect((await repo.widgets.list(stack.id))[0]?.screenId).toBe(second.id);
  });

  it('a name the teacher chose stays with its screen when screens move', async () => {
    const repo = createRepo(createMemoryStore());
    const { stack, screen } = await repo.stacks.create({ title: 'Bus stop' });
    const talk = await repo.screens.create(stack.id, { title: 'Partner talk' });
    const third = await repo.screens.create(stack.id);
    await repo.screens.move(stack.id, talk.id, -1);
    await repo.screens.move(stack.id, third.id, -1);
    const after = await repo.screens.list(stack.id);
    expect(after.map((s) => s.id)).toEqual([talk.id, third.id, screen.id]);
    expect(after.map((s) => s.title)).toEqual(['Partner talk', 'Screen 2', 'Screen 3']);
  });

  it('a stack keeps at least one screen; a deleted screen can come back', async () => {
    const repo = createRepo(createMemoryStore());
    const { stack, screen } = await repo.stacks.create({ title: 'S' });
    await expect(repo.screens.trash(screen.id)).rejects.toBeInstanceOf(ValidationError);
    await expect(repo.screens.trash('nope')).rejects.toBeInstanceOf(NotFoundError);
    const second = await repo.screens.create(stack.id, { title: 'Two' });
    await repo.screens.trash(second.id);
    expect((await repo.screens.list(stack.id)).map((s) => s.title)).toEqual([screen.title]);
    await repo.screens.restore(second.id);
    expect((await repo.screens.list(stack.id)).map((s) => s.title)).toEqual([screen.title, 'Two']);
  });
});

describe('undo history details', () => {
  it('labels, redo, listeners, clear and the size limit', async () => {
    const store = createMemoryStore();
    const h = createHistory(store, { limit: 2 });
    const repo = createRepo(h.store);
    const seen: number[] = [];
    const off = h.onChange(() => seen.push(1));
    await h.record('Add A', () => repo.classes.create({ title: 'A' }));
    await h.record('Add B', () => repo.classes.create({ title: 'B' }));
    await h.record('Add C', () => repo.classes.create({ title: 'C' }));
    expect(h.undoLabel).toBe('Add C');
    await h.undo(); await h.undo();
    expect(h.canUndo).toBe(false); // the limit kept only the last two
    expect((await repo.classes.list()).map((c) => c.title)).toEqual(['A']);
    expect(h.redoLabel).toBe('Add B');
    await h.redo();
    expect((await repo.classes.list()).map((c) => c.title)).toEqual(['A', 'B']);
    expect(h.canRedo).toBe(true);
    h.clear();
    expect([h.canUndo, h.canRedo, h.undoLabel, h.redoLabel]).toEqual([false, false, null, null]);
    const before = seen.length;
    off();
    await h.record('Add D', () => repo.classes.create({ title: 'D' }));
    expect(seen.length).toBe(before);
  });

  it('undoes a put and a remove made through the history store', async () => {
    const store = createMemoryStore();
    const h = createHistory(store);
    const repo = createRepo(h.store);
    const cls = await repo.classes.create({ title: 'Keep me' });
    const ev = await repo.events.create({ title: 'Gone soon', date: '2026-11-01' });
    await h.record('Remove event', () => h.store.remove('events', ev.id));
    expect(await store.get('events', ev.id)).toBeUndefined();
    await h.undo();
    expect((await store.get('events', ev.id))!.title).toBe('Gone soon');
    await h.record('Rename', async () => { const c = (await h.store.get('classes', cls.id))!; await h.store.put('classes', { ...c, title: 'Renamed' }); });
    await h.undo();
    expect((await store.get('classes', cls.id))!.title).toBe('Keep me');
  });
});

it('the default random source gives numbers from 0 up to 1', () => {
  for (let i = 0; i < 50; i++) { const x = defaultRng(); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }
});
