import { describe, expect, it } from 'vitest';
import { findOnGrid, gridWord, loadGridWords, makeLetterGrid, wordsOnGrid } from './letterGrid.js';
import en from './letterGridWords/en.js';
import fr from './letterGridWords/fr.js';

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

describe('the words left to find on a letter grid', () => {
  it('finds every listed word on the grid once, three letters or more, reading a Qu tile as QU', () => {
    const words = new Set(['ROPE', 'RAT', 'PIN', 'PINE', 'SQUID', 'QUIT', 'ROCK', 'MET', 'ME', 'OPEN']);
    // QUIT and ROCK aren't on the grid (T isn't beside I, C isn't beside O), and ME is too short to count
    expect(wordsOnGrid(grid, words)).toEqual(['MET', 'OPEN', 'PIN', 'PINE', 'RAT', 'ROPE', 'SQUID']);
  });
  it('keeps the list for each language in capitals, three letters or more, in order, each word once, with the planted words', () => {
    const planted = {
      en: ['LEAF', 'FROG', 'NEST', 'RAIN', 'FISH', 'MINT', 'SAND', 'ROPE', 'WIND', 'CAMP', 'BARK', 'TIDE'],
      fr: ['LUNE', 'VENT', 'CHAT', 'PORT', 'BOIS', 'ROSE', 'CERF', 'MAIN', 'OURS', 'LOUP', 'CIEL', 'VASE'],
    };
    for (const [lang, list] of [['en', en], ['fr', fr]]) {
      const words = list.split(' ');
      expect(words.length).toBeGreaterThan(4000);
      expect(words.filter((w) => !/^[A-Z]{3,}$/.test(w))).toEqual([]);
      expect(words.filter((w, i) => i && words[i - 1] >= w)).toEqual([]); // in order, and no word twice
      expect(planted[lang].filter((w) => !words.includes(w))).toEqual([]);
    }
  });
  it('counts a real board in a moment, in the language of the board', async () => {
    const words = await loadGridWords('en-CA');
    const started = performance.now();
    const found = wordsOnGrid(grid, words);
    expect(performance.now() - started).toBeLessThan(500); // the count shows as the board does
    expect(found).toEqual(expect.arrayContaining(['MET', 'OPEN', 'PINE', 'RAT', 'ROPE', 'SQUID']));
    expect(found.every((w) => findOnGrid(grid, w))).toBe(true);
    expect((await loadGridWords('fr-CA')).has('LUNE')).toBe(true);
    expect(await loadGridWords('en-CA')).toBe(words); // loaded once
  });
});
