import { describe, it, expect, beforeEach } from 'vitest';
import { createMemoryStore, createRepo, parseNames, pickRandom, makeGroups, seededRandom, type Repo } from '../src/index.ts';

let repo: Repo;
beforeEach(() => { repo = createRepo(createMemoryStore()); });

describe('parseNames', () => {
  it('takes names one per line or separated by commas, trimmed, without duplicates or blanks', () => {
    expect(parseNames('Ava\n  Ben , Chloé\n\nava\nDev;Eli')).toEqual(['Ava', 'Ben', 'Chloé', 'Dev', 'Eli']);
  });
  it('accepts a CSV column with a header', () => {
    expect(parseNames('Name,Grade\nAva,4\nBen,5')).toEqual(['Ava', 'Ben']);
  });
});

describe('class lists', () => {
  it('creates a list for a class and adds, renames and removes students', async () => {
    const c = await repo.classes.create({ title: 'Div 3' });
    const list = await repo.classLists.create({ classId: c.id, title: 'Div 3', names: ['Ava', 'Ben'] });
    expect(list.students.map((s) => s.name)).toEqual(['Ava', 'Ben']);
    const added = await repo.classLists.addStudents(list.id, ['Chloé', 'Ava']);
    expect(added.students.map((s) => s.name)).toEqual(['Ava', 'Ben', 'Chloé']);
    const ben = added.students[1]!;
    const renamed = await repo.classLists.updateStudent(list.id, ben.id, { name: 'Benjamin', group: 'Blue' });
    expect(renamed.students[1]).toMatchObject({ name: 'Benjamin', group: 'Blue' });
    const removed = await repo.classLists.removeStudent(list.id, ben.id);
    expect(removed.students.map((s) => s.name)).toEqual(['Ava', 'Chloé']);
    expect((await repo.classLists.forClass(c.id))?.id).toBe(list.id);
  });
});

describe('pickRandom', () => {
  const students = ['Ava', 'Ben', 'Chloé', 'Dev'].map((name, i) => ({ id: 's' + i, name, group: null, hidden: false }));

  it('never repeats until everyone has had a turn', () => {
    const rng = seededRandom(42);
    const used = new Set<string>();
    for (let i = 0; i < 4; i++) {
      const p = pickRandom(students, { exclude: used, rng })!;
      expect(used.has(p.id)).toBe(false);
      used.add(p.id);
    }
    expect(pickRandom(students, { exclude: used, rng })).toBeNull();
  });

  it('skips students marked absent (hidden)', () => {
    const withAbsent = students.map((s) => (s.name === 'Ben' ? { ...s, hidden: true } : s));
    for (let i = 0; i < 50; i++) expect(pickRandom(withAbsent, { rng: seededRandom(i) })!.name).not.toBe('Ben');
  });

  it('is repeatable with the same seed', () => {
    expect(pickRandom(students, { rng: seededRandom(7) })!.id).toBe(pickRandom(students, { rng: seededRandom(7) })!.id);
  });
});

describe('makeGroups', () => {
  const twelve = Array.from({ length: 12 }, (_, i) => ({ id: 's' + i, name: 'S' + i, group: null, hidden: false }));

  it('makes a set number of groups with sizes that differ by at most one', () => {
    const groups = makeGroups(twelve.slice(0, 11), { count: 3, rng: seededRandom(1) });
    expect(groups).toHaveLength(3);
    const sizes = groups.map((g) => g.length).sort();
    expect(sizes).toEqual([3, 4, 4]);
    expect(new Set(groups.flat().map((s) => s.id)).size).toBe(11);
  });

  it('makes groups of a given size', () => {
    const groups = makeGroups(twelve, { size: 4, rng: seededRandom(2) });
    expect(groups.map((g) => g.length)).toEqual([4, 4, 4]);
  });

  it('leaves absent students out', () => {
    const groups = makeGroups(twelve.map((s, i) => ({ ...s, hidden: i < 2 })), { count: 2, rng: seededRandom(3) });
    expect(groups.flat()).toHaveLength(10);
  });
});

describe('settings', () => {
  it('creates defaults on first read and merges preference updates', async () => {
    const s = await repo.settings.get();
    expect(s.prefs.locale).toBe('en-CA');
    const u = await repo.settings.update({ prefs: { timeFormat: '24h' }, onboardingDone: true });
    expect(u.prefs).toMatchObject({ timeFormat: '24h', locale: 'en-CA', sounds: true });
    expect(u.onboardingDone).toBe(true);
    expect((await repo.settings.get()).prefs.timeFormat).toBe('24h');
  });
});
