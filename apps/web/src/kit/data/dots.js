// Dots and boxes: take turns drawing a line between two neighbouring dots. Closing a box wins it, and
// the player who closed it goes again. Lines are keyed 'h:r:c' (from dot r,c to the right) and
// 'v:r:c' (from dot r,c down); boxes by their top-left dot, 'r:c'.
export function allLines(rows, cols) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) out.push(`h:${r}:${c}`);
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) out.push(`v:${r}:${c}`);
  return out;
}
const sides = (r, c) => [`h:${r}:${c}`, `h:${r + 1}:${c}`, `v:${r}:${c}`, `v:${r}:${c + 1}`];

/** The boxes next to a line (one on the edge, two inside). */
export function boxesBeside(key, rows, cols) {
  const [k, rs, cs] = key.split(':'), r = Number(rs), c = Number(cs), out = [];
  if (k === 'h') { if (r > 0) out.push([r - 1, c]); if (r < rows - 1) out.push([r, c]); }
  else { if (c > 0) out.push([r, c - 1]); if (c < cols - 1) out.push([r, c]); }
  return out;
}

/**
 * Draw a line for a player. Returns the new lines and boxes and whether the same player goes again,
 * or null if the line was already drawn.
 */
export function drawLine(state, key, player, rows, cols) {
  if (state.lines[key] !== undefined) return null;
  const lines = { ...state.lines, [key]: player };
  const boxes = { ...state.boxes };
  let closed = 0;
  for (const [r, c] of boxesBeside(key, rows, cols)) {
    if (sides(r, c).every((s) => lines[s] !== undefined)) { boxes[`${r}:${c}`] = player; closed++; }
  }
  return { lines, boxes, again: closed > 0, closed };
}

export const totalBoxes = (rows, cols) => (rows - 1) * (cols - 1);
export function scores(boxes, players) {
  const out = Array(players).fill(0);
  for (const p of Object.values(boxes)) out[p]++;
  return out;
}
