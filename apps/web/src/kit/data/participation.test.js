import { describe, it, expect } from 'vitest';
import { fairPool, tallyRows, trimHistory } from './participation.js';

const kids = [{ id: 'a', name: 'Ava' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Chloé' }];
describe('participation', () => {
  it('picks among those with the fewest turns, not the last one picked', () => {
    expect(fairPool(kids, {}).map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(fairPool(kids, { a: 1, b: 1 }).map((s) => s.id)).toEqual(['c']);
    expect(fairPool(kids, { a: 1 }, 'b').map((s) => s.id)).toEqual(['c']);
    expect(fairPool(kids, { a: 1, b: 1 }, 'c').map((s) => s.id)).toEqual(['c']); // only one left: it's them
    expect(fairPool([], {})).toEqual([]);
  });
  it('makes CSV rows, today first, then earlier days', () => {
    expect(tallyRows(kids, '2026-10-28', { a: 2, c: 0 }, { '2026-10-27': { b: 1 }, '2026-10-26': { a: 1, c: 3 } }, 'Nom')).toEqual([
      ['Nom', '2026-10-28', '2026-10-27', '2026-10-26'], ['Ava', 2, '', 1], ['Ben', '', 1, ''], ['Chloé', '', '', 3],
    ]);
  });
  it('includes contributions from earlier lessons on the same date only once', () => {
    expect(tallyRows(kids, '2026-12-02', { a: 1 }, { '2026-12-02': { a: 2, b: 1 } }, 'Name')).toEqual([
      ['Name', '2026-12-02'], ['Ava', 3], ['Ben', 1], ['Chloé', ''],
    ]);
  });
  it('includes a hidden roster member only when a recorded contribution survives', () => {
    const roster = kids.map((p) => ({ ...p, hidden: true }));
    expect(tallyRows(roster, '2026-12-03', { b: 0 }, { '2026-12-02': { a: 2 } }, 'Name')).toEqual([
      ['Name', '2026-12-03', '2026-12-02'], ['Ava', '', 2],
    ]);
  });
  it('keeps the last 30 days', () => {
    const h = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`2026-09-${String(i + 1).padStart(2, '0')}`, { a: i }]));
    expect(Object.keys(trimHistory(h))).toHaveLength(30);
    expect(Object.keys(trimHistory(h))[0]).toBe('2026-09-11');
  });
});
