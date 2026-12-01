// Connect four: drop counters into seven columns; four in a row across, down or diagonally wins.
export const COLS = 7, ROWS = 6;

/** Drop a counter into a column: it lands on the lowest empty cell. Null when the column is full. */
export function drop(board, col, piece) {
  for (let r = ROWS - 1; r >= 0; r--) {
    const i = r * COLS + col;
    if (!board[i]) { const next = board.slice(); next[i] = piece; return { board: next, index: i }; }
  }
  return null;
}

/** The four cells of a winning line, or null. */
export function winLine(board) {
  const at = (r, c) => (r >= 0 && r < ROWS && c >= 0 && c < COLS ? board[r * COLS + c] : '');
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const p = at(r, c);
    if (!p) continue;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      if ([1, 2, 3].every((k) => at(r + dr * k, c + dc * k) === p)) return [0, 1, 2, 3].map((k) => (r + dr * k) * COLS + c + dc * k);
    }
  }
  return null;
}

export const isFull = (board) => board.every(Boolean);
