// W6-01: routines run by the clock. Everything here is a pure function of the routines, the class's
// periods and the time, so these tests fix the clock (local time, Wednesday 28 October 2026).
import { describe, it, expect } from 'vitest';
import { parseClock, periodTimes, routineStart, stepsOn, dueEvents, showingNow, nextSteps, type PlannedStep } from '../src/routines.ts';
import { RoutineSchema, type RoutineDoc, type Period } from '../src/schemas.ts';

const at = (h: number, m: number, s = 0) => new Date(2026, 9, 28, h, m, s).getTime(); // a Wednesday
const PERIODS: Period[] = [
  { label: 'Morning meeting', start: '8:45', end: '9:00' },
  { label: 'Math', start: '9:00', end: '10:15' },
  { label: 'Recess', start: '10:15', end: '10:30' },
  { label: 'Lunch', start: '12:00', end: '12:45' },
  { label: 'Science', start: '12:45', end: '2:00' },
  { label: 'Art', start: '2:00', end: '3:00' },
];
let n = 0;
type Input = { start: Partial<RoutineDoc['start']>; steps: Partial<RoutineDoc['steps'][number]>[]; title?: string; days?: number[] };
function routine(over: Input): RoutineDoc {
  const t = '2026-10-01T00:00:00.000Z';
  return RoutineSchema.parse({ id: 'r' + ++n, createdAt: t, updatedAt: t, version: 0, trashedAt: null, classId: 'c1', title: 'A routine', ...over });
}
const classes = { c1: { id: 'c1', periods: PERIODS } };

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

describe('when a routine starts', () => {
  it('at a clock time', () => {
    expect(routineStart(routine({ start: { kind: 'time', time: '08:40' }, steps: [] }), PERIODS)).toBe(520);
  });
  it("at a period's start or before its end, with minutes either way", () => {
    expect(routineStart(routine({ start: { kind: 'period-start', period: 1, periodLabel: 'Math' }, steps: [] }), PERIODS)).toBe(540);
    expect(routineStart(routine({ start: { kind: 'period-end', period: 2, periodLabel: 'Recess', offset: -2 }, steps: [] }), PERIODS)).toBe(628);
    expect(routineStart(routine({ start: { kind: 'period-start', period: 5, offset: 5 }, steps: [] }), PERIODS)).toBe(845);
  });
  it('finds its period by name when the periods have moved, and not at all once it is gone', () => {
    const moved = [{ label: 'Bell work', start: '8:30', end: '8:45' }, ...PERIODS];
    expect(routineStart(routine({ start: { kind: 'period-start', period: 1, periodLabel: 'Math' }, steps: [] }), moved)).toBe(540);
    const renamed = PERIODS.map((p, i) => (i === 1 ? { ...p, label: 'Numeracy' } : p));
    expect(routineStart(routine({ start: { kind: 'period-start', period: 1, periodLabel: 'Math' }, steps: [] }), renamed)).toBe(540);
    expect(routineStart(routine({ start: { kind: 'period-start', period: 9, periodLabel: 'Drama' }, steps: [] }), PERIODS)).toBeNull();
    expect(routineStart(routine({ start: { kind: 'time', time: '' }, steps: [] }), PERIODS)).toBeNull();
  });
});

describe("today's steps", () => {
  const morning = routine({
    title: 'Morning arrival',
    start: { kind: 'time', time: '08:40' },
    steps: [
      { at: 0, action: 'music', music: 'builtin:calm', minutes: 10 },
      { at: 0, action: 'message', text: 'Good morning!', minutes: 10 },
      { at: 5, action: 'open', stackId: 's1' },
      { at: 10, action: 'timer', text: 'Do now', minutes: 5, sound: 'bell' },
    ],
  });
  it('lists the steps in time order with their times', () => {
    const steps = stepsOn([morning], classes, at(7, 0));
    expect(steps.map((s) => [s.step.action, new Date(s.at).getHours(), new Date(s.at).getMinutes()])).toEqual([
      ['music', 8, 40], ['message', 8, 40], ['open', 8, 45], ['timer', 8, 50],
    ]);
    expect(steps[0]!.end).toBe(at(8, 50));
    expect(steps[2]!.end).toBeNull();
    expect(new Set(steps.map((s) => s.key)).size).toBe(4);
  });
  it('keeps to its weekdays, its on switch and a pause', () => {
    expect(stepsOn([morning], classes, new Date(2026, 9, 31, 8, 0).getTime())).toEqual([]); // Saturday
    expect(stepsOn([{ ...morning, days: [5] }], classes, new Date(2026, 9, 31, 8, 0).getTime())).toHaveLength(4);
    expect(stepsOn([{ ...morning, on: false }], classes, at(8, 0))).toEqual([]);
    expect(stepsOn([morning], classes, at(8, 0), { pausedUntil: '2026-10-28' })).toEqual([]);
    expect(stepsOn([morning], classes, at(8, 0), { pausedUntil: '2026-10-27' })).toHaveLength(4);
    expect(stepsOn([{ ...morning, trashedAt: '2026-10-02T00:00:00.000Z' }], classes, at(8, 0))).toEqual([]);
  });
  it('skips a routine whose class or period is gone', () => {
    expect(stepsOn([{ ...morning, classId: 'gone', start: { kind: 'period-start', period: 0, periodLabel: 'Morning meeting', time: '', offset: 0 } }], classes, at(8, 0))).toEqual([]);
  });
  it('gives a step a new key when its time changes, so it runs at the new time', () => {
    const a = stepsOn([morning], classes, at(7, 0))[2]!.key;
    const b = stepsOn([{ ...morning, start: { ...morning.start, time: '08:41' } }], classes, at(7, 0))[2]!.key;
    expect(a).not.toBe(b);
  });
});

describe('what happens now', () => {
  const tidy = routine({
    title: 'Tidy-up',
    start: { kind: 'period-end', period: 2, periodLabel: 'Recess', offset: -2 }, // 10:28
    steps: [
      { at: 0, action: 'timer', text: 'Tidy up', minutes: 2, sound: 'bell' },
      { at: 0, action: 'music', music: 'builtin:upbeat', minutes: 2 },
      { at: 0, action: 'sound', sound: 'chime' },
      { at: 2, action: 'stop-music' },
      { at: 2, action: 'open', stackId: 'recess' },
    ],
  });
  const steps = stepsOn([tidy], classes, at(10, 0));
  const actions = (list: { step: { action: string } }[]) => list.map((e) => e.step.action);

  it('runs each event once, just after its time', () => {
    expect(dueEvents(steps, at(10, 27, 59), new Set())).toEqual([]);
    const due = dueEvents(steps, at(10, 28, 5), new Set());
    expect(actions(due)).toEqual(['sound']);
    expect(dueEvents(steps, at(10, 28, 5), new Set(due.map((e) => e.key)))).toEqual([]);
  });
  it("doesn't ring a sound long after its time, but still opens a stack a few minutes late", () => {
    expect(actions(dueEvents(steps, at(10, 29), new Set()))).toEqual([]);
    expect(actions(dueEvents(steps, at(10, 36), new Set()))).toEqual(['stop-music', 'open']);
    expect(actions(dueEvents(steps, at(10, 41), new Set()))).toEqual([]);
  });
  it("rings a timer's sound when it ends", () => {
    const due = dueEvents(steps, at(10, 30, 2), new Set());
    expect(due.map((e) => [e.step.action, e.kind])).toContainEqual(['timer', 'timer-end']);
    expect(due.find((e) => e.kind === 'timer-end')!.step.sound).toBe('bell');
  });
  it('opens only the latest stack when several are due', () => {
    const two = routine({ start: { kind: 'time', time: '09:00' }, steps: [{ at: 0, action: 'open', stackId: 'a' }, { at: 1, action: 'open', stackId: 'b' }] });
    const due = dueEvents(stepsOn([two], classes, at(8, 0)), at(9, 2), new Set());
    expect(due.map((e) => e.step.stackId)).toEqual(['b']);
  });
  it('shows timers and messages from the clock alone, the same after a reload', () => {
    const one = showingNow(steps, at(10, 29), new Set());
    expect(one.timers).toHaveLength(1);
    expect(one.timers[0]!.endsAt).toBe(at(10, 30));
    expect(showingNow(steps, at(10, 29, 30), new Set()).timers[0]!.endsAt).toBe(at(10, 30)); // a reload later on
    expect(showingNow(steps, at(10, 30, 5), new Set()).timers).toHaveLength(1); // time's up shows for a moment
    expect(showingNow(steps, at(10, 31), new Set()).timers).toEqual([]);
    expect(showingNow(steps, at(10, 29), new Set([one.timers[0]!.key])).timers).toEqual([]); // dismissed
  });
  it('plays music for its minutes, until a stop step, the latest music winning', () => {
    expect(showingNow(steps, at(10, 29), new Set()).music!.step.music).toBe('builtin:upbeat');
    expect(showingNow(steps, at(10, 30, 1), new Set()).music).toBeNull();
    const long = routine({ start: { kind: 'time', time: '10:00' }, steps: [{ at: 0, action: 'music', music: 'builtin:calm', minutes: 60 }] });
    const both = stepsOn([long, tidy], classes, at(9, 0));
    expect(showingNow(both, at(10, 10), new Set()).music!.step.music).toBe('builtin:calm');
    expect(showingNow(both, at(10, 29), new Set()).music!.step.music).toBe('builtin:upbeat');
    expect(showingNow(both, at(10, 31), new Set()).music).toBeNull(); // tidy-up's stop step ends the calm music too
    expect(showingNow(both, at(10, 10), new Set()).musicUntil).toBe(at(10, 30));
    expect(showingNow(both, at(10, 29), new Set()).musicUntil).toBe(at(10, 30));
  });
  it('shows a message for its minutes', () => {
    const msg = routine({ start: { kind: 'time', time: '08:40' }, steps: [{ at: 0, action: 'message', text: 'Good morning!', minutes: 10 }] });
    const s = stepsOn([msg], classes, at(8, 0));
    expect(showingNow(s, at(8, 45), new Set()).messages.map((m) => m.text)).toEqual(['Good morning!']);
    expect(showingNow(s, at(8, 50), new Set()).messages).toEqual([]);
  });
  it("tells what's next", () => {
    const next: PlannedStep[] = nextSteps(steps, at(10, 0), 2);
    expect(next.map((s) => s.step.action)).toEqual(['timer', 'music']);
    expect(nextSteps(steps, at(11, 0), 3)).toEqual([]);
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
