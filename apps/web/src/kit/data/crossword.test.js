import { describe, it, expect } from 'vitest';
import { layout, letters } from './crossword.js';

const WORDS = [
  { word: 'HARBOUR', clue: 'Where boats tie up' },
  { word: 'ORCA', clue: 'A black and white whale' },
  { word: 'FERRY', clue: 'A boat that carries cars' },
  { word: 'CEDAR', clue: 'A tall evergreen tree' },
  { word: 'SALMON', clue: 'A fish that swims upriver' },
  { word: 'EAGLE', clue: 'A big bird with a white head' },
];

// every letter cell, from the placed words
function cells(l) {
  const grid = new Map();
  for (const w of l.words) for (let i = 0; i < w.word.length; i++) {
    const r = w.row + (w.dir === 'down' ? i : 0), c = w.col + (w.dir === 'across' ? i : 0);
    const k = `${r},${c}`;
    if (grid.has(k)) expect(grid.get(k)).toBe(w.word[i]); // crossings agree
    grid.set(k, w.word[i]);
  }
  return grid;
}

describe('the crossword layout', () => {
  it('places the words crossing one another, with no letters that disagree', () => {
    const l = layout(WORDS);
    expect(l.unplaced).toEqual([]);
    expect(l.words).toHaveLength(6);
    const grid = cells(l);
    for (const w of l.words.slice(1)) {
      // every word after the first crosses another
      const crossings = [...w.word].filter((_, i) => l.words.some((o) => o !== w && o.dir !== w.dir && (() => {
        const r = w.row + (w.dir === 'down' ? i : 0), c = w.col + (w.dir === 'across' ? i : 0);
        return r >= o.row && r < o.row + (o.dir === 'down' ? o.word.length : 1) && c >= o.col && c < o.col + (o.dir === 'across' ? o.word.length : 1);
      })())).length;
      expect(crossings).toBeGreaterThan(0);
    }
    expect(grid.size).toBeLessThan(WORDS.reduce((a, w) => a + w.word.length, 0)); // shared letters
  });
  it('keeps words from touching side by side, and the grid starts at 0,0', () => {
    const l = layout(WORDS);
    const grid = cells(l);
    for (const w of l.words) {
      const len = w.word.length;
      const before = w.dir === 'across' ? `${w.row},${w.col - 1}` : `${w.row - 1},${w.col}`;
      const after = w.dir === 'across' ? `${w.row},${w.col + len}` : `${w.row + len},${w.col}`;
      expect(grid.has(before)).toBe(false); // nothing runs into a word's ends
      expect(grid.has(after)).toBe(false);
    }
    expect(Math.min(...l.words.map((w) => w.row))).toBe(0);
    expect(Math.min(...l.words.map((w) => w.col))).toBe(0);
    expect(l.width).toBeGreaterThan(0);
  });
  it('numbers the clues in reading order, across and down sharing a number when they start together', () => {
    const l = layout(WORDS);
    const starts = [...new Set(l.words.map((w) => `${w.row},${w.col}`))]
      .sort((a, b) => { const [ra, ca] = a.split(',').map(Number), [rb, cb] = b.split(',').map(Number); return ra - rb || ca - cb; });
    for (const w of l.words) expect(w.num).toBe(starts.indexOf(`${w.row},${w.col}`) + 1);
  });
  it('lists the words it could not fit, and takes the same words the same way each time', () => {
    const l = layout([{ word: 'ABC', clue: '' }, { word: 'XYZ', clue: 'no letters in common' }]);
    expect(l.unplaced.map((w) => w.word)).toEqual(['XYZ']);
    expect(layout(WORDS)).toEqual(layout(WORDS));
  });
});

it('accents and spaces are dropped, as crosswords are written', () => {
  expect(letters('Cèdre')).toBe('CEDRE');
  expect(letters('île du Prince')).toBe('ILEDUPRINCE');
  const { words, unplaced } = layout([{ word: 'cèdre', clue: 'arbre' }, { word: 'aigle', clue: 'oiseau' }]);
  expect(unplaced).toEqual([]);
  expect(words.map((w) => w.word).sort()).toEqual(['AIGLE', 'CEDRE']);
});
