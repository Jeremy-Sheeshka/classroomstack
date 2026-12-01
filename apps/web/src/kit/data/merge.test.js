// Number merge rules: slides, single merges per move, no-op moves, game over, new tiles.
import { describe, it, expect } from 'vitest';
import { seededRandom } from '@classroomstack/core';
import { slideLine, move, canMove, addTile, newGrid, valueOf } from './merge.js';

describe('number merge', () => {
  it('slides and merges a line the classic way', () => {
    expect(slideLine([1, 1, 1, 1]).line).toEqual([2, 2, 0, 0]);
    expect(slideLine([1, 1, 2, 0]).line).toEqual([2, 2, 0, 0]); // a new tile doesn't merge again in the same move
    expect(slideLine([2, 1, 1, 0]).line).toEqual([2, 2, 0, 0]);
    expect(slideLine([0, 3, 0, 3])).toEqual({ line: [4, 0, 0, 0], merged: [4] });
    expect(slideLine([1, 2, 3, 4]).line).toEqual([1, 2, 3, 4]);
  });
  it('moves the whole board in each direction', () => {
    const g = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
    expect(move(g, 'left').grid.slice(0, 4)).toEqual([2, 0, 0, 0]);
    expect(move(g, 'right').grid.slice(0, 4)).toEqual([0, 0, 0, 2]);
    const up = move(g, 'up').grid;
    expect([up[0], up[1], up[3], up[15]]).toEqual([1, 1, 1, 0]);
    const down = move(g, 'down').grid;
    expect([down[12], down[13], down[15], down[3]]).toEqual([1, 1, 1, 0]);
  });
  it('a move that changes nothing is not a move', () => {
    const g = [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    expect(move(g, 'left').moved).toBe(false);
    expect(move(g, 'right').moved).toBe(true);
  });
  it('knows when the board is stuck', () => {
    expect(canMove([1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1])).toBe(false);
    expect(canMove([1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 2])).toBe(true);
    expect(canMove([1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 0])).toBe(true);
  });
  it('adds new tiles only to empty cells, and starts with two', () => {
    const rng = seededRandom(3);
    const start = newGrid(rng);
    expect(start.filter(Boolean)).toHaveLength(2);
    expect(start.every((v) => v === 0 || v === 1 || v === 2)).toBe(true);
    const full = Array(16).fill(1);
    expect(addTile(full, rng).at).toBe(-1);
  });
  it('values double from the starting number', () => {
    expect([1, 2, 3, 11].map((l) => valueOf(l))).toEqual([2, 4, 8, 2048]);
    expect([1, 2, 3].map((l) => valueOf(l, 5))).toEqual([5, 10, 20]);
  });
});
