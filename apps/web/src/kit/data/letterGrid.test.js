import { describe, expect, it } from 'vitest';
import { findOnGrid, gridWord, makeLetterGrid } from './letterGrid.js';

// R O P E
// A Qu I N
// T S L D
// M E C K
const grid = ['R', 'O', 'P', 'E', 'A', 'Qu', 'I', 'N', 'T', 'S', 'L', 'D', 'M', 'E', 'C', 'K'];

describe('finding a word on the letter grid', () => {
  it('follows neighbouring tiles, across, down and corner to corner', () => {
    expect(findOnGrid(grid, 'rope')).toEqual([0, 1, 2, 3]);
    expect(findOnGrid(grid, 'rat')).toEqual([0, 4, 8]);
    expect(findOnGrid(grid, 'pin')).toEqual([2, 6, 7]);
    expect(findOnGrid(grid, 'Met')).toEqual([12, 13, 8]);
  });
  it('uses each tile once, and only tiles that touch', () => {
    expect(findOnGrid(grid, 'roper')).toBeNull(); // the R is already used
    expect(findOnGrid(grid, 'rock')).toBeNull(); // C isn't beside O
    expect(findOnGrid(grid, 'xyz')).toBeNull();
  });
  it('reads a Qu tile as two letters', () => {
    expect(findOnGrid(grid, 'quit')).toBeNull(); // T isn't beside I
    expect(findOnGrid(grid, 'aqui')).toEqual([4, 5, 6]);
    expect(findOnGrid(grid, 'aqi')).toBeNull(); // a Qu tile can't be a Q alone
  });
  it('ignores case, accents and spaces in what was typed', () => {
    expect(gridWord(' Été! ')).toBe('ETE');
    expect(findOnGrid(grid, 'R o-p e')).toEqual([0, 1, 2, 3]);
  });
  it('finds the everyday words planted in a new grid', () => {
    for (let i = 0; i < 20; i++) {
      const letters = makeLetterGrid('en-CA');
      const found = ['LEAF', 'FROG', 'NEST', 'RAIN', 'FISH', 'MINT', 'SAND', 'ROPE', 'WIND', 'CAMP', 'BARK', 'TIDE'].filter((w) => findOnGrid(letters, w));
      expect(found.length).toBeGreaterThanOrEqual(2);
    }
  });
});
