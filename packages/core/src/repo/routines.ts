// Routines: per class, in the teacher's order. The clock side (what runs when) is in ../routines.ts.
import { NotFoundError } from '../errors.ts';
import type { RoutineDoc, RoutineStart, RoutineStep } from '../schemas.ts';
import { byOrder, nextOrder, type Ctx } from './context.ts';

type Editable = Pick<RoutineDoc, 'title' | 'on' | 'days'> & { start: Partial<RoutineStart>; steps: Partial<RoutineStep>[] };

export function routinesRepo(ctx: Ctx) {
  const { store } = ctx;

  /** One class's routines, or every class's. */
  async function list(classId?: string): Promise<RoutineDoc[]> {
    return (await store.list('routines', classId ? { where: { classId } } : undefined)).sort(byOrder);
  }
  const get = (id: string) => store.get('routines', id);
  async function mustGet(id: string) {
    const r = await get(id);
    if (!r) throw new NotFoundError(`routine ${id} not found`);
    return r;
  }

  async function create(classId: string, input: Partial<Editable> & { title: string }): Promise<RoutineDoc> {
    const siblings = await store.list('routines', { where: { classId }, includeTrashed: true });
    return store.insert('routines', {
      ...ctx.meta(), classId, order: nextOrder(siblings), on: true, days: [0, 1, 2, 3, 4], steps: [], ...input,
      start: { kind: 'time', time: '', ...(input.start || {}) },
    } as never);
  }
  const update = (id: string, patch: Partial<Editable>) => store.patch('routines', id, patch as never, { now: ctx.now() });
  const setOn = (id: string, on: boolean) => update(id, { on });

  async function duplicate(id: string, title: string): Promise<RoutineDoc> {
    const r = await mustGet(id);
    return create(r.classId, { title, on: r.on, days: r.days, start: r.start, steps: r.steps });
  }
  const remove = (id: string) => store.remove('routines', id);

  return { list, get, create, update, setOn, duplicate, remove };
}
