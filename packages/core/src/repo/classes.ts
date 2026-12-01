import type { ClassDoc } from '../schemas.ts';
import { NotFoundError } from '../errors.ts';
import { byOrder, nextOrder, type Ctx } from './context.ts';

export const CLASS_COLOURS = ['#2B5CE6', '#E4552E', '#12A05A', '#8A3FE0', '#E0A106', '#E13A8A', '#0E9E9A', '#5B4BE0', '#E23B2E', '#1B7FE0'];

export function classesRepo(ctx: Ctx) {
  const { store } = ctx;

  async function list(): Promise<ClassDoc[]> {
    return (await store.list('classes')).sort(byOrder);
  }

  async function get(id: string) {
    return store.get('classes', id);
  }

  async function create(input: { title?: string; colour?: string } = {}): Promise<ClassDoc> {
    const existing = await store.list('classes', { includeTrashed: true });
    return store.insert('classes', {
      ...ctx.meta(),
      title: input.title?.trim() || 'New class',
      colour: input.colour ?? CLASS_COLOURS[existing.length % CLASS_COLOURS.length]!,
      order: nextOrder(existing),
      notes: '',
      behaviours: [],
      periods: [],
      unitNotes: {},
      syncStudents: false, // student information stays on this computer until the teacher says otherwise
    });
  }

  async function update(id: string, patch: Partial<Pick<ClassDoc, 'title' | 'colour' | 'notes' | 'unitNotes' | 'behaviours' | 'periods' | 'syncStudents'>>) {
    return store.patch('classes', id, patch, { now: ctx.now() });
  }

  async function reorder(ids: string[]) {
    await store.transaction(async (tx) => {
      for (const [i, id] of ids.entries()) await tx.patch('classes', id, { order: i }, { now: ctx.now() });
    });
  }

  /** Trash a class and the stacks in it; restoring the class brings those stacks back too. */
  async function trash(id: string) {
    const t = ctx.now();
    await store.transaction(async (tx) => {
      await tx.patch('classes', id, { trashedAt: t }, { now: t });
      for (const s of await tx.list('stacks', { where: { classId: id } })) {
        await tx.patch('stacks', s.id, { trashedAt: t }, { now: t });
      }
    });
  }

  async function restore(id: string) {
    const cls = await store.get('classes', id);
    if (!cls) throw new NotFoundError(`class ${id} not found`);
    const when = cls.trashedAt;
    await store.transaction(async (tx) => {
      await tx.patch('classes', id, { trashedAt: null }, { now: ctx.now() });
      if (!when) return;
      for (const s of await tx.list('stacks', { where: { classId: id }, includeTrashed: true })) {
        if (s.trashedAt === when) await tx.patch('stacks', s.id, { trashedAt: null }, { now: ctx.now() });
      }
    });
  }

  return { list, get, create, update, reorder, trash, restore };
}
