// Sudoku in three sizes: 4 × 4 (boxes of 2 × 2), 6 × 6 (boxes of 2 rows × 3 columns) and 9 × 9.
// Puzzles are made from a random full grid by taking numbers away while exactly one solution remains,
// so every puzzle can be solved by reasoning alone. Grids are flat arrays; 0 is an empty cell.
export const SHAPES = { 4: { br: 2, bc: 2 }, 6: { br: 2, bc: 3 }, 9: { br: 3, bc: 3 } };
export const CLUES = { // how many numbers are given, by size and level
  4: { easy: 10, medium: 8, hard: 6 },
  6: { easy: 22, medium: 18, hard: 14 },
  9: { easy: 40, medium: 32, hard: 27 },
};

/** For each cell: the indexes of every other cell in its row, column and box. */
const peersCache = new Map();
export function peers(n) {
  if (peersCache.has(n)) return peersCache.get(n);
  const { br, bc } = SHAPES[n];
  const out = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n), c = i % n, set = new Set();
    for (let k = 0; k < n; k++) { set.add(r * n + k); set.add(k * n + c); }
    const r0 = r - (r % br), c0 = c - (c % bc);
    for (let a = 0; a < br; a++) for (let b = 0; b < bc; b++) set.add((r0 + a) * n + c0 + b);
    set.delete(i);
    out.push([...set]);
  }
  peersCache.set(n, out);
  return out;
}

const candidates = (grid, i, n, P) => {
  const used = new Set(P[i].map((j) => grid[j]));
  const out = [];
  for (let v = 1; v <= n; v++) if (!used.has(v)) out.push(v);
  return out;
};

/**
 * Count solutions, stopping at `limit` (2 is enough to know a puzzle isn't unique). Fills `into` with
 * the first solution found. Always tries the cell with the fewest options next.
 */
export function countSolutions(puzzle, n, { limit = 2, rng = null, into = null } = {}) {
  const grid = puzzle.slice(), P = peers(n);
  let count = 0;
  function search() {
    let best = -1, bestOpts = null;
    for (let i = 0; i < grid.length; i++) {
      if (grid[i]) continue;
      const opts = candidates(grid, i, n, P);
      if (!opts.length) return false;
      if (!bestOpts || opts.length < bestOpts.length) { best = i; bestOpts = opts; if (opts.length === 1) break; }
    }
    if (best < 0) { count++; if (into && count === 1) into.splice(0, into.length, ...grid); return count >= limit; }
    if (rng) for (let k = bestOpts.length - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)); [bestOpts[k], bestOpts[j]] = [bestOpts[j], bestOpts[k]]; }
    for (const v of bestOpts) {
      grid[best] = v;
      if (search()) return true;
    }
    grid[best] = 0;
    return false;
  }
  search();
  return count;
}

export function solve(puzzle, n) {
  const into = [];
  return countSolutions(puzzle, n, { limit: 1, into }) ? into : null;
}

export function makeSudoku(n = 9, level = 'easy', rng = Math.random) {
  const solution = [];
  countSolutions(Array(n * n).fill(0), n, { limit: 1, rng, into: solution });
  const puzzle = solution.slice();
  const target = (CLUES[n] || CLUES[9])[level] || CLUES[n].easy;
  const order = [...puzzle.keys()];
  for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
  let givens = puzzle.length;
  for (const i of order) {
    if (givens <= target) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions(puzzle, n) === 1) givens--;
    else puzzle[i] = keep;
  }
  return { n, puzzle, solution };
}

/** Cells whose number repeats in a row, column or box (shown in red as students go). */
export function conflicts(grid, n) {
  const P = peers(n), bad = new Set();
  grid.forEach((v, i) => { if (v && P[i].some((j) => grid[j] === v)) bad.add(i); });
  return bad;
}
