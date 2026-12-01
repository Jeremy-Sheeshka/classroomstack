// Word search puzzles from the teacher's own words. Seeded, so the same puzzle can be printed again.
// easy: across and down; medium: plus diagonals; hard: plus backwards in every direction.
import { seededRandom } from '@classroomstack/core';

const ACROSS = [0, 1], DOWN = [1, 0], DIAG = [1, 1], UP_DIAG = [-1, 1];
export const DIRECTIONS = {
  easy: [ACROSS, DOWN],
  medium: [ACROSS, DOWN, DIAG, UP_DIAG],
  hard: [ACROSS, DOWN, DIAG, UP_DIAG, [0, -1], [-1, 0], [-1, -1], [1, -1]],
};

export function makeWordSearch(words, { size = 10, level = 'medium', seed = 1 } = {}) {
  const rng = seededRandom(seed);
  const dirs = DIRECTIONS[level] || DIRECTIONS.medium;
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  // accents come off for the grid (héron → HERON), so French words hide like any other; the list
  // to find keeps each word as it was typed (label)
  const labels = new Map();
  for (const w of words) {
    const word = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
    if (word.length >= 2 && !labels.has(word)) labels.set(word, w.trim());
  }
  const clean = [...labels.keys()].sort((a, b) => b.length - a.length); // longest first: they're hardest to fit
  const placed = [], skipped = [];
  for (const word of clean) {
    if (word.length > size) { skipped.push(word); continue; }
    let done = false;
    for (let attempt = 0; attempt < 300 && !done; attempt++) {
      const [dr, dc] = dirs[Math.floor(rng() * dirs.length)];
      const row = Math.floor(rng() * size), col = Math.floor(rng() * size);
      const endR = row + dr * (word.length - 1), endC = col + dc * (word.length - 1);
      if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
      let fits = true;
      for (let i = 0; i < word.length && fits; i++) { const ch = grid[row + dr * i][col + dc * i]; fits = !ch || ch === word[i]; }
      if (!fits) continue;
      for (let i = 0; i < word.length; i++) grid[row + dr * i][col + dc * i] = word[i];
      placed.push({ word, label: labels.get(word), row, col, dr, dc });
      done = true;
    }
    if (!done) skipped.push(word);
  }
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const r of grid) for (let c = 0; c < size; c++) if (!r[c]) r[c] = ABC[Math.floor(rng() * 26)];
  return { grid, placed, skipped, size };
}
