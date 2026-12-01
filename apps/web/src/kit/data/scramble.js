// Spelling scramble: a word's letters mixed up, never left in their original order (unless every
// letter is the same). Tiles are letter positions, so repeated letters stay distinct.
import { shuffle } from '@classroomstack/core';

export function scramble(word, rng = Math.random) {
  const idx = [...word].map((_, i) => i);
  if (new Set(word.toLowerCase()).size < 2) return idx;
  for (let tries = 0; tries < 50; tries++) {
    const order = shuffle(idx, rng);
    if (order.map((i) => word[i]).join('').toLowerCase() !== word.toLowerCase()) return order;
  }
  return [...idx.slice(1), idx[0]]; // a rotation always differs when the letters do
}
