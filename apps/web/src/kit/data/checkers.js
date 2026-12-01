// Checkers on the dark squares of an 8 × 8 board. Red starts at the bottom and moves up; black starts
// at the top and moves down. Kings (capital letters) move both ways. With "must jump" on (the usual
// rule), a player who can capture has to. A capture that can continue must continue with the same piece.
export const N = 8;
const at = (r, c) => r * N + c;
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
export const sideOf = (p) => (p ? p.toLowerCase() : '');
export const isKing = (p) => !!p && p === p.toUpperCase();

export function startBoard() {
  const b = Array(N * N).fill('');
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if ((r + c) % 2 === 1 && r < 3) b[at(r, c)] = 'b';
    if ((r + c) % 2 === 1 && r > 4) b[at(r, c)] = 'r';
  }
  return b;
}

const dirsFor = (p) => (isKing(p) ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : sideOf(p) === 'r' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);

/** Moves for the piece on square i: { from, to, over } where over is the captured square (or -1). */
export function movesFrom(board, i) {
  const p = board[i];
  if (!p) return [];
  const r = Math.floor(i / N), c = i % N, out = [];
  for (const [dr, dc] of dirsFor(p)) {
    const r1 = r + dr, c1 = c + dc;
    if (!inside(r1, c1)) continue;
    const mid = board[at(r1, c1)];
    if (!mid) out.push({ from: i, to: at(r1, c1), over: -1 });
    else if (sideOf(mid) !== sideOf(p) && inside(r1 + dr, c1 + dc) && !board[at(r1 + dr, c1 + dc)]) out.push({ from: i, to: at(r1 + dr, c1 + dc), over: at(r1, c1) });
  }
  return out;
}

/** Every legal move for a side. `only` limits it to one piece (a capture that must continue). */
export function legalMoves(board, side, { mustJump = true, only = -1 } = {}) {
  let moves = [];
  board.forEach((p, i) => { if (sideOf(p) === side && (only < 0 || i === only)) moves.push(...movesFrom(board, i)); });
  if (only >= 0) moves = moves.filter((m) => m.over >= 0);
  const jumps = moves.filter((m) => m.over >= 0);
  return mustJump && jumps.length ? jumps : moves;
}

/** Make a move. `again` is the square that must keep capturing, or -1 when the turn is over. */
export function play(board, move) {
  const next = board.slice();
  let p = next[move.from];
  next[move.from] = '';
  if (move.over >= 0) next[move.over] = '';
  const row = Math.floor(move.to / N);
  const crowned = !isKing(p) && ((sideOf(p) === 'r' && row === 0) || (sideOf(p) === 'b' && row === N - 1));
  if (crowned) p = p.toUpperCase();
  next[move.to] = p;
  const again = move.over >= 0 && !crowned && movesFrom(next, move.to).some((m) => m.over >= 0) ? move.to : -1;
  return { board: next, crowned, again };
}

/** The winning side, or '' while the game goes on: a side with no pieces or no moves loses. */
export function winnerOf(board, toMove, opts) {
  const other = toMove === 'r' ? 'b' : 'r';
  if (!board.some((p) => sideOf(p) === toMove) || !legalMoves(board, toMove, opts).length) return other;
  return '';
}
