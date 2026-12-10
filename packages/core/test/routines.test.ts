// Reading the times teachers type, and the routines repo, which keeps the routines saved in older stacks.
import { describe, it, expect } from 'vitest';
import { parseClock, periodTimes } from '../src/routines.ts';
import type { Period } from '../src/schemas.ts';

const PERIODS: Period[] = [
  { label: 'Morning meeting', start: '8:45', end: '9:00' },
  { label: 'Math', start: '9:00', end: '10:15' },
  { label: 'Recess', start: '10:15', end: '10:30' },
  { label: 'Lunch', start: '12:00', end: '12:45' },
  { label: 'Science', start: '12:45', end: '2:00' },
  { label: 'Art', start: '2:00', end: '3:00' },
];

describe('reading times', () => {
  it('reads 24-hour clock times from a time input, and 12-hour ones', () => {
    expect(parseClock('08:45')).toBe(525);
    expect(parseClock('8:45')).toBe(525);
    expect(parseClock('13:05')).toBe(785);
    expect(parseClock('')).toBeNull();
    expect(parseClock('25:00')).toBeNull();
    expect(parseClock('9h05')).toBeNull();
  });
  it("reads a period's afternoon times in the day's order", () => {
    const t = periodTimes(PERIODS);
    expect(t[3]).toEqual({ start: 720, end: 765 }); // 12:00–12:45
    expect(t[4]).toEqual({ start: 765, end: 840 }); // 12:45–2:00 → 14:00
    expect(t[5]).toEqual({ start: 840, end: 900 }); // 2:00–3:00 → 14:00–15:00
    expect(periodTimes([{ label: 'Math', start: '', end: '' }])[0]).toEqual({ start: null, end: null });
  });
});

describe('the routines repo', async () => {
  const { createMemoryStore, createRepo } = await import('../src/index.ts');
  it('makes, lists, edits, switches, copies and removes routines, per class in order', async () => {
    const repo = createRepo(createMemoryStore());
    const cls = await repo.classes.create({ title: 'Div 3' });
    const other = await repo.classes.create({ title: 'Div 4' });
    const a = await repo.routines.create(cls.id, { title: 'Morning arrival', start: { kind: 'time', time: '08:40' }, steps: [{ action: 'music', music: 'builtin:calm', minutes: 10 }] });
    const b = await repo.routines.create(cls.id, { title: 'Home time' });
    await repo.routines.create(other.id, { title: 'Elsewhere' });
    expect(a).toMatchObject({ on: true, days: [0, 1, 2, 3, 4], start: { kind: 'time', time: '08:40', offset: 0 } });
    expect(a.steps[0]).toMatchObject({ at: 0, action: 'music', minutes: 10, text: '', sound: 'chime' });
    expect(b.start).toMatchObject({ kind: 'time', time: '' });
    expect((await repo.routines.list(cls.id)).map((r) => r.title)).toEqual(['Morning arrival', 'Home time']);
    expect(await repo.routines.list()).toHaveLength(3);
    await repo.routines.setOn(a.id, false);
    await repo.routines.update(b.id, { start: { kind: 'period-end', period: 5, periodLabel: 'Art', offset: -5 } as never, days: [4] });
    expect((await repo.routines.get(b.id))!).toMatchObject({ days: [4], start: { kind: 'period-end', offset: -5 } });
    const copy = await repo.routines.duplicate(a.id, 'Morning arrival (copy)');
    expect(copy).toMatchObject({ title: 'Morning arrival (copy)', on: false, steps: a.steps, classId: cls.id });
    expect(copy.id).not.toBe(a.id);
    await repo.routines.remove(a.id);
    expect((await repo.routines.list(cls.id)).map((r) => r.title)).toEqual(['Home time', 'Morning arrival (copy)']);
  });
  it('refuses a step that isn\'t one of the actions', async () => {
    const repo = createRepo(createMemoryStore());
    const cls = await repo.classes.create({ title: 'Div 3' });
    await expect(repo.routines.create(cls.id, { title: 'Bad', steps: [{ action: 'launch-rocket' as never }] })).rejects.toThrow(/invalid routines/);
  });
});
