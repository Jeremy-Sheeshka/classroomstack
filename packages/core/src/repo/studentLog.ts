// The student log: behaviour noticed (positive or a concern), rewards spent, and point adjustments.
// A student's points are the sum of their entries, so every point can be traced to a moment.
import { ValidationError } from '../errors.ts';
import type { LogEntryDoc } from '../schemas.ts';
import type { Ctx } from './context.ts';

type NewEntry = Pick<LogEntryDoc, 'classId' | 'date' | 'kind'> & Partial<Pick<LogEntryDoc, 'label' | 'note' | 'points'>>;

export function studentLogRepo(ctx: Ctx) {
  const { store } = ctx;

  /** One entry for each student given (a whole group noticed at once). */
  async function add(studentIds: string[], entry: NewEntry): Promise<LogEntryDoc[]> {
    if (!studentIds.length) throw new ValidationError('choose at least one student');
    return store.transaction(async (tx) => {
      const out: LogEntryDoc[] = [];
      for (const studentId of studentIds) out.push(await tx.insert('logEntries', { ...ctx.meta(), label: '', note: '', points: 0, ...entry, studentId }));
      return out;
    });
  }

  /** Newest first, optionally for one student and between two dates. */
  async function list(classId: string, opts: { studentId?: string; from?: string; to?: string } = {}): Promise<LogEntryDoc[]> {
    const where: Record<string, string> = { classId };
    if (opts.studentId) where['studentId'] = opts.studentId;
    return (await store.list('logEntries', { where }))
      .filter((e) => (!opts.from || e.date >= opts.from) && (!opts.to || e.date <= opts.to))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }

  const remove = (id: string) => store.remove('logEntries', id);
  const update = (id: string, patch: Partial<Pick<LogEntryDoc, 'label' | 'note' | 'points' | 'date'>>) => store.patch('logEntries', id, patch, { now: ctx.now() });

  /** Points per student in a class. */
  async function balances(classId: string): Promise<Record<string, number>> {
    const out: Record<string, number> = {};
    for (const e of await store.list('logEntries', { where: { classId } })) out[e.studentId] = (out[e.studentId] ?? 0) + e.points;
    return out;
  }

  return { add, list, remove, update, balances };
}
