import { describe, it, expect } from 'vitest';
import { trains, grab, move, nextSpot } from './cubes.js';

const cube = (id, x, y, c = 0) => ({ id, x, y, c });
// two trains on row 0 (a b c, then e after a gap) and one cube on row 1
const MAT = [cube('a', 0, 0), cube('b', 1, 0), cube('c', 2, 0), cube('e', 4, 0), cube('d', 2, 1)];

describe('linking cubes', () => {
  it('cubes side by side in a row are a train, counted from the left', () => {
    expect(trains(MAT).map((tr) => tr.ids)).toEqual([['a', 'b', 'c'], ['e'], ['d']]);
    expect(trains(MAT)[0]).toMatchObject({ y: 0, x0: 0, x1: 2 });
  });
  it('grabbing a cube takes it and the rest of its train to the right', () => {
    expect(grab(MAT, 'a')).toEqual(['a', 'b', 'c']);
    expect(grab(MAT, 'b')).toEqual(['b', 'c']);
    expect(grab(MAT, 'e')).toEqual(['e']);
  });
  it('a move lands on free squares, or is refused', () => {
    expect(move(MAT, ['b', 'c'], 0, 2, 10, 5).filter((q) => q.y === 2).map((q) => q.id)).toEqual(['b', 'c']);
    expect(move(MAT, ['a', 'b', 'c'], 0, 1, 10, 5)).toBeNull(); // c would land on d
    expect(move(MAT, ['e'], 6, 0, 10, 5)).toBeNull(); // off the edge of the mat
    // moving over its own old squares is fine, and a train that ends up touching another joins it
    const joined = move(MAT, ['a', 'b', 'c'], 1, 0, 10, 5);
    expect(trains(joined)[0].ids).toEqual(['a', 'b', 'c', 'e']);
  });
  it('the next cube goes after the last one added, or the first free square', () => {
    expect(nextSpot(MAT, 10, 5)).toEqual({ x: 3, y: 1 }); // after d, the last added
    expect(nextSpot([], 10, 5)).toEqual({ x: 0, y: 0 });
    const full = Array.from({ length: 4 }, (_, i) => cube('q' + i, i % 2, Math.floor(i / 2)));
    expect(nextSpot(full, 2, 2)).toBeNull();
  });
});
