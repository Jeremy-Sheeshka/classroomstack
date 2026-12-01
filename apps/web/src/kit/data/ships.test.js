import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { placeShips, callPoint, FLEET } from './ships.js';

describe('hidden ships', () => {
  it('places the whole fleet on the grid, in straight lines, never touching', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const ships = placeShips(8, seededRandom(seed));
      expect(ships.map((s) => s.length)).toEqual(FLEET);
      const all = ships.flat();
      expect(new Set(all).size).toBe(all.length);
      for (const s of ships) {
        const pts = s.map((p) => p.split(',').map(Number));
        expect(pts.every(([x, y]) => x >= 0 && x <= 8 && y >= 0 && y <= 8)).toBe(true);
        expect(new Set(pts.map((p) => p[0])).size === 1 || new Set(pts.map((p) => p[1])).size === 1).toBe(true);
      }
      for (let a = 0; a < ships.length; a++) for (let b = a + 1; b < ships.length; b++) {
        for (const p of ships[a]) for (const q of ships[b]) {
          const [x1, y1] = p.split(',').map(Number), [x2, y2] = q.split(',').map(Number);
          expect(Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2))).toBeGreaterThan(1);
        }
      }
    }
  });
  it('a call is a miss, a hit, or sinks the ship it finishes', () => {
    const ships = [['1,1', '2,1'], ['5,5', '5,6', '5,7']];
    expect(callPoint(ships, [], '0,0')).toBe('miss');
    expect(callPoint(ships, [], '1,1')).toBe('hit');
    expect(callPoint(ships, ['1,1'], '2,1')).toBe('sunk');
  });
});
