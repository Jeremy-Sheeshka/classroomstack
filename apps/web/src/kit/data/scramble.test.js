import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { scramble } from './scramble.js';

describe('scramble', () => {
  it('uses every letter once and never gives back the word itself', () => {
    const rng = seededRandom(3);
    for (const word of ['harbour', 'colour', 'to', 'neighbour', 'aab']) {
      for (let k = 0; k < 20; k++) {
        const order = scramble(word, rng);
        expect([...order].sort((a, b) => a - b)).toEqual([...word].map((_, i) => i));
        expect(order.map((i) => word[i]).join('')).not.toBe(word);
      }
    }
  });
  it('leaves a word of one repeated letter alone', () => { expect(scramble('zz')).toEqual([0, 1]); });
});
