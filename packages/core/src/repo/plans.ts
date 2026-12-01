// The planner: one record per class per week (keyed by the week's Monday), holding a cell for each
// day and period ("0:2" = Monday, third period) with notes and links to a stack or lesson.
import type { PlanCell, PlanDoc } from '../schemas.ts';
import type { Ctx } from './context.ts';
import { keyId, upsert } from './upsert.ts';

/** The Monday of the week a date (YYYY-MM-DD) falls in. */
export function mondayOf(date: string): string {
  const d = new Date(date + 'T12:00:00Z');
  const back = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

export function plansRepo(ctx: Ctx) {
  const { store } = ctx;
  const idFor = (classId: string, week: string) => keyId('plan', classId, week);
  const forWeek = (classId: string, week: string) => store.get('plans', idFor(classId, mondayOf(week)));

  /** Set (or clear, with null) one cell of a week. */
  function setCell(classId: string, week: string, key: string, cell: Partial<PlanCell> | null): Promise<PlanDoc> {
    const monday = mondayOf(week);
    return upsert(ctx, 'plans', idFor(classId, monday),
      () => ({ ...ctx.meta(), id: idFor(classId, monday), classId, week: monday, cells: {} }),
      (doc) => {
        const cells = { ...doc.cells };
        const merged = cell ? { text: '', stackId: null, lessonId: null, ...cells[key], ...cell } : null;
        if (!merged || (!merged.text.trim() && !merged.stackId && !merged.lessonId)) delete cells[key];
        else cells[key] = merged;
        return { cells };
      });
  }

  /** Copy a week's cells into another week (to repeat a timetable). */
  async function copyWeek(classId: string, from: string, to: string): Promise<PlanDoc | undefined> {
    const src = await forWeek(classId, from);
    if (!src) return undefined;
    const monday = mondayOf(to);
    return upsert(ctx, 'plans', idFor(classId, monday),
      () => ({ ...ctx.meta(), id: idFor(classId, monday), classId, week: monday, cells: {} }),
      () => ({ cells: { ...src.cells } }));
  }

  return { forWeek, setCell, copyWeek };
}
