// Algebra tiles: x² (big square), x (a long tile, across or up) and 1 (small square), each positive or
// negative (kinds ending in "n"). Counting them gives the expression on the mat; a positive and a
// negative of the same kind make a zero pair.
export const KINDS = ['x2', 'xh', 'xv', 'one'];
export const baseOf = (kind) => { const k = kind.replace(/n$/, ''); return k === 'xh' || k === 'xv' ? 'x' : k; };
export const isNeg = (kind) => kind.endsWith('n');
export const flip = (kind) => (isNeg(kind) ? kind.slice(0, -1) : kind + 'n');

export function totals(pieces) {
  const t = { x2: 0, x: 0, one: 0 };
  for (const p of pieces) t[baseOf(p.kind)] += isNeg(p.kind) ? -1 : 1;
  return t;
}

/** "2x² − 3x + 1"; "0" when everything cancels. */
export function expression({ x2, x, one }) {
  const terms = [];
  const add = (n, unit) => {
    if (!n) return;
    const abs = Math.abs(n), body = unit ? (abs === 1 ? unit : abs + unit) : String(abs);
    terms.push(terms.length ? (n < 0 ? ' − ' : ' + ') + body : (n < 0 ? '−' : '') + body);
  };
  add(x2, 'x²');
  add(x, 'x');
  add(one, '');
  return terms.join('') || '0';
}

/** The ids of pieces to take away so that no zero pairs are left (pairs of the same kind of tile). */
export function zeroPairs(pieces) {
  const out = [];
  for (const base of ['x2', 'x', 'one']) {
    const pos = pieces.filter((p) => baseOf(p.kind) === base && !isNeg(p.kind));
    const neg = pieces.filter((p) => baseOf(p.kind) === base && isNeg(p.kind));
    const n = Math.min(pos.length, neg.length);
    out.push(...pos.slice(0, n).map((p) => p.id), ...neg.slice(0, n).map((p) => p.id));
  }
  return out;
}
