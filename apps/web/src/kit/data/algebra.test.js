import { describe, it, expect } from 'vitest';
import { totals, expression, zeroPairs, flip, baseOf } from './algebra.js';

const p = (id, kind) => ({ id, kind, x: 0, y: 0 });
describe('algebra tiles', () => {
  it('reads the expression on the mat', () => {
    const tiles = [p(1, 'x2'), p(2, 'x2'), p(3, 'xhn'), p(4, 'xvn'), p(5, 'xh'), p(6, 'xhn'), p(7, 'one')];
    expect(totals(tiles)).toEqual({ x2: 2, x: -2, one: 1 });
    expect(expression(totals(tiles))).toBe('2x² − 2x + 1');
    expect(expression({ x2: 0, x: 1, one: -3 })).toBe('x − 3');
    expect(expression({ x2: -1, x: 0, one: 0 })).toBe('−x²');
    expect(expression({ x2: 0, x: 0, one: 0 })).toBe('0');
  });
  it('finds zero pairs, across or up, and only of the same kind', () => {
    const tiles = [p('a', 'xh'), p('b', 'xvn'), p('c', 'one'), p('d', 'x2n'), p('e', 'onen'), p('f', 'onen')];
    expect(zeroPairs(tiles).sort()).toEqual(['a', 'b', 'c', 'e']);
  });
  it('flips signs', () => { expect([flip('x2'), flip('xhn'), baseOf('xvn')]).toEqual(['x2n', 'xh', 'x']); });
});
