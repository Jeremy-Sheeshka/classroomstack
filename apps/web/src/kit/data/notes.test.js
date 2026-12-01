import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { noteAt, freqOf, ledgersFor, nextPosition } from './notes.js';

describe('note reading', () => {
  it('names the treble staff: E G B D F on the lines, F A C E in the spaces', () => {
    expect([0, 2, 4, 6, 8].map((p) => noteAt('treble', p).letter).join('')).toBe('EGBDF');
    expect([1, 3, 5, 7].map((p) => noteAt('treble', p).letter).join('')).toBe('FACE');
    expect(noteAt('treble', -2).name).toBe('C4'); // middle C, one ledger line below
  });
  it('names the bass staff: G B D F A on the lines, A C E G in the spaces', () => {
    expect([0, 2, 4, 6, 8].map((p) => noteAt('bass', p).letter).join('')).toBe('GBDFA');
    expect([1, 3, 5, 7].map((p) => noteAt('bass', p).letter).join('')).toBe('ACEG');
    expect(noteAt('bass', 10).name).toBe('C4'); // middle C, one ledger line above
  });
  it('tunes A4 to 440 Hz and middle C to about 261.6 Hz', () => {
    expect(freqOf({ letter: 'A', octave: 4 })).toBeCloseTo(440, 5);
    expect(freqOf({ letter: 'C', octave: 4 })).toBeCloseTo(261.63, 1);
  });
  it('draws ledger lines out to the note', () => {
    expect(ledgersFor(4)).toEqual([]);
    expect(ledgersFor(-2)).toEqual([-2]);
    expect(ledgersFor(-3)).toEqual([-2]);
    expect(ledgersFor(12)).toEqual([10, 12]);
  });
  it('never asks the same note twice in a row', () => {
    const rng = seededRandom(4);
    let last = null;
    for (let i = 0; i < 50; i++) { const p = nextPosition('staff', last, rng); expect(p).not.toBe(last); expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(8); last = p; }
  });
});
