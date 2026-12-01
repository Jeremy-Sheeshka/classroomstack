import type { EventDoc } from '../schemas.ts';
import type { Ctx } from './context.ts';

export function eventsRepo(ctx: Ctx) {
  const { store } = ctx;

  /** Events between two YYYY-MM-DD dates (inclusive), sorted by date and time. */
  async function list(range: { from?: string; to?: string; classId?: string | null } = {}): Promise<EventDoc[]> {
    const where = range.classId === undefined ? undefined : { classId: range.classId };
    return (await store.list('events', where ? { where } : undefined))
      .filter((e) => (!range.from || e.date >= range.from) && (!range.to || e.date <= range.to))
      .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''));
  }

  async function create(input: { title: string; date: string; time?: string | null; classId?: string | null; notes?: string }): Promise<EventDoc> {
    return store.insert('events', { ...ctx.meta(), title: input.title, date: input.date, time: input.time ?? null, classId: input.classId ?? null, notes: input.notes ?? '' });
  }

  async function update(id: string, patch: Partial<Pick<EventDoc, 'title' | 'date' | 'time' | 'classId' | 'notes'>>) {
    return store.patch('events', id, patch, { now: ctx.now() });
  }

  async function remove(id: string) {
    return store.patch('events', id, { trashedAt: ctx.now() }, { now: ctx.now() });
  }

  return { list, create, update, remove };
}
