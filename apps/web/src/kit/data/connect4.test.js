// Connect four: counters stack from the bottom, and every kind of line is found (and only real ones).
import { describe, it, expect } from 'vitest';
import { drop, winLine, isFull, COLS, ROWS } from './connect4.js';

const empty = () => Array(COLS * ROWS).fill('');
const play = (moves) => moves.reduce((b, [col, p]) => drop(b, col, p).board, empty());

describe('connect four', () => {
  it('counters land on the lowest empty cell; a full column refuses', () => {
    let b = empty();
    const first = drop(b, 3, 'R');
    expect(first.index).toBe((ROWS - 1) * COLS + 3);
    b = first.board;
    expect(drop(b, 3, 'Y').index).toBe((ROWS - 2) * COLS + 3);
    for (let i = 0; i < ROWS - 1; i++) b = drop(b, 3, 'Y').board;
    expect(drop(b, 3, 'R')).toBeNull();
  });
  it('finds four across, down and both diagonals', () => {
    expect(winLine(play([[0, 'R'], [1, 'R'], [2, 'R'], [3, 'R']]))).toHaveLength(4);
    expect(winLine(play([[5, 'Y'], [5, 'Y'], [5, 'Y'], [5, 'Y']]))).toHaveLength(4);
    const rising = play([[0, 'R'], [1, 'Y'], [1, 'R'], [2, 'Y'], [2, 'Y'], [2, 'R'], [3, 'Y'], [3, 'Y'], [3, 'Y'], [3, 'R']]);
    expect(winLine(rising)).toEqual([2 * COLS + 3, 3 * COLS + 2, 4 * COLS + 1, 5 * COLS + 0]);
    const falling = play([[6, 'R'], [5, 'Y'], [5, 'R'], [4, 'Y'], [4, 'Y'], [4, 'R'], [3, 'Y'], [3, 'Y'], [3, 'Y'], [3, 'R']]);
    expect(winLine(falling)).toHaveLength(4);
  });
  it('three in a row, or a line that wraps onto the next row, is not a win', () => {
    expect(winLine(play([[0, 'R'], [1, 'R'], [2, 'R']]))).toBeNull();
    const b = empty();
    [5 * COLS + 5, 5 * COLS + 6, 4 * COLS + 0, 4 * COLS + 1].forEach((i) => { b[i] = 'R'; }); // 5,6 then the next row's 0,1
    expect(winLine(b)).toBeNull();
  });
  it('knows a full board', () => {
    expect(isFull(empty())).toBe(false);
    expect(isFull(Array(COLS * ROWS).fill('R'))).toBe(true);
  });
});
