// Bingo: calls from 1–75 (B 1–15, I 16–30, N 31–45, G 46–60, O 61–75) or from the teacher's words,
// and printable 5 × 5 cards with a free centre square.
import { shuffle } from '@classroomstack/core';

export const LETTERS = 'BINGO';
export const NUMBERS = Array.from({ length: 75 }, (_, i) => i + 1);
export const numberLabel = (n) => `${LETTERS[Math.floor((n - 1) / 15)]} ${n}`;

/** The next call: anything not called yet, at random. Null when everything has been called. */
export function nextCall(pool, called, rng = Math.random) {
  const done = new Set(called);
  const left = pool.filter((x) => !done.has(x));
  return left.length ? left[Math.floor(rng() * left.length)] : null;
}

/** A numbers card as five rows of five; null is the free centre. Each column keeps to its letter's range. */
export function numberCard(rng = Math.random) {
  const cols = [0, 1, 2, 3, 4].map((c) => shuffle(NUMBERS.slice(c * 15, c * 15 + 15), rng).slice(0, 5).sort((a, b) => a - b));
  return [0, 1, 2, 3, 4].map((r) => cols.map((col, c) => (r === 2 && c === 2 ? null : col[r])));
}

/** A words card: 24 different words around a free centre (needs at least 24 words). */
export function wordCard(words, rng = Math.random) {
  const unique = [...new Set(words)];
  if (unique.length < 24) return null;
  const picked = shuffle(unique, rng).slice(0, 24);
  picked.splice(12, 0, null);
  return [0, 1, 2, 3, 4].map((r) => picked.slice(r * 5, r * 5 + 5));
}
