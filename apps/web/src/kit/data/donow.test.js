import { describe, it, expect } from 'vitest';
import { splitTask, weekdayOf, schoolDaysBetween, todaysTask } from './donow.js';

describe('Do now', () => {
  it('splits a task from its answer', () => {
    expect(splitTask('What is 6 × 7? | 42')).toEqual({ task: 'What is 6 × 7?', answer: '42' });
    expect(splitTask('Write a sentence.')).toEqual({ task: 'Write a sentence.', answer: '' });
    expect(splitTask('a | b | c')).toEqual({ task: 'a | b', answer: 'c' });
  });
  it('counts school days, not weekends', () => {
    expect(weekdayOf('2026-10-26')).toBe(0); // a Monday
    expect(schoolDaysBetween('2026-10-26', '2026-10-27')).toBe(1);
    expect(schoolDaysBetween('2026-10-30', '2026-11-02')).toBe(1); // Friday to Monday
    expect(schoolDaysBetween('2026-10-26', '2026-10-26')).toBe(0);
    expect(schoolDaysBetween('2026-10-27', '2026-10-26')).toBe(0);
  });
  it("shows the weekday's task, and Friday's at the weekend", () => {
    const week = ['M | 1', 'T', 'W', 'Th', 'F'];
    expect(todaysTask({ mode: 'week', week }, '2026-10-26')).toMatchObject({ task: 'M', answer: '1', index: 0 });
    expect(todaysTask({ mode: 'week', week }, '2026-10-28')).toMatchObject({ task: 'W' });
    expect(todaysTask({ mode: 'week', week }, '2026-10-31')).toMatchObject({ task: 'F' });
  });
  it('moves through a list one school day at a time, wrapping around', () => {
    const list = ['a', 'b', 'c'];
    const st = { mode: 'list', list, index: 1, since: '2026-10-26' };
    expect(todaysTask(st, '2026-10-26').task).toBe('b');
    expect(todaysTask(st, '2026-10-27').task).toBe('c');
    expect(todaysTask(st, '2026-10-28').task).toBe('a');
    expect(todaysTask(st, '2026-11-02').task).toBe('a'); // five school days on: (1 + 5) mod 3
    expect(todaysTask({ mode: 'list', list: [], index: 0 }, '2026-10-26')).toEqual({ task: '', answer: '', index: 0 });
  });
});
