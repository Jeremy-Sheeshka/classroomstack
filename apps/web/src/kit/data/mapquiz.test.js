import { describe, it, expect } from 'vitest';
import { nextTarget, nearestOcean, DIRECTIONS } from './mapquiz.js';

describe('map quizzes', () => {
  it('asks each one once a round', () => {
    expect(nextTarget(['a', 'b', 'c'], ['a', 'c'])).toBe('b');
    expect(nextTarget(['a', 'b'], ['a', 'b'])).toBeNull();
    expect(nextTarget(['a', 'b', 'c'], [], () => 0.99)).toBe('c');
  });
  it('reads a tap on the water as the nearest ocean', () => {
    const oceans = [{ id: 'pacific', at: [100, 200] }, { id: 'atlantic', at: [400, 180] }, { id: 'pacific', at: [900, 210] }];
    expect(nearestOcean(oceans, [380, 300])).toBe('atlantic');
    expect(nearestOcean(oceans, [850, 100])).toBe('pacific');
  });
  it('knows the eight points of the compass', () => {
    expect(DIRECTIONS.map((d) => d.id).join(' ')).toBe('N NE E SE S SW W NW');
    expect(DIRECTIONS.filter((d) => d.main).map((d) => d.angle)).toEqual([0, 90, 180, 270]);
  });
});
