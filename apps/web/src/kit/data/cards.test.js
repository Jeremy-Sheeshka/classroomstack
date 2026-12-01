import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { makeDeck, valueOf, answer, sentence, rankName } from './cards.js';

describe('playing cards', () => {
  it('a deck has 40 cards without faces and 52 with, all different', () => {
    const plain = makeDeck({}, seededRandom(1));
    expect(plain).toHaveLength(40);
    expect(new Set(plain.map((c) => `${c.r}${c.s}`)).size).toBe(40);
    expect(makeDeck({ faces: true }, seededRandom(1))).toHaveLength(52);
  });
  it('red cards can count as negative', () => {
    expect(valueOf({ r: 7, s: 1 }, { negRed: true })).toBe(-7);
    expect(valueOf({ r: 7, s: 0 }, { negRed: true })).toBe(7);
    expect(valueOf({ r: 7, s: 2 })).toBe(7);
  });
  it('works out the answers and writes the number sentence', () => {
    expect(answer([7, 2, 9], '+')).toBe(18);
    expect(answer([9, 4], '−')).toBe(5);
    expect(answer([3, 4, 2], '×')).toBe(24);
    expect(sentence([5, -3], '+')).toBe('5 + (−3) = 2');
    expect(sentence([-2, 6], '×')).toBe('−2 × 6 = −12');
  });
  it('names the ranks', () => { expect([1, 7, 11, 12, 13].map(rankName)).toEqual(['A', '7', 'J', 'Q', 'K']); });
});
