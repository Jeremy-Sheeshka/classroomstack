import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { SETS, parseWords, choicesFor } from './french.js';

describe('French words', () => {
  it('every set has distinct words, each with English and a picture', () => {
    for (const [id, words] of Object.entries(SETS)) {
      expect(words.length, id).toBeGreaterThanOrEqual(7);
      expect(new Set(words.map((x) => x.fr)).size, id).toBe(words.length);
      for (const x of words) { expect(x.en, x.fr).toBeTruthy(); expect(x.pic, x.fr).toBeTruthy(); }
    }
    expect(SETS.nombres[17].fr).toBe('dix-sept');
  });
  it("reads the teacher's own words", () => {
    expect(parseWords('le chat | the cat | 🐱\n\nla pomme | the apple\nLe chat | duplicate')).toEqual([{ fr: 'le chat', en: 'the cat', pic: '🐱' }, { fr: 'la pomme', en: 'the apple', pic: '' }]);
  });
  it('offers four different choices including the answer', () => {
    const words = SETS.animaux;
    const c = choicesFor(words, words[3], seededRandom(2));
    expect(c).toHaveLength(4);
    expect(new Set(c.map((x) => x.fr)).size).toBe(4);
    expect(c).toContainEqual(words[3]);
  });
});
