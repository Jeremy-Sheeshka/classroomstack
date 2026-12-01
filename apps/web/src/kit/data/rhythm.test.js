import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { NOTES, LEVELS, barBeats, fits, randomBar, labelsFor, schedule } from './rhythm.js';

describe('rhythm builder', () => {
  it('knows how long each note is and where it sounds', () => {
    for (const n of Object.values(NOTES)) {
      expect(n.onsets.every((o) => o >= 0 && o < n.beats)).toBe(true);
      expect(n.syllables.length).toBe(Math.max(1, n.onsets.length));
    }
    expect(barBeats(['q', 'e2', 'h'])).toBe(4);
    expect(fits(['q', 'q', 'q'], 'q', 4)).toBe(true);
    expect(fits(['q', 'q', 'q'], 'h', 4)).toBe(false);
    expect(fits(['q'], 'w', 4)).toBe(false);
  });
  it('makes random bars that always add up, with a sound in them, from the level', () => {
    const rng = seededRandom(7);
    for (const beats of [2, 3, 4]) for (let level = 1; level <= 4; level++) for (let k = 0; k < 40; k++) {
      const bar = randomBar(level, beats, rng);
      expect(barBeats(bar)).toBe(beats);
      expect(bar.every((id) => LEVELS[level - 1].includes(id))).toBe(true);
      expect(bar.some((id) => NOTES[id].onsets.length)).toBe(true);
    }
  });
  it('labels sounds with syllables or counting', () => {
    expect(labelsFor(['q', 'e2', 'qr', 'q'], 'syllables')).toEqual([['ta'], ['ti', 'ti'], ['sh'], ['ta']]);
    expect(labelsFor(['q', 'e2', 'qr', 'q'], 'counting')).toEqual([['1'], ['2', '+'], ['(3)'], ['4']]);
    expect(labelsFor(['s4', 'syn', 'q'], 'counting')).toEqual([['1', 'e', '+', 'a'], ['2', '+', '+'], ['4']]);
    expect(labelsFor(['q'], 'none')).toEqual([[]]);
  });
  it('schedules every sound across bars, with the first beat of each bar accented', () => {
    expect(schedule([['q', 'e2'], ['h']], 2)).toEqual([
      { at: 0, bar: 0, note: 0, accent: true }, { at: 1, bar: 0, note: 1, accent: false }, { at: 1.5, bar: 0, note: 1, accent: false },
      { at: 2, bar: 1, note: 0, accent: true },
    ]);
  });
});
