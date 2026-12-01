// Lessons: what a lesson is for, how it goes, what it needs (files from the Library) and which stacks
// it uses. A lesson can be kept as a template and copied for another day.
import { NotFoundError } from '../errors.ts';
import type { LessonDoc } from '../schemas.ts';
import type { Ctx } from './context.ts';

type Editable = Pick<LessonDoc, 'title' | 'classId' | 'subject' | 'date' | 'objectives' | 'steps' | 'notes' | 'materials' | 'stackIds' | 'isTemplate'>;

export function lessonsRepo(ctx: Ctx) {
  const { store } = ctx;

  async function list(opts: { classId?: string | null } = {}): Promise<LessonDoc[]> {
    const all = await store.list('lessons');
    return all.filter((l) => opts.classId === undefined || l.classId === opts.classId)
      .sort((a, b) => Number(a.isTemplate) - Number(b.isTemplate) || (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title));
  }
  const get = (id: string) => store.get('lessons', id);
  function create(input: Partial<Editable> & { title: string }): Promise<LessonDoc> {
    return store.insert('lessons', { ...ctx.meta(), classId: null, subject: '', date: null, objectives: '', steps: '', notes: '', materials: [], stackIds: [], isTemplate: false, ...input });
  }
  const update = (id: string, patch: Partial<Editable>) => store.patch('lessons', id, patch, { now: ctx.now() });
  const remove = (id: string) => store.remove('lessons', id);

  /** A copy for another day (or as a template), with a fresh id. */
  async function duplicate(id: string, patch: Partial<Editable> = {}): Promise<LessonDoc> {
    const l = await get(id);
    if (!l) throw new NotFoundError(`lesson ${id} not found`);
    const { title, classId, subject, date, objectives, steps, notes, materials, stackIds, isTemplate } = l;
    return create({ title, classId, subject, date, objectives, steps, notes, materials: [...materials], stackIds: [...stackIds], isTemplate, ...patch });
  }

  return { list, get, create, update, remove, duplicate };
}
