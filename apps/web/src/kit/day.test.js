import { describe, expect, it } from 'vitest';
import { readableDay, today } from './day.js';

describe('days', () => {
  it('reads a plain day as that day, wherever the computer is', () => {
    // Vitest runs in the computer's own time zone; the day must not slip back to the 7th west of Greenwich.
    expect(readableDay('2026-12-08')).toBe('December 8, 2026');
    expect(readableDay(today(new Date(2026, 11, 8, 23, 30)))).toBe('December 8, 2026');
  });
  it('still reads a full time stamp', () => {
    expect(readableDay(new Date(2026, 9, 28, 8, 30).toISOString())).toBe('October 28, 2026');
  });
  it('gives nothing for a missing or broken date', () => {
    expect(readableDay('')).toBe('');
    expect(readableDay('not a day')).toBe('');
  });
});
