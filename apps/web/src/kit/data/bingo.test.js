// Bingo: no repeated calls, the right letters, and fair cards.
import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { nextCall, numberCard, wordCard, numberLabel, NUMBERS } from './bingo.js';

describe('bingo', () => {
  it('never calls the same thing twice, then stops', () => {
    const rng = seededRandom(9);
    const called = [];
    for (let i = 0; i < 75; i++) called.push(nextCall(NUMBERS, called, rng));
    expect(new Set(called).size).toBe(75);
    expect(nextCall(NUMBERS, called, rng)).toBeNull();
  });
  it('labels numbers with their letter', () => {
    expect([1, 15, 16, 45, 46, 75].map(numberLabel)).toEqual(['B 1', 'B 15', 'I 16', 'N 45', 'G 46', 'O 75']);
  });
  it('number cards keep each column in range, with no repeats and a free centre', () => {
    const card = numberCard(seededRandom(4));
    expect(card[2][2]).toBeNull();
    for (let c = 0; c < 5; c++) {
      const col = card.map((row) => row[c]).filter((n) => n !== null);
      expect(new Set(col).size).toBe(col.length);
      for (const n of col) { expect(n).toBeGreaterThanOrEqual(c * 15 + 1); expect(n).toBeLessThanOrEqual(c * 15 + 15); }
    }
  });
  it('word cards use 24 different words, and need at least 24', () => {
    const words = Array.from({ length: 30 }, (_, i) => 'word' + i);
    const card = wordCard(words, seededRandom(2));
    const flat = card.flat();
    expect(flat[12]).toBeNull();
    expect(new Set(flat.filter(Boolean)).size).toBe(24);
    expect(wordCard(words.slice(0, 23))).toBeNull();
  });
});
