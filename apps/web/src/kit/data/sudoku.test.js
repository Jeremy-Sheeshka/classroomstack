// Sudoku: every puzzle has exactly one solution, the solution follows the rules, and the givens match.
import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { makeSudoku, countSolutions, solve, conflicts, peers, CLUES } from './sudoku.js';

const valid = (grid, n) => grid.every((v) => v >= 1 && v <= n) && conflicts(grid, n).size === 0;

describe('sudoku', () => {
  for (const n of [4, 6, 9]) {
    it(`${n} × ${n}: a full, valid solution and a puzzle with exactly one solution`, () => {
      const { puzzle, solution } = makeSudoku(n, 'medium', seededRandom(n * 7));
      expect(valid(solution, n)).toBe(true);
      expect(puzzle.every((v, i) => v === 0 || v === solution[i])).toBe(true);
      expect(countSolutions(puzzle, n)).toBe(1);
      expect(solve(puzzle, n)).toEqual(solution);
    });
  }
  it('hard puzzles give fewer numbers than easy ones, and none fewer than asked', () => {
    const easy = makeSudoku(9, 'easy', seededRandom(1)).puzzle.filter(Boolean).length;
    const hard = makeSudoku(9, 'hard', seededRandom(1)).puzzle.filter(Boolean).length;
    expect(hard).toBeLessThan(easy);
    expect(hard).toBeGreaterThanOrEqual(CLUES[9].hard);
  });
  it('every cell has the right number of peers (row + column + box)', () => {
    expect(peers(9)[0]).toHaveLength(20);
    expect(peers(6)[0]).toHaveLength(12);
    expect(peers(4)[0]).toHaveLength(7);
  });
  it('spots repeated numbers', () => {
    const g = Array(16).fill(0);
    g[0] = 3; g[3] = 3; g[5] = 1;
    expect([...conflicts(g, 4)].sort()).toEqual([0, 3]);
  });
  it('the same seed makes the same puzzle', () => {
    expect(makeSudoku(6, 'easy', seededRandom(5)).puzzle).toEqual(makeSudoku(6, 'easy', seededRandom(5)).puzzle);
  });
});
