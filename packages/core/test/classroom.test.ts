// Classroom records: attendance by day, the student log and points, the prize store, the week
// planner and lessons.
import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, mondayOf, ValidationError } from '../src/index.ts';

async function setup() {
  const repo = createRepo(createMemoryStore());
  const cls = await repo.classes.create({ title: 'Div 3' });
  const list = await repo.classLists.create({ title: 'Div 3', classId: cls.id, names: ['Ava', 'Ben', 'Chloé'] });
  const [ava, ben, chloe] = list.students.map((s) => s.id);
  return { repo, classId: cls.id, ava: ava!, ben: ben!, chloe: chloe! };
}

describe('attendance', () => {
  it('keeps one record per class per day; marks merge, and null clears one', async () => {
    const { repo, classId, ava, ben } = await setup();
    await repo.attendance.mark(classId, '2026-10-15', { [ava]: 'present', [ben]: 'late' }, { [ben]: 'Dentist' });
    await repo.attendance.mark(classId, '2026-10-15', { [ben]: 'present' });
    await repo.attendance.mark(classId, '2026-10-15', { [ava]: null });
    const day = (await repo.attendance.forDay(classId, '2026-10-15'))!;
    expect(day.marks).toEqual({ [ben]: 'present' });
    expect(day.notes).toEqual({ [ben]: 'Dentist' });
    expect(await repo.store.list('attendance')).toHaveLength(1);
  });
  it('two marks at the same moment still make one record', async () => {
    const { repo, classId, ava, ben } = await setup();
    await Promise.all([repo.attendance.mark(classId, '2026-10-16', { [ava]: 'absent' }), repo.attendance.mark(classId, '2026-10-16', { [ben]: 'present' })]);
    const days = await repo.store.list('attendance');
    expect(days).toHaveLength(1);
    expect(Object.keys(days[0]!.marks).length).toBeGreaterThanOrEqual(1);
  });
  it('lists the days between two dates, oldest first', async () => {
    const { repo, classId, ava } = await setup();
    for (const d of ['2026-10-20', '2026-10-14', '2026-09-30']) await repo.attendance.mark(classId, d, { [ava]: 'present' });
    expect((await repo.attendance.between(classId, '2026-10-01', '2026-10-31')).map((x) => x.date)).toEqual(['2026-10-14', '2026-10-20']);
  });
});

describe('student log, points and the prize store', () => {
  it('logs for several students at once and adds up their points', async () => {
    const { repo, classId, ava, ben } = await setup();
    await repo.log.add([ava, ben], { classId, date: '2026-10-15', kind: 'positive', label: 'Helpful', points: 2 });
    await repo.log.add([ava], { classId, date: '2026-10-16', kind: 'concern', label: 'Off task' });
    expect(await repo.log.balances(classId)).toEqual({ [ava]: 2, [ben]: 2 });
    expect((await repo.log.list(classId, { studentId: ava })).map((e) => e.label)).toEqual(['Off task', 'Helpful']);
    await expect(repo.log.add([], { classId, date: '2026-10-16', kind: 'positive' })).rejects.toBeInstanceOf(ValidationError);
  });
  it('spending points needs enough of them, and shows in the log', async () => {
    const { repo, classId, ava } = await setup();
    const prize = await repo.rewards.add(classId, { name: 'Choose the class game', cost: 5, emoji: '🎲' });
    await expect(repo.rewards.redeem(classId, ava, prize.id, '2026-10-15')).rejects.toBeInstanceOf(ValidationError);
    await repo.log.add([ava], { classId, date: '2026-10-15', kind: 'positive', label: 'Kind', points: 6 });
    const spent = await repo.rewards.redeem(classId, ava, prize.id, '2026-10-15');
    expect(spent).toMatchObject({ kind: 'reward', label: 'Choose the class game', points: -5 });
    expect((await repo.log.balances(classId))[ava]).toBe(1);
  });
  it('rewards list cheapest first', async () => {
    const { repo, classId } = await setup();
    await repo.rewards.add(classId, { name: 'Lunch with the teacher', cost: 30 });
    await repo.rewards.add(classId, { name: 'Sticker', cost: 3 });
    expect((await repo.rewards.list(classId)).map((r) => r.name)).toEqual(['Sticker', 'Lunch with the teacher']);
  });
});

describe('planner and lessons', () => {
  it('finds the Monday of any day', () => {
    expect(['2026-10-12', '2026-10-15', '2026-10-18'].map(mondayOf)).toEqual(['2026-10-12', '2026-10-12', '2026-10-12']);
    expect(mondayOf('2026-10-19')).toBe('2026-10-19');
  });
  it('sets and clears cells of a week, and copies a week', async () => {
    const { repo, classId } = await setup();
    await repo.plans.setCell(classId, '2026-10-15', '0:1', { text: 'Math: fractions' });
    await repo.plans.setCell(classId, '2026-10-13', '2:3', { text: 'Gym' });
    await repo.plans.setCell(classId, '2026-10-12', '2:3', null);
    const week = (await repo.plans.forWeek(classId, '2026-10-14'))!;
    expect(week.week).toBe('2026-10-12');
    expect(Object.keys(week.cells)).toEqual(['0:1']);
    await repo.plans.copyWeek(classId, '2026-10-12', '2026-10-21');
    expect((await repo.plans.forWeek(classId, '2026-10-19'))!.cells['0:1']!.text).toBe('Math: fractions');
  });
  it('lessons: create, copy for another day, and keep templates last', async () => {
    const { repo, classId } = await setup();
    const a = await repo.lessons.create({ title: 'Equivalent fractions', classId, date: '2026-10-15', objectives: 'Find equal fractions', isTemplate: true });
    const copy = await repo.lessons.duplicate(a.id, { date: '2026-10-22', isTemplate: false });
    expect(copy).toMatchObject({ title: 'Equivalent fractions', date: '2026-10-22', isTemplate: false });
    expect(copy.id).not.toBe(a.id);
    expect((await repo.lessons.list({ classId })).map((l) => l.isTemplate)).toEqual([false, true]);
  });
});

describe('student profiles', () => {
  it('a student has tags and notes, empty by default', async () => {
    const { repo, classId } = await setup();
    const list = (await repo.classLists.forClass(classId))!;
    expect(list.students[0]).toMatchObject({ tags: [], notes: '' });
    const students = list.students.map((s, i) => (i ? s : { ...s, tags: ['Reading group B'], notes: 'Loves maps' }));
    await repo.classLists.update(list.id, { students });
    expect((await repo.classLists.forClass(classId))!.students[0]).toMatchObject({ tags: ['Reading group B'], notes: 'Loves maps' });
  });
});
