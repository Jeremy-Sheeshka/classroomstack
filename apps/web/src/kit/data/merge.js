// Number merge, a 2048-style game: slide every tile one way, and two equal tiles that meet join into
// one worth double. Tiles are stored as levels (1 = the starting number, 2 = double it, and so on),
// so the same board works for 2, 4, 8 … or 5, 10, 20 … (doubling practice).
export const SIZE = 4;
export const WIN_LEVEL = 11; // 2048 when the game starts at 2

/** One line of tiles slid toward its start: equal neighbours merge once per move. */
export function slideLine(line) {
  const tiles = line.filter(Boolean), out = [], merged = [];
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === tiles[i + 1]) { out.push(tiles[i] + 1); merged.push(tiles[i] + 1); i++; }
    else out.push(tiles[i]);
  }
  while (out.length < line.length) out.push(0);
  return { line: out, merged };
}

/** The cells of each line, ordered toward the edge the tiles slide to. */
function lines(dir, size) {
  const out = [];
  for (let a = 0; a < size; a++) {
    const idx = [];
    for (let b = 0; b < size; b++) {
      if (dir === 'left') idx.push(a * size + b);
      else if (dir === 'right') idx.push(a * size + (size - 1 - b));
      else if (dir === 'up') idx.push(b * size + a);
      else idx.push((size - 1 - b) * size + a);
    }
    out.push(idx);
  }
  return out;
}

export function move(grid, dir, size = SIZE) {
  const next = grid.slice(), merged = [];
  for (const idx of lines(dir, size)) {
    const r = slideLine(idx.map((i) => grid[i]));
    idx.forEach((i, k) => { next[i] = r.line[k]; });
    merged.push(...r.merged);
  }
  return { grid: next, moved: next.some((v, i) => v !== grid[i]), merged };
}

export function canMove(grid, size = SIZE) {
  if (grid.includes(0)) return true;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const v = grid[r * size + c];
    if ((c + 1 < size && grid[r * size + c + 1] === v) || (r + 1 < size && grid[(r + 1) * size + c] === v)) return true;
  }
  return false;
}

/** A new tile in a random empty cell: usually the starting number, sometimes its double. */
export function addTile(grid, rng = Math.random) {
  const empty = grid.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (!empty.length) return { grid, at: -1 };
  const at = empty[Math.floor(rng() * empty.length)];
  const next = grid.slice();
  next[at] = rng() < 0.9 ? 1 : 2;
  return { grid: next, at };
}

export function newGrid(rng = Math.random, size = SIZE) {
  let grid = Array(size * size).fill(0);
  grid = addTile(grid, rng).grid;
  return addTile(grid, rng).grid;
}

export const valueOf = (level, base = 2) => (level ? base * 2 ** (level - 1) : 0);
