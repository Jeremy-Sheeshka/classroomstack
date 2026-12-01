import { describe, it, expect } from 'vitest';
import { parseStep, stepLine, plannerSteps } from './agenda.js';

describe('agenda', () => {
  it('reads steps with and without minutes', () => {
    expect(parseStep('Mini lesson | 15')).toEqual({ text: 'Mini lesson', minutes: 15 });
    expect(parseStep('Partner practice|10 min')).toEqual({ text: 'Partner practice', minutes: 10 });
    expect(parseStep('Exit ticket | 2,5')).toEqual({ text: 'Exit ticket', minutes: 2.5 });
    expect(parseStep('Read to self')).toEqual({ text: 'Read to self', minutes: 0 });
    expect(stepLine({ text: 'A', minutes: 5 })).toBe('A | 5');
    expect(stepLine({ text: 'B', minutes: 0 })).toBe('B');
  });
  it("builds today's steps from the planner", () => {
    const periods = [{ label: 'Period 1', start: '9:05', end: '10:00' }, { label: 'Period 2', start: '10:15', end: '11:10' }, { label: 'Period 3', start: '', end: '' }];
    const times = [{ start: 545, end: 600 }, { start: 615, end: 670 }, { start: null, end: null }];
    const cells = { '2:0': { text: 'Fractions\nbring strips', stackId: null }, '2:2': { text: '', stackId: 's1' }, '3:1': { text: 'Not today' } };
    expect(plannerSteps(periods, times, cells, 2, () => 'Read aloud')).toEqual([{ text: 'Period 1: Fractions', minutes: 55 }, { text: 'Period 3: Read aloud', minutes: 0 }]);
    expect(plannerSteps(periods, times, cells, 5)).toEqual([]);
  });
});
