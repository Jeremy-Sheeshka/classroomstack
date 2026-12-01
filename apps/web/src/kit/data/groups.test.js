import { describe, it, expect } from 'vitest';
import { moveTo, ungrouped, prune, saveSet } from './groups.js';

const kids = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase() }));
describe('group organizer', () => {
  it('moves a student from one group to another, or out of every group', () => {
    expect(moveTo([['a', 'b'], ['c']], 'b', 1)).toEqual([['a'], ['c', 'b']]);
    expect(moveTo([['a', 'b'], ['c']], 'a', -1)).toEqual([['b'], ['c']]);
    expect(moveTo([['a'], []], 'd', 1)).toEqual([['a'], ['d']]);
  });
  it('knows who is not in a group, and forgets students who left', () => {
    expect(ungrouped(kids, [['a'], ['c']]).map((s) => s.id)).toEqual(['b', 'd']);
    expect(prune([['a', 'x'], ['y']], kids)).toEqual([['a'], []]);
  });
  it('saves sets by name, replacing one with the same name', () => {
    let sets = saveSet([], ' Reading groups ', [['a', 'b'], ['c']], ['Owls', 'Foxes']);
    expect(sets).toEqual([{ name: 'Reading groups', groups: [['a', 'b'], ['c']], titles: ['Owls', 'Foxes'] }]);
    sets = saveSet(sets, 'reading groups', [['a']], ['Owls']);
    expect(sets).toHaveLength(1);
    expect(sets[0].groups).toEqual([['a']]);
    expect(saveSet(sets, '   ', [], [])).toBe(sets);
  });
});
