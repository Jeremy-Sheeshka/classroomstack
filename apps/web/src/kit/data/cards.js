// Playing cards for math games. A card is { r: 1–13, s: 0–3 } (Ace = 1; ♠ ♥ ♦ ♣, hearts and diamonds
// are red). Face cards (J, Q, K = 11, 12, 13) are optional, and red cards can count as negative for
// integer practice.
import { shuffle } from '@classroomstack/core';

export const SUITS = ['♠', '♥', '♦', '♣'];
export const isRed = (c) => c.s === 1 || c.s === 2;
export const rankName = (r) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[r] || String(r));

export function makeDeck({ faces = false } = {}, rng = Math.random) {
  const cards = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= (faces ? 13 : 10); r++) cards.push({ r, s });
  return shuffle(cards, rng);
}
export const valueOf = (c, { negRed = false } = {}) => (negRed && isRed(c) ? -c.r : c.r);

/** The answer for cards dealt with an operation: + − × ("−" subtracts the rest from the first card). */
export function answer(values, op) {
  if (!values.length) return 0;
  if (op === '×') return values.reduce((a, b) => a * b, 1);
  if (op === '−') return values.slice(1).reduce((a, b) => a - b, values[0]);
  return values.reduce((a, b) => a + b, 0);
}
export const showNumber = (n) => (n < 0 ? '−' + Math.abs(n) : String(n));
export function sentence(values, op) {
  const parts = values.map((v, i) => (v < 0 && i > 0 ? `(${showNumber(v)})` : showNumber(v)));
  return `${parts.join(` ${op} `)} = ${showNumber(answer(values, op))}`;
}
