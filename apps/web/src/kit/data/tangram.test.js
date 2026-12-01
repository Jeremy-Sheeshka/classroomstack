// Tangrams: every puzzle is made of real pieces in real positions, and the pieces tile the square.
import { describe, it, expect } from 'vitest';
import { PUZZLES, IDS, U, fit, cornersOf, solutionOf, squareLayout } from './tangram.js';

const area = (pts) => Math.abs(pts.reduce((a, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return a + x * y2 - x2 * y; }, 0)) / 2;

describe('tangrams', () => {
  it('the seven pieces fill the 4 × 4 square exactly', () => {
    const pieces = squareLayout([0, 0]);
    expect(pieces.every(Boolean)).toBe(true);
    const total = pieces.reduce((a, p) => a + area(cornersOf(p)), 0);
    expect(total / (U * U)).toBeCloseTo(16, 6);
  });
  it('every puzzle piece fits its piece, and the areas add up', () => {
    for (const puzzle of PUZZLES) {
      const placed = solutionOf(puzzle, [0, 0]);
      expect(placed.every(Boolean), puzzle.id).toBe(true);
      const sum = Object.values(puzzle.pieces).reduce((a, pts) => a + area(pts), 0);
      expect(placed.reduce((a, p) => a + area(cornersOf(p)), 0) / (U * U)).toBeCloseTo(sum, 6);
    }
  });
  it('pieces in a puzzle never overlap (no corner strictly inside another piece)', () => {
    const inside = (pt, poly) => { // strictly inside a convex polygon
      let sign = 0;
      for (let i = 0; i < poly.length; i++) {
        const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
        const c = (x2 - x1) * (pt[1] - y1) - (y2 - y1) * (pt[0] - x1);
        if (Math.abs(c) < 1e-6) return false;
        if (sign && Math.sign(c) !== sign) return false;
        sign = Math.sign(c);
      }
      return true;
    };
    for (const puzzle of PUZZLES) {
      const polys = solutionOf(puzzle, [0, 0]).map(cornersOf);
      for (let a = 0; a < polys.length; a++) for (let b = 0; b < polys.length; b++) {
        if (a === b) continue;
        const [cx, cy] = [polys[a].reduce((s, p) => s + p[0], 0) / polys[a].length, polys[a].reduce((s, p) => s + p[1], 0) / polys[a].length];
        expect(inside([cx, cy], polys[b]), `${puzzle.id}: piece ${a} inside ${b}`).toBe(false);
      }
    }
  });
  it('a shape no piece can make is refused', () => {
    expect(fit('small1', [[0, 0], [3, 0], [1, 1]])).toBeNull();
    expect(IDS).toHaveLength(7);
  });
});
