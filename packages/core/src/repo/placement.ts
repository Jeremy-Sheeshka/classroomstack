// Where a new widget lands when the teacher doesn't drag it somewhere: the first free spot,
// scanning left to right, top to bottom, on a projector-sized board.
export interface Rect { x: number; y: number; w: number; h: number }

export const BOARD = { w: 1600, h: 900 };
const MARGIN = 24;
const GAP = 16;
const STEP = 20;

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w + GAP && b.x < a.x + a.w + GAP && a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP;

export function findFreeSpot(existing: Rect[], w: number, h: number, board = BOARD): { x: number; y: number } {
  for (let y = MARGIN; y + h <= board.h - MARGIN; y += STEP) {
    for (let x = MARGIN; x + w <= board.w - MARGIN; x += STEP) {
      const r = { x, y, w, h };
      if (!existing.some((e) => overlaps(r, e))) return { x, y };
    }
  }
  // Board is full: cascade from the top-left so the new widget is still visible.
  const n = existing.length;
  return { x: MARGIN + ((n * 24) % 360), y: MARGIN + ((n * 24) % 240) };
}
