import { describe, it, expect } from 'vitest';
import { parseBehaviours, parsePeriods, csv, addDays, behaviourLines, periodLines } from './classroom.js';

describe('my class helpers', () => {
  it('reads behaviour buttons, defaulting points by kind', () => {
    expect(parseBehaviours(['Kind | positive | 2 | 💛', 'Off task | concern', 'Helpful'])).toEqual([
      { label: 'Kind', kind: 'positive', points: 2, emoji: '💛' },
      { label: 'Off task', kind: 'concern', points: 0, emoji: '' },
      { label: 'Helpful', kind: 'positive', points: 1, emoji: '' },
    ]);
    expect(parseBehaviours(behaviourLines(parseBehaviours(['Kind | positive | 2 | 💛'])).split('\n'))[0].points).toBe(2);
    // French kinds: positif and préoccupation
    expect(parseBehaviours(['Gentillesse | positif | 1', 'Hors tâche | préoccupation']).map((b) => b.kind)).toEqual(['positive', 'concern']);
  });
  it('reads periods and writes them back', () => {
    const p = parsePeriods(['Period 1 | 9:05 | 10:00', 'Lunch']);
    expect(p).toEqual([{ label: 'Period 1', start: '9:05', end: '10:00' }, { label: 'Lunch', start: '', end: '' }]);
    expect(periodLines(p)).toBe('Period 1 | 9:05 | 10:00\nLunch');
  });
  it('quotes CSV cells that need it', () => {
    expect(csv([['Name', 'Note'], ['Chloé', 'Said "hi", left']])).toBe('Name,Note\r\nChloé,"Said ""hi"", left"\r\n');
  });
  it('adds days across months', () => { expect(addDays('2026-10-31', 1)).toBe('2026-11-01'); expect(addDays('2026-03-01', -1)).toBe('2026-02-28'); });
});
