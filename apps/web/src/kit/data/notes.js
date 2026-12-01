// Note reading on a five-line staff. A note's position counts steps from the bottom line (0 = on the
// bottom line, 1 = the space above it, -1 = the space below …). Treble clef: the bottom line is E4;
// bass clef: G2. Ledger lines are drawn for notes above or below the staff.
export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const BOTTOM = { treble: { letter: 2, octave: 4 }, bass: { letter: 4, octave: 2 } }; // E4, G2

export function noteAt(clef, pos) {
  const base = BOTTOM[clef] || BOTTOM.treble;
  const n = base.letter + pos;
  const letter = LETTERS[((n % 7) + 7) % 7];
  const octave = base.octave + Math.floor(n / 7);
  return { letter, octave, name: `${letter}${octave}` };
}
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const freqOf = ({ letter, octave }) => 440 * 2 ** ((SEMI[letter] + (octave + 1) * 12 - 69) / 12);

/** Positions to quiz: on the staff only (0–8), or with up to two ledger lines either way (-4…12). */
export const RANGES = { staff: [0, 8], ledger: [-4, 12] };

/** Ledger line positions a note needs (even positions outside 0–8, from the staff out to the note). */
export function ledgersFor(pos) {
  const out = [];
  for (let p = -2; p >= pos; p -= 2) out.push(p);
  for (let p = 10; p <= pos; p += 2) out.push(p);
  return out;
}

/** A new position, different from the last one. */
export function nextPosition(range, last, rng = Math.random) {
  const [lo, hi] = RANGES[range] || RANGES.staff;
  let p;
  do p = lo + Math.floor(rng() * (hi - lo + 1)); while (p === last && hi > lo);
  return p;
}
