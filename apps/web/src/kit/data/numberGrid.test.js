import { describe, expect, it } from 'vitest';
import { TARGETS, allWays, equation, findNumbers, makeNumberGrid, makeTarget, numberPool, touching, typedNumbers, wayOf } from './numberGrid.js';

describe('the number grid', () => {
  it('finds the simplest way a path makes the target, left to right', () => {
    expect(makeTarget([5, 5], 10).text).toBe('5 + 5 = 10');
    expect(makeTarget([2, 1, 7], 10).text).toBe('2 + 1 + 7 = 10');
    expect(makeTarget([2, 5], 10).text).toBe('2 × 5 = 10');
    expect(makeTarget([9, 1, 2], 10).text).toBe('9 − 1 + 2 = 10');
    expect(makeTarget([12, 2], 6).text).toBe('12 ÷ 2 = 6');
    expect(makeTarget([2, 3, 2], 10).text).toBe('(2 + 3) × 2 = 10');
    expect(makeTarget([8, 4, 2], 4).text).toBe('8 ÷ 4 + 2 = 4');
    expect(makeTarget([3, 4], 10)).toBe(null);
    expect(makeTarget([5], 5)).toBe(null); // a way takes two numbers or more
  });
  it('never goes below zero or into fractions on the way', () => {
    expect(makeTarget([2, 5, 8], 5)).toBe(null); // it would need 2 − 5, or 2 ÷ 5
    expect(makeTarget([7, 2], 3)).toBe(null); // 7 ÷ 2 isn't whole
  });
  it('writes brackets only where working left to right needs them', () => {
    expect(equation([2, 3, 4], ['×', '+'], 10)).toBe('2 × 3 + 4 = 10');
    expect(equation([1, 2, 3, 2], ['+', '+', '×'], 12)).toBe('(1 + 2 + 3) × 2 = 12');
    expect(equation([8, 3, 5], ['−', '+'], 10)).toBe('8 − 3 + 5 = 10');
  });
  it('knows which tiles touch, and counts the same numbers added (or multiplied) in any order as one way', () => {
    expect(touching(0, 5)).toBe(true);
    expect(touching(0, 2)).toBe(false);
    expect(touching(3, 4)).toBe(false); // the end of one row isn't beside the start of the next
    expect(wayOf([2, 1, 7], ['+', '+'])).toBe(wayOf([7, 2, 1], ['+', '+']));
    expect(wayOf([2, 5], ['×'])).toBe(wayOf([5, 2], ['×']));
    expect(wayOf([8, 3, 5], ['−', '+'])).not.toBe(wayOf([5, 3, 8], ['−', '+']));
    // the numbers a way starts by adding or multiplying can come in either order, whatever comes after
    expect(wayOf([9, 4, 3], ['+', '−'])).toBe(wayOf([4, 9, 3], ['+', '−']));
    expect(wayOf([10, 6, 40], ['×', '+'])).toBe(wayOf([6, 10, 40], ['×', '+']));
    expect(wayOf([2, 3, 2], ['+', '×'])).toBe(wayOf([3, 2, 2], ['+', '×']));
    expect(wayOf([9, 4, 3], ['+', '−'])).not.toBe(wayOf([9, 3, 4], ['+', '−'])); // 9 + 3 − 4 is another way
    expect(makeTarget([3, 7], 10).key).toBe(makeTarget([7, 3], 10).key);
  });
  it('finds every way on a grid, once for each set of tiles, and deals grids with plenty of them', () => {
    const grid = [5, 5, 1, 1, 2, 2, 7, 1, 3, 4, 6, 8, 9, 9, 9, 9];
    const texts = allWays(grid, 10, 3).map((w) => w.text);
    expect(texts).toContain('5 + 5 = 10');
    expect(texts).toContain('5 × 2 = 10');
    expect(new Set(texts).size).toBe(texts.length); // each equation once, whichever tiles made it
    let seed = 3;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (const target of [10, 16, 24]) {
      const dealt = makeNumberGrid(target, random);
      expect(dealt).toHaveLength(16);
      expect(dealt.every((n) => numberPool(target).includes(n))).toBe(true);
      expect(allWays(dealt, target, 3).length).toBeGreaterThanOrEqual(4);
    }
  });
  it('finds typed numbers on the grid, the way a swipe would go', () => {
    const grid = [2, 1, 7, 9, 3, 3, 3, 3, 4, 4, 4, 4, 6, 6, 6, 6];
    expect(typedNumbers('2+1+7')).toEqual([2, 1, 7]);
    expect(typedNumbers('2, 1 and 7')).toEqual([2, 1, 7]);
    expect(findNumbers(grid, [2, 1, 7])).toEqual([0, 1, 2]);
    expect(findNumbers(grid, [2, 7])).toBe(null); // 2 and 7 aren't beside each other
  });
  it('keeps up with a swipe across the whole grid', () => {
    const grid = [2, 8, 2, 1, 7, 5, 7, 1, 4, 5, 2, 4, 4, 9, 6, 5];
    const started = performance.now();
    const made = makeTarget(grid, 100);
    expect(performance.now() - started).toBeLessThan(500); // any slower and the board stalls under the finger
    // and the way it finds is right: worked left to right, whole and never below zero, it comes to 100
    const work = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
    let total = grid[0];
    grid.slice(1).forEach((n, i) => {
      total = work[made.ops[i]](total, n);
      expect(Number.isInteger(total) && total >= 0).toBe(true);
    });
    expect(total).toBe(100);
    expect(makeTarget(Array(16).fill(1), 16).text).toBe(Array(16).fill(1).join(' + ') + ' = 16');
  });
});

describe('the numbers to make', () => {
  it('runs from 5 to 30, then on to 100, and deals every one a grid with ways to find', () => {
    expect(TARGETS.slice(0, 26)).toEqual(Array.from({ length: 26 }, (_, i) => i + 5));
    expect(TARGETS.at(-1)).toBe(100);
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (const target of TARGETS) {
      const dealt = makeNumberGrid(target, random);
      expect(allWays(dealt, target, 3).length, `make ${target}`).toBeGreaterThanOrEqual(6);
    }
  });
  it('deals 1 to 9 up to 20, and bigger numbers its tens and factors too', () => {
    expect(new Set(numberPool(20))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));
    expect([...new Set(numberPool(100))].filter((n) => n > 9)).toEqual([10, 20, 25, 30, 40, 50]);
    expect([...new Set(numberPool(36))].filter((n) => n > 9)).toEqual([10, 12, 18]);
  });
});
