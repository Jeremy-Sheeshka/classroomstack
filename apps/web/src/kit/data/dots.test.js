import { describe, it, expect } from 'vitest';
import { allLines, boxesBeside, drawLine, totalBoxes, scores } from './dots.js';

describe('dots and boxes', () => {
  it('counts the lines and boxes of a grid of dots', () => {
    expect(allLines(3, 3)).toHaveLength(12); // 3 rows of 2 across + 2 rows of 3 down
    expect(totalBoxes(3, 3)).toBe(4);
    expect(boxesBeside('h:0:0', 3, 3)).toEqual([[0, 0]]);
    expect(boxesBeside('v:0:1', 3, 3)).toEqual([[0, 0], [0, 1]]);
  });
  it('closing a box wins it, and the same player goes again', () => {
    let s = { lines: {}, boxes: {} };
    for (const [key, p] of [['h:0:0', 0], ['h:1:0', 1], ['v:0:0', 0]]) s = drawLine(s, key, p, 2, 2);
    const last = drawLine(s, 'v:0:1', 1, 2, 2);
    expect(last.boxes).toEqual({ '0:0': 1 });
    expect(last.again).toBe(true);
    expect(scores(last.boxes, 2)).toEqual([0, 1]);
  });
  it('one line can close two boxes; a drawn line cannot be drawn again', () => {
    let s = { lines: {}, boxes: {} };
    for (const key of ['h:0:0', 'h:0:1', 'h:1:0', 'h:1:1', 'v:0:0', 'v:0:2']) s = drawLine(s, key, 0, 2, 3);
    const middle = drawLine(s, 'v:0:1', 1, 2, 3);
    expect(middle.closed).toBe(2);
    expect(drawLine(middle, 'v:0:1', 0, 2, 3)).toBeNull();
  });
});
