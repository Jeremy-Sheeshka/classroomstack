import { describe, it, expect } from 'vitest';
import { makeSet, makeProblem, LEVELS } from './problems.js';

const SYM = { add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => a / b };

describe('the problem generator', () => {
  it('makes a set of different problems, each with its right answer, at every level and kind', () => {
    for (const level of Object.keys(LEVELS)) {
      for (const op of ['add', 'sub', 'mul', 'div', 'mixed']) {
        const set = makeSet(op, level, 25);
        expect(set).toHaveLength(25);
        const keys = set.map((p) => (p.kind === 'add' || p.kind === 'mul' ? [p.kind, Math.min(p.a, p.b), Math.max(p.a, p.b)] : [p.kind, p.a, p.b]).join(' '));
        expect(new Set(keys).size).toBe(25); // 3 + 4 and 4 + 3 would count as the same problem
        for (const p of set) {
          if (op !== 'mixed') expect(p.kind).toBe(op);
          expect(p.answer).toBe(SYM[p.kind](p.a, p.b));
          expect(Number.isInteger(p.answer) && p.answer >= 0).toBe(true);
        }
      }
    }
  });
  it('stops at the problems a level has rather than repeating one', () => {
    const set = makeSet('mul', 'easy', 50); // 2–10 times 2–10: 45 different pairs
    expect(set).toHaveLength(45);
  });
  it('keeps subtraction at zero or more, and division even, however the numbers fall', () => {
    const low = () => 0, high = () => 0.9999;
    for (const random of [low, high]) {
      for (const level of Object.keys(LEVELS)) {
        expect(makeProblem('sub', level, random).answer).toBeGreaterThanOrEqual(0);
        const d = makeProblem('div', level, random);
        expect(d.a % d.b).toBe(0);
      }
    }
  });
});
