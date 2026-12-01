// Tangram geometry. The seven pieces come from cutting a 4 × 4 square (units of U pixels): two big
// triangles, a medium one, two small ones, a square and a parallelogram. A piece on the mat is
// { id, x, y, r, f }: its centre (pixels), a turn in 45° steps and a flip (only the parallelogram
// looks different flipped). Puzzles list the corners of the pieces they use, on the same grid, so
// every silhouette is made of real pieces and can be checked by a test.
export const U = 48;
const DISSECTION = {
  big1: [[0, 0], [4, 0], [2, 2]],
  big2: [[0, 0], [2, 2], [0, 4]],
  mid: [[4, 2], [4, 4], [2, 4]],
  small1: [[4, 0], [4, 2], [3, 1]],
  small2: [[2, 2], [3, 3], [1, 3]],
  square: [[2, 2], [3, 1], [4, 2], [3, 3]],
  para: [[0, 4], [1, 3], [3, 3], [2, 4]],
};
export const IDS = Object.keys(DISSECTION);
export const KIND = { big1: 'big', big2: 'big', mid: 'mid', small1: 'small', small2: 'small', square: 'square', para: 'para' };
export const COLOURS = { big1: '#2B5CE6', big2: '#E8611B', mid: '#12A05A', small1: '#E0A106', small2: '#E13A8A', square: '#8A3FE0', para: '#0E9E9A' };

const centroid = (pts) => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
// Each kind's shape around its centre, taken from the first piece of that kind in the square.
const SHAPE = {};
for (const id of IDS) if (!SHAPE[KIND[id]]) { const [cx, cy] = centroid(DISSECTION[id]); SHAPE[KIND[id]] = DISSECTION[id].map(([x, y]) => [x - cx, y - cy]); }

/** A piece's corners in pixels. */
export function cornersOf(piece) {
  const a = (piece.r * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  return SHAPE[KIND[piece.id]].map(([x, y]) => {
    const fx = piece.f ? -x : x;
    return [piece.x + (fx * cos - y * sin) * U, piece.y + (fx * sin + y * cos) * U];
  });
}

/** Where a piece must go to have these corners (grid units, offset in pixels), or null if it can't. */
export function fit(id, pts, [ox, oy] = [0, 0]) {
  const [cx, cy] = centroid(pts);
  const target = pts.map(([x, y]) => [ox + x * U, oy + y * U]);
  for (let r = 0; r < 360; r += 45) for (const f of [false, true]) {
    const piece = { id, x: ox + cx * U, y: oy + cy * U, r, f };
    const got = cornersOf(piece);
    if (got.length === target.length && got.every(([x, y]) => target.some(([tx, ty]) => Math.abs(tx - x) < 0.01 && Math.abs(ty - y) < 0.01))) return piece;
  }
  return null;
}

export const PUZZLES = [
  { id: 'square2', size: [2, 2], pieces: { small1: [[0, 1], [2, 1], [1, 0]], small2: [[0, 1], [2, 1], [1, 2]] } },
  { id: 'triangle2', size: [2, 2], pieces: { small1: [[0, 0], [2, 0], [1, 1]], small2: [[0, 0], [1, 1], [0, 2]] } },
  { id: 'para2', size: [3, 1], pieces: { small1: [[0, 0], [2, 0], [1, 1]], small2: [[1, 1], [3, 1], [2, 0]] } },
  { id: 'square3', size: [2, 2], pieces: { mid: [[0, 0], [2, 0], [2, 2]], small1: [[0, 0], [1, 1], [0, 2]], small2: [[0, 2], [2, 2], [1, 1]] } },
  { id: 'house', size: [4, 4], pieces: { big1: [[0, 2], [4, 2], [2, 0]], mid: [[1, 2], [3, 2], [3, 4]], small1: [[1, 2], [2, 3], [1, 4]], small2: [[1, 4], [3, 4], [2, 3]] } },
  { id: 'boat', size: [4, 5], pieces: { big1: [[2, 0], [2, 4], [0, 2]], mid: [[2, 2], [2, 4], [4, 4]], small1: [[0, 4], [2, 4], [1, 5]], para: [[1, 5], [2, 4], [4, 4], [3, 5]] } },
  { id: 'diamond', size: [4, 4], pieces: { big1: [[0, 2], [4, 2], [2, 0]], big2: [[0, 2], [4, 2], [2, 4]] } },
  { id: 'triangle5', size: [4, 4], pieces: { mid: DISSECTION.mid, small1: DISSECTION.small1, small2: DISSECTION.small2, square: DISSECTION.square, para: DISSECTION.para } },
  { id: 'square7', size: [4, 4], pieces: DISSECTION },
];

/** A puzzle's pieces placed with its top-left corner at (ox, oy) pixels. */
export function solutionOf(puzzle, origin) {
  return Object.entries(puzzle.pieces).map(([id, pts]) => fit(id, pts, origin));
}

/** Pieces laid out in the square, as on the box (for "Show the square"). */
export function squareLayout(origin) { return IDS.map((id) => fit(id, DISSECTION[id], origin)); }
