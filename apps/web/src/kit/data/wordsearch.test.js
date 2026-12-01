// Word search: every word is hidden where the puzzle says, and the same seed makes the same puzzle.
import { describe, it, expect } from 'vitest';
import { makeWordSearch, DIRECTIONS } from './wordsearch.js';

const WORDS = ['orca', 'ferry', 'harbour', 'rain', 'kelp', 'heron', 'tide', 'dock'];
const read = (grid, p) => Array.from({ length: p.word.length }, (_, i) => grid[p.row + p.dr * i][p.col + p.dc * i]).join('');

describe('makeWordSearch', () => {
  it('hides every word that fits, readable along its direction', () => {
    const ws = makeWordSearch(WORDS, { size: 10, level: 'hard', seed: 42 });
    expect(ws.grid).toHaveLength(10);
    expect(ws.grid.every((r) => r.length === 10 && r.every((c) => /^[A-Z]$/.test(c)))).toBe(true);
    expect(ws.placed.map((p) => p.word).sort()).toEqual(WORDS.map((w) => w.toUpperCase()).sort());
    for (const p of ws.placed) expect(read(ws.grid, p)).toBe(p.word);
  });
  it('easy puzzles only go across and down', () => {
    const ws = makeWordSearch(WORDS, { size: 12, level: 'easy', seed: 7 });
    for (const p of ws.placed) expect([[0, 1], [1, 0]]).toContainEqual([p.dr, p.dc]);
  });
  it('the same seed makes the same puzzle; another seed makes another', () => {
    const a = makeWordSearch(WORDS, { size: 10, seed: 5 }), b = makeWordSearch(WORDS, { size: 10, seed: 5 }), c = makeWordSearch(WORDS, { size: 10, seed: 6 });
    expect(a.grid).toEqual(b.grid);
    expect(a.grid).not.toEqual(c.grid);
  });
  it('words too long for the grid are reported, not hidden', () => {
    const ws = makeWordSearch(['ferry', 'extraordinarily'], { size: 8, seed: 1 });
    expect(ws.placed.map((p) => p.word)).toEqual(['FERRY']);
    expect(ws.skipped).toEqual(['EXTRAORDINARILY']);
  });
  it('knows eight directions', () => { expect(DIRECTIONS.hard).toHaveLength(8); });
  it('hides French words without their accents', () => {
    const ws = makeWordSearch(['héron', 'marée', 'forêt'], { size: 8, seed: 3 });
    expect(ws.placed.map((p) => p.word).sort()).toEqual(['FORET', 'HERON', 'MAREE']);
    expect(ws.placed.map((p) => p.label).sort()).toEqual(['forêt', 'héron', 'marée']);
  });
});
