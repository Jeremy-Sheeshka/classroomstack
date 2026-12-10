import { describe, it, expect } from 'vitest';
import { makeQuestion, nearMisses, TOPICS, LEVELS } from './mathChampion.js';

// what a question's text works out to: "7 + 5 = ?", "9 − 4 = ?", "3 + 3 + 3 = ?", "5 × 6 = ?"
function worked(text) {
  const sum = text.replace(' = ?', '');
  if (sum.includes('×')) { const [a, b] = sum.split(' × ').map(Number); return a * b; }
  if (sum.includes('−')) { const [a, b] = sum.split(' − ').map(Number); return a - b; }
  return sum.split(' + ').map(Number).reduce((x, y) => x + y, 0);
}

describe('Math Champion questions', () => {
  it('have the right answer and three different wrong ones, none below zero, at every level and topic', () => {
    for (let i = 0; i < 400; i++) {
      for (const level of LEVELS) for (const topic of TOPICS) {
        const q = makeQuestion(topic, level);
        if (q.oe) { expect(q.answer).toBe(q.n % 2 ? 'odd' : 'even'); continue; }
        expect(q.answer).toBe(worked(q.text));
        expect(q.choices[0]).toBe(q.answer);
        expect(new Set(q.choices).size).toBe(4);
        for (const c of q.choices) expect(Number.isInteger(c) && c >= 0).toBe(true);
      }
    }
  });
  it('keep to the game’s ranges: easy sums stay within 9, and the times tables are 2, 5 and 10', () => {
    for (let i = 0; i < 300; i++) {
      expect(makeQuestion('add', 'easy').answer).toBeLessThanOrEqual(9);
      expect(makeQuestion('sub', 'medium').answer).toBeGreaterThanOrEqual(0);
      expect([2, 5, 10]).toContain(Number(makeQuestion('mul', 'hard').text.split(' × ')[0]));
      expect(makeQuestion('oe', 'easy').n).toBeLessThanOrEqual(20);
    }
  });
  it('give wrong answers next to an answer of zero without going below it', () => {
    expect(nearMisses(0, 3).sort()).toEqual([1, 2, 3]);
    expect(nearMisses(1, 3).sort()).toEqual([0, 2, 3]);
  });
});
