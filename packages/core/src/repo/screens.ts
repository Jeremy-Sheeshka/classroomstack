import type { ScreenDoc, Background } from '../schemas.ts';
import { NotFoundError, ValidationError } from '../errors.ts';
import { byOrder, nextOrder, type Ctx } from './context.ts';

export function screensRepo(ctx: Ctx) {
  const { store } = ctx;

  async function list(stackId: string): Promise<ScreenDoc[]> {
    return (await store.list('screens', { where: { stackId } })).sort(byOrder);
  }

  async function create(stackId: string, input: { title?: string | ((n: number) => string); background?: Background | null } = {}): Promise<ScreenDoc> {
    return store.transaction(async (tx) => {
      const existing = await tx.list('screens', { where: { stackId } });
      const n = existing.length + 1;
      const title = typeof input.title === 'function' ? input.title(n) : input.title;
      return tx.insert('screens', {
        ...ctx.meta(), stackId, title: title?.trim() || `Screen ${n}`,
        order: nextOrder(existing), background: input.background ?? null, notes: '',
      });
    });
  }

  async function update(id: string, patch: Partial<Pick<ScreenDoc, 'title' | 'background' | 'notes'>>) {
    return store.patch('screens', id, patch, { now: ctx.now() });
  }

  async function reorder(stackId: string, ids: string[]) {
    await store.transaction(async (tx) => {
      for (const [i, id] of ids.entries()) {
        const s = await tx.get('screens', id);
        if (!s || s.stackId !== stackId) throw new ValidationError(`screen ${id} is not in stack ${stackId}`);
        await tx.patch('screens', id, { order: i }, { now: ctx.now() });
      }
    });
  }

  /** Move one screen one place in the order that exists when this edit is applied. */
  async function move(stackId: string, id: string, offset: -1 | 1) {
    await store.transaction(async (tx) => {
      const ordered = (await tx.list('screens', { where: { stackId } })).sort(byOrder);
      const index = ordered.findIndex((s) => s.id === id);
      const next = index + offset;
      if (index < 0 || !ordered[next]) return;
      [ordered[index], ordered[next]] = [ordered[next]!, ordered[index]!];
      for (const [order, screen] of ordered.entries()) {
        if (screen.order !== order) await tx.patch('screens', screen.id, { order }, { now: ctx.now() });
      }
    });
  }

  /** Copy a screen and its own widgets; the copy goes right after the original. */
  async function duplicate(id: string): Promise<ScreenDoc> {
    const src = await store.get('screens', id);
    if (!src) throw new NotFoundError(`screen ${id} not found`);
    return store.transaction(async (tx) => {
      for (const s of await tx.list('screens', { where: { stackId: src.stackId } })) {
        if (s.order > src.order) await tx.patch('screens', s.id, { order: s.order + 1 }, { now: ctx.now() });
      }
      const copy = await tx.insert('screens', {
        ...ctx.meta(),
        stackId: src.stackId,
        title: `${src.title} (copy)`.slice(0, 120),
        order: src.order + 1,
        background: src.background,
        notes: src.notes,
      });
      for (const w of await tx.list('widgets', { where: { stackId: src.stackId, screenId: src.id } })) {
        await tx.insert('widgets', { ...w, ...ctx.meta(), screenId: copy.id });
      }
      return copy;
    });
  }

  async function trash(id: string) {
    const s = await store.get('screens', id);
    if (!s) throw new NotFoundError(`screen ${id} not found`);
    const siblings = await store.list('screens', { where: { stackId: s.stackId } });
    if (siblings.length <= 1) throw new ValidationError('a stack needs at least one screen');
    return store.patch('screens', id, { trashedAt: ctx.now() }, { now: ctx.now() });
  }

  async function restore(id: string) {
    return store.patch('screens', id, { trashedAt: null }, { now: ctx.now() });
  }

  return { list, create, update, reorder, move, duplicate, trash, restore };
}
