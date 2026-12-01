import { describe, it, expect, beforeEach } from 'vitest';
import { createMemoryStore, createRepo, createHistory, type Repo, type History } from '../src/index.ts';

let history: History;
let repo: Repo;
beforeEach(() => {
  history = createHistory(createMemoryStore(), { limit: 3 });
  repo = createRepo(history.store);
});

async function board() {
  const { stack, screen } = await repo.stacks.create({ title: 'Morning' });
  return { stack, screen };
}

describe('undo / redo', () => {
  it('undoes and redoes adding a widget', async () => {
    const { stack, screen } = await board();
    const w = await history.record('Add timer', () => repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 }));
    expect(history.canUndo).toBe(true);
    expect(history.undoLabel).toBe('Add timer');
    await history.undo();
    expect(await repo.widgets.get(w.id)).toBeUndefined();
    expect(history.canRedo).toBe(true);
    await history.redo();
    expect(await repo.widgets.get(w.id)).toMatchObject({ type: 'timer' });
  });

  it('undoes a move back to the old spot', async () => {
    const { stack, screen } = await board();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', x: 40, y: 40, w: 200, h: 140 });
    await history.record('Move', () => repo.widgets.place(w.id, { x: 400, y: 300 }));
    await history.undo();
    expect(await repo.widgets.get(w.id)).toMatchObject({ x: 40, y: 40 });
  });

  it('undoes a delete', async () => {
    const { stack, screen } = await board();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 });
    await history.record('Delete timer', () => repo.widgets.trash(w.id));
    expect(await repo.widgets.list(stack.id)).toEqual([]);
    await history.undo();
    expect((await repo.widgets.list(stack.id)).map((x) => x.id)).toEqual([w.id]);
  });

  it('undoes everything one action did, together', async () => {
    const { stack, screen } = await board();
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'clock', w: 180, h: 120 });
    const copy = await history.record('Duplicate stack', () => repo.stacks.duplicate(stack.id));
    expect(await repo.widgets.list(copy.id)).toHaveLength(1);
    await history.undo();
    expect(await repo.stacks.get(copy.id)).toBeUndefined();
    expect(await repo.store.list('widgets', { where: { stackId: copy.id }, includeTrashed: true })).toEqual([]);
    expect(await repo.stacks.get(stack.id)).toBeDefined();
  });

  it('keeps versions moving forward so other devices see an undo as a new change', async () => {
    const { stack, screen } = await board();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', x: 40, y: 40, w: 200, h: 140 });
    const moved = await history.record('Move', () => repo.widgets.place(w.id, { x: 400 }));
    await history.undo();
    expect((await repo.widgets.get(w.id))!.version).toBeGreaterThan(moved.version);
  });

  it('a new action clears redo, and only the last few actions are kept', async () => {
    const { stack, screen } = await board();
    const w = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', x: 0, y: 0, w: 200, h: 140 });
    for (let i = 1; i <= 5; i++) await history.record('Move ' + i, () => repo.widgets.place(w.id, { x: i * 10 }));
    await history.undo();
    expect(history.canRedo).toBe(true);
    await history.record('Move again', () => repo.widgets.place(w.id, { x: 999 }));
    expect(history.canRedo).toBe(false);
    let undos = 0;
    while (history.canUndo) { await history.undo(); undos++; }
    expect(undos).toBe(3);
  });

  it('tells listeners when undo/redo availability changes', async () => {
    const { stack, screen } = await board();
    const states: string[] = [];
    history.onChange(() => states.push(`${history.canUndo}/${history.canRedo}`));
    await history.record('Add', () => repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140 }));
    await history.undo();
    expect(states).toEqual(['true/false', 'false/true']);
  });

  it('records nothing for an action that fails', async () => {
    await expect(history.record('Bad', async () => { throw new Error('nope'); })).rejects.toThrow('nope');
    expect(history.canUndo).toBe(false);
  });
});
