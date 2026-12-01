// Attendance: present, late, absent or excused for each student, one record per class per day.
import type { AttendanceDoc } from '../schemas.ts';
import type { Ctx } from './context.ts';
import { keyId, upsert } from './upsert.ts';

export type Mark = AttendanceDoc['marks'][string];

export function attendanceRepo(ctx: Ctx) {
  const { store } = ctx;
  const idFor = (classId: string, date: string) => keyId('att', classId, date);

  const forDay = (classId: string, date: string) => store.get('attendance', idFor(classId, date));

  /** Set marks (null clears one) and notes for a day. */
  function mark(classId: string, date: string, marks: Record<string, Mark | null>, notes: Record<string, string> = {}) {
    return upsert(ctx, 'attendance', idFor(classId, date),
      () => ({ ...ctx.meta(), id: idFor(classId, date), classId, date, marks: {}, notes: {} }),
      (doc) => {
        const nextMarks = { ...doc.marks }, nextNotes = { ...doc.notes };
        for (const [sid, m] of Object.entries(marks)) { if (m) nextMarks[sid] = m; else delete nextMarks[sid]; }
        for (const [sid, n] of Object.entries(notes)) { if (n.trim()) nextNotes[sid] = n.trim(); else delete nextNotes[sid]; }
        return { marks: nextMarks, notes: nextNotes };
      });
  }

  /** Every recorded day from `from` to `to` (inclusive), oldest first. */
  async function between(classId: string, from: string, to: string): Promise<AttendanceDoc[]> {
    return (await store.list('attendance', { where: { classId } })).filter((d) => d.date >= from && d.date <= to).sort((a, b) => a.date.localeCompare(b.date));
  }

  return { forDay, mark, between };
}
