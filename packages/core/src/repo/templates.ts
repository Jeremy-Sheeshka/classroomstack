// Templates: any stack can become a reusable template, and a template becomes a fresh stack.
import { TemplatePayloadSchema, type StackDoc, type TemplateDoc, type TemplatePayload, type WidgetDoc } from '../schemas.ts';
import { NotFoundError, ValidationError } from '../errors.ts';
import { plain } from '../json.ts';
import { byOrder, nextOrder, type Ctx } from './context.ts';

const strip = (w: WidgetDoc) => ({ type: w.type, x: w.x, y: w.y, w: w.w, h: w.h, z: w.z, rotation: w.rotation, locked: w.locked, title: w.title, data: plain(w.data) });

export function templatesRepo(ctx: Ctx) {
  const { store } = ctx;

  async function fromStack(stackId: string): Promise<TemplatePayload> {
    const stack = await store.get('stacks', stackId);
    if (!stack) throw new NotFoundError(`stack ${stackId} not found`);
    const screens = (await store.list('screens', { where: { stackId } })).sort(byOrder);
    const widgets = (await store.list('widgets', { where: { stackId } })).sort((a, b) => a.z - b.z);
    return TemplatePayloadSchema.parse({
      format: 'classroomstack-template',
      version: 1,
      stack: { title: stack.title, notes: stack.notes, background: stack.background },
      screens: screens.map((s) => ({ title: s.title, background: s.background, notes: s.notes, widgets: widgets.filter((w) => w.screenId === s.id).map(strip) })),
      stackWidgets: widgets.filter((w) => w.screenId === null).map(strip),
    });
  }

  async function apply(payload: TemplatePayload, opts: { classId?: string | null; title?: string; unit?: string | null } = {}): Promise<StackDoc> {
    const r = TemplatePayloadSchema.safeParse(plain(payload));
    if (!r.success) throw new ValidationError('not a Classroom Stack template', r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
    const t = r.data;
    const classId = opts.classId ?? null;
    return store.transaction(async (tx) => {
      const siblings = await tx.list('stacks', { where: { classId }, includeTrashed: true });
      const stack = await tx.insert('stacks', {
        ...ctx.meta(),
        classId,
        title: opts.title?.trim() || t.stack.title,
        unit: opts.unit ?? null,
        order: nextOrder(siblings),
        notes: t.stack.notes,
        pinned: false,
        lastOpenedAt: null,
        background: t.stack.background,
      });
      const screens = t.screens.length ? t.screens : [{ title: 'Screen 1', background: null, notes: '', widgets: [] }];
      for (const [i, s] of screens.entries()) {
        const screen = await tx.insert('screens', { ...ctx.meta(), stackId: stack.id, title: s.title, order: i, background: s.background, notes: s.notes });
        for (const w of s.widgets) await tx.insert('widgets', { ...ctx.meta(), ...plain(w), stackId: stack.id, screenId: screen.id });
      }
      for (const w of t.stackWidgets) await tx.insert('widgets', { ...ctx.meta(), ...plain(w), stackId: stack.id, screenId: null });
      return stack;
    });
  }

  async function save(stackId: string, meta: { name: string; description?: string; category?: string }): Promise<TemplateDoc> {
    const payload = await fromStack(stackId);
    return store.insert('templates', { ...ctx.meta(), name: meta.name, description: meta.description ?? '', category: meta.category ?? 'other', payload });
  }

  async function list(): Promise<TemplateDoc[]> {
    return (await store.list('templates')).sort((a, b) => a.name.localeCompare(b.name));
  }

  async function remove(id: string) {
    await store.remove('templates', id);
  }

  return { fromStack, apply, save, list, remove };
}
