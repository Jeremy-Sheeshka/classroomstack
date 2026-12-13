import type { StackDoc, ScreenDoc } from '../schemas.ts';
import { sessionData, type SessionOptions } from '../session.ts';
import { NotFoundError } from '../errors.ts';
import { byOrder, nextOrder, type Ctx } from './context.ts';
import { previewWidget, type Preview } from '../preview.ts';

export interface StackQuery {
  /** Only stacks in this class (null = stacks not in any class). Omit for all stacks. */
  classId?: string | null;
}

export function stacksRepo(ctx: Ctx) {
  const { store } = ctx;

  async function list(q: StackQuery = {}): Promise<StackDoc[]> {
    const where = q.classId === undefined ? undefined : { classId: q.classId };
    return (await store.list('stacks', where ? { where } : undefined)).sort(byOrder);
  }

  async function get(id: string) {
    return store.get('stacks', id);
  }

  /** A new stack always starts with one screen, so there is somewhere to put widgets. */
  async function create(input: { title?: string; firstScreenTitle?: string; classId?: string | null; unit?: string | null } = {}): Promise<{ stack: StackDoc; screen: ScreenDoc }> {
    const classId = input.classId ?? null;
    return store.transaction(async (tx) => {
      const siblings = await tx.list('stacks', { where: { classId }, includeTrashed: true });
      const stack = await tx.insert('stacks', {
        ...ctx.meta(),
        classId,
        title: input.title?.trim() || 'Untitled stack',
        unit: input.unit ?? null,
        order: nextOrder(siblings),
        notes: '',
        pinned: false,
        lastOpenedAt: null,
        background: null,
      });
      const screen = await tx.insert('screens', {
        ...ctx.meta(),
        stackId: stack.id,
        title: input.firstScreenTitle?.trim() || 'Screen 1',
        order: 0,
        background: null,
        notes: '',
      });
      return { stack, screen };
    });
  }

  async function update(id: string, patch: Partial<Pick<StackDoc, 'title' | 'classId' | 'unit' | 'notes' | 'pinned' | 'background' | 'order'>>) {
    return store.patch('stacks', id, patch, { now: ctx.now() });
  }

  async function reorder(ids: string[]) {
    await store.transaction(async (tx) => {
      for (const [i, id] of ids.entries()) await tx.patch('stacks', id, { order: i }, { now: ctx.now() });
    });
  }

  async function markOpened(id: string, screenId?: string) {
    const t = ctx.now();
    return store.patch('stacks', id, { lastOpenedAt: t, ...(screenId ? { lastScreenId: screenId } : {}) }, { now: t });
  }

  async function recent(limit = 5): Promise<StackDoc[]> {
    return (await store.list('stacks'))
      .filter((s) => s.lastOpenedAt)
      .sort((a, b) => (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? ''))
      .slice(0, limit);
  }

  /** Copy a stack with all its screens and widgets under new ids. */
  async function copyStack(id: string, session?: SessionOptions): Promise<StackDoc> {
    return store.transaction(async (tx) => {
      const src = await tx.get('stacks', id);
      if (!src || src.trashedAt) throw new NotFoundError(`stack ${id} not found`);
      const classId = session ? session.classId : src.classId;
      if (session && classId) {
        const group = await tx.get('classes', classId);
        if (!group || group.trashedAt) throw new NotFoundError('class not found');
      }
      const siblings = await tx.list('stacks', { where: { classId }, includeTrashed: true });
      const copy = await tx.insert('stacks', {
        ...src,
        ...ctx.meta(),
        classId,
        lessonId: session ? src.lessonId || src.id : null,
        title: (session?.title.trim() || `${src.title} (copy)`).slice(0, 160),
        order: nextOrder(siblings),
        pinned: false,
        lastOpenedAt: null,
        lastScreenId: null,
      });
      const screenMap = new Map<string, string>();
      for (const s of await tx.list('screens', { where: { stackId: id } })) {
        const ns = await tx.insert('screens', { ...s, ...ctx.meta(), stackId: copy.id });
        screenMap.set(s.id, ns.id);
      }
      for (const w of await tx.list('widgets', { where: { stackId: id } })) {
        if (w.screenId && !screenMap.has(w.screenId)) continue; // widget on a trashed screen
        let data = session ? sessionData(w, session, classId !== src.classId) : w.data;
        if (w.type === 'link' && typeof data.screenId === 'string') {
          data = { ...data, screenId: screenMap.get(data.screenId) ?? null };
        }
        await tx.insert('widgets', { ...w, data, ...ctx.meta(), stackId: copy.id, screenId: w.screenId ? screenMap.get(w.screenId)! : null });
      }
      return copy;
    });
  }

  const duplicate = (id: string) => copyStack(id);
  const teachAgain = (id: string, options: SessionOptions) => copyStack(id, options);

  async function trash(id: string) {
    const t = ctx.now();
    return store.patch('stacks', id, { trashedAt: t }, { now: t });
  }

  async function restore(id: string) {
    return store.patch('stacks', id, { trashedAt: null }, { now: ctx.now() });
  }

  /** Each stack's first screen (with its every-screen widgets) for the cards on the home page. */
  async function previews(): Promise<Record<string, Preview>> {
    const [stacks, screens, widgets] = await Promise.all([store.list('stacks'), store.list('screens'), store.list('widgets')]);
    const first = new Map<string, ScreenDoc>();
    for (const s of [...screens].sort(byOrder)) if (!first.has(s.stackId)) first.set(s.stackId, s);
    const out: Record<string, Preview> = {};
    for (const st of stacks) {
      const sc = first.get(st.id);
      const mine = widgets.filter((w) => w.stackId === st.id && (w.screenId === null || (sc !== undefined && w.screenId === sc.id)));
      out[st.id] = { background: sc?.background ?? st.background ?? null, widgets: mine.sort((a, b) => a.z - b.z).map(previewWidget) };
    }
    return out;
  }

  return { list, get, create, update, reorder, markOpened, recent, duplicate, teachAgain, trash, restore, previews };
}
