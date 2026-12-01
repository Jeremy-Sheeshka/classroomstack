// The starting ideas fit themselves to the class's periods, or fall back to a clock time.
import { describe, it, expect } from 'vitest';
import { routineFromIdea, IDEAS } from './routineIdeas.js';
import { RoutineSchema } from '@classroomstack/core';

const STARTER = [
  { label: 'Morning meeting', start: '8:50', end: '9:05' }, { label: 'Period 1', start: '9:05', end: '10:00' },
  { label: 'Period 2', start: '10:15', end: '11:10' }, { label: 'Period 3', start: '11:10', end: '12:00' },
  { label: 'Period 4', start: '12:45', end: '1:40' }, { label: 'Period 5', start: '1:40', end: '2:50' },
];
const meta = { id: 'r1', createdAt: '2026-10-26T00:00:00.000Z', updatedAt: '2026-10-26T00:00:00.000Z', version: 0, trashedAt: null, classId: 'c1', order: 0 };

describe('routine ideas', () => {
  it('every idea makes a valid routine, with or without periods', () => {
    for (const idea of IDEAS) for (const periods of [STARTER, []]) {
      const r = RoutineSchema.parse({ ...meta, ...routineFromIdea(idea, periods) });
      expect(r.steps.length).toBeGreaterThan(1);
    }
  });
  it('fits the periods: morning before the first, tidy-up before the first break, home time before the last ends', () => {
    expect(routineFromIdea('morning', STARTER).start).toMatchObject({ kind: 'period-start', period: 0, offset: -5, periodLabel: 'Morning meeting' });
    expect(routineFromIdea('tidy', STARTER).start).toMatchObject({ kind: 'period-end', period: 1, offset: -2, periodLabel: 'Period 1' });
    expect(routineFromIdea('home', STARTER).start).toMatchObject({ kind: 'period-end', period: 5, offset: -5 });
    const named = [...STARTER.slice(0, 2), { label: 'Recess', start: '10:00', end: '10:15' }, ...STARTER.slice(2)];
    expect(routineFromIdea('tidy', named).start).toMatchObject({ kind: 'period-end', periodLabel: 'Period 1' });
  });
  it('falls back to a clock time without timed periods', () => {
    expect(routineFromIdea('morning', [{ label: 'Math', start: '', end: '' }]).start).toMatchObject({ kind: 'time', time: '08:40' });
    expect(routineFromIdea('brain', STARTER).start).toMatchObject({ kind: 'time', time: '11:00' });
  });
});
