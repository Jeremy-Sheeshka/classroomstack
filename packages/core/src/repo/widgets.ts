import { plain } from '../json.ts';
import type { WidgetDoc } from '../schemas.ts';
import { NotFoundError } from '../errors.ts';
import { findFreeSpot, type Rect } from './placement.ts';
import { mergePatch } from './upsert.ts';
import type { Ctx } from './context.ts';

export interface AddWidgetInput {
  stackId: string;
  /** null = shows on every screen of the stack */
  screenId: string | null;
  type: string;
  w: number;
  h: number;
  x?: number;
  y?: number;
  title?: string | null;
  locked?: boolean;
  rotation?: number;
  data?: Record<string, unknown>;
}

const sameJSON = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function widgetsRepo(ctx: Ctx) {
  const { store } = ctx;

  async function mustGet(id: string): Promise<WidgetDoc> {
    const w = await store.get('widgets', id);
    if (!w) throw new NotFoundError(`widget ${id} not found`);
    return w;
  }

  async function list(stackId: string, q: { screenId?: string | null } = {}): Promise<WidgetDoc[]> {
    const where: Record<string, unknown> = { stackId };
    if (q.screenId !== undefined) where['screenId'] = q.screenId;
    return (await store.list('widgets', { where })).sort((a, b) => a.z - b.z);
  }

  /** What is visible on one screen: its own widgets plus the stack-wide ones. */
  async function forScreen(stackId: string, screenId: string): Promise<WidgetDoc[]> {
    return (await list(stackId)).filter((w) => w.screenId === screenId || w.screenId === null);
  }

  async function add(input: AddWidgetInput): Promise<WidgetDoc> {
    const visible = input.screenId ? await forScreen(input.stackId, input.screenId) : await list(input.stackId);
    const spot = input.x === undefined || input.y === undefined
      ? findFreeSpot(visible.map((w): Rect => ({ x: w.x, y: w.y, w: w.w, h: w.h })), input.w, input.h)
      : { x: input.x, y: input.y };
    return store.insert('widgets', {
      ...ctx.meta(),
      stackId: input.stackId,
      screenId: input.screenId,
      type: input.type,
      x: Math.round(spot.x),
      y: Math.round(spot.y),
      w: Math.round(input.w),
      h: Math.round(input.h),
      z: visible.reduce((m, w) => Math.max(m, w.z), 0) + 1,
      rotation: input.rotation ?? 0,
      locked: input.locked ?? false,
      title: input.title ?? null,
      data: input.data ? plain(input.data) : {},
    });
  }

  /** Move and/or resize. Only placement fields are written, so widget data can't be clobbered. */
  async function place(id: string, r: Partial<Rect>): Promise<WidgetDoc> {
    const patch: Partial<WidgetDoc> = {};
    if (r.x !== undefined) patch.x = Math.round(r.x);
    if (r.y !== undefined) patch.y = Math.round(r.y);
    if (r.w !== undefined) patch.w = Math.round(r.w);
    if (r.h !== undefined) patch.h = Math.round(r.h);
    return store.patch('widgets', id, patch, { now: ctx.now() });
  }

  /**
   * Merge keys into the widget's own data, starting from the latest stored version.
   * Placement is never touched. No write happens when nothing changed.
   */
  /** Merge into a widget's data. A compare-and-set (mergePatch): a tool saving its own state while the
   *  teacher saves its settings keeps both. */
  async function patchData(id: string, patch: Record<string, unknown>): Promise<WidgetDoc> {
    return mergePatch(ctx, 'widgets', id, (cur) => (Object.keys(patch).some((k) => !sameJSON(cur.data[k], patch[k])) ? { data: { ...cur.data, ...plain(patch) } } : null), await mustGet(id));
  }

  async function update(id: string, patch: Partial<Pick<WidgetDoc, 'title' | 'locked' | 'rotation' | 'screenId'>>) {
    return store.patch('widgets', id, patch, { now: ctx.now() });
  }

  async function get(id: string) {
    return store.get('widgets', id);
  }

  async function bringToFront(id: string) {
    const w = await mustGet(id);
    const top = (await list(w.stackId)).reduce((m, o) => Math.max(m, o.z), 0);
    return store.patch('widgets', id, { z: top + 1 }, { now: ctx.now() });
  }

  async function sendToBack(id: string) {
    const w = await mustGet(id);
    const bottom = (await list(w.stackId)).reduce((m, o) => Math.min(m, o.z), 0);
    return store.patch('widgets', id, { z: bottom - 1 }, { now: ctx.now() });
  }

  async function duplicate(id: string, offset = 24): Promise<WidgetDoc> {
    const w = await mustGet(id);
    const top = (await list(w.stackId)).reduce((m, o) => Math.max(m, o.z), 0);
    return store.insert('widgets', { ...w, ...ctx.meta(), x: w.x + offset, y: w.y + offset, z: top + 1, data: plain(w.data) });
  }

  async function trash(id: string) {
    const t = ctx.now();
    return store.patch('widgets', id, { trashedAt: t }, { now: t });
  }

  async function restore(id: string) {
    return store.patch('widgets', id, { trashedAt: null }, { now: ctx.now() });
  }

  /** Which tools have gone onto boards, and when (newest first): the dock offers the ones a teacher uses most lately. */
  async function recentTypes(): Promise<Array<{ type: string; createdAt: string }>> {
    return (await store.list('widgets'))
      .map((w) => ({ type: w.type, createdAt: w.createdAt }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  }

  return { list, forScreen, get, add, place, patchData, update, bringToFront, sendToBack, duplicate, trash, restore, recentTypes };
}
