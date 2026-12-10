// Math facts for the Problem generator: one at a time, or a numbered set for the class in which no two
// problems are the same, so each student can take a different one (3 + 4 and 4 + 3 count as the same).
// Subtraction never goes below zero, and division always comes out even.
export const LEVELS = {
  easy: { addMin: 1, addMax: 10, fMin: 2, fMax: 10 },
  medium: { addMin: 5, addMax: 20, fMin: 3, fMax: 12 },
  hard: { addMin: 10, addMax: 100, fMin: 6, fMax: 20 },
};
const KINDS = ['add', 'sub', 'mul', 'div'];
const between = (min, max, random) => min + Math.floor(random() * (max - min + 1));

/** One problem: { a, b, kind, answer } for 'add', 'sub', 'mul', 'div' or 'mixed'. */
export function makeProblem(op, level, random = Math.random) {
  const d = LEVELS[level] || LEVELS.easy;
  const kind = KINDS.includes(op) ? op : KINDS[between(0, 3, random)];
  let a, b, answer;
  if (kind === 'add') { a = between(d.addMin, d.addMax, random); b = between(d.addMin, d.addMax, random); answer = a + b; }
  else if (kind === 'sub') { a = between(d.addMin, d.addMax, random); b = between(d.addMin, a, random); answer = a - b; }
  else if (kind === 'mul') { a = between(d.fMin, d.fMax, random); b = between(d.fMin, d.fMax, random); answer = a * b; }
  else { answer = between(d.fMin, d.fMax, random); b = between(d.fMin, d.fMax, random); a = answer * b; }
  return { a, b, kind, answer };
}

const sameAs = (p) => (p.kind === 'add' || p.kind === 'mul' ? [p.kind, Math.min(p.a, p.b), Math.max(p.a, p.b)] : [p.kind, p.a, p.b]).join(' ');

/** `count` different problems; fewer only when the level doesn't have that many (easy × has 45). */
export function makeSet(op, level, count, random = Math.random) {
  const seen = new Set(), out = [];
  for (let tries = 0; out.length < count && tries < count * 200; tries++) {
    const p = makeProblem(op, level, random);
    const key = sameAs(p);
    if (!seen.has(key)) { seen.add(key); out.push(p); }
  }
  return out;
}
