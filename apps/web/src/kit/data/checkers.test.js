import { describe, it, expect } from 'vitest';
import { N, startBoard, movesFrom, legalMoves, play, winnerOf } from './checkers.js';

const at = (r, c) => r * N + c;
const empty = () => Array(N * N).fill('');

describe('checkers', () => {
  it('starts with twelve pieces each on the dark squares', () => {
    const b = startBoard();
    expect(b.filter((p) => p === 'r')).toHaveLength(12);
    expect(b.filter((p) => p === 'b')).toHaveLength(12);
    b.forEach((p, i) => { if (p) expect((Math.floor(i / N) + (i % N)) % 2).toBe(1); });
  });
  it('men move forward only; kings both ways', () => {
    const b = empty();
    b[at(4, 3)] = 'r';
    expect(movesFrom(b, at(4, 3)).map((m) => m.to).sort()).toEqual([at(3, 2), at(3, 4)].sort());
    b[at(4, 3)] = 'R';
    expect(movesFrom(b, at(4, 3))).toHaveLength(4);
  });
  it('a capture is required when one is possible, and can chain', () => {
    const b = empty();
    b[at(5, 0)] = 'r'; b[at(4, 1)] = 'b'; b[at(2, 3)] = 'b'; b[at(5, 6)] = 'r';
    const moves = legalMoves(b, 'r');
    expect(moves).toEqual([{ from: at(5, 0), to: at(3, 2), over: at(4, 1) }]);
    const first = play(b, moves[0]);
    expect(first.again).toBe(at(3, 2)); // another jump waits
    const second = legalMoves(first.board, 'r', { only: first.again });
    expect(second).toEqual([{ from: at(3, 2), to: at(1, 4), over: at(2, 3) }]);
    expect(play(first.board, second[0]).board.filter((p) => p.toLowerCase() === 'b')).toHaveLength(0);
  });
  it('without "must jump", ordinary moves stay allowed', () => {
    const b = empty();
    b[at(5, 0)] = 'r'; b[at(4, 1)] = 'b'; b[at(5, 6)] = 'r';
    expect(legalMoves(b, 'r', { mustJump: false }).length).toBeGreaterThan(1);
  });
  it('reaching the far row crowns a king, and ends the turn', () => {
    const b = empty();
    b[at(1, 2)] = 'r';
    const r = play(b, { from: at(1, 2), to: at(0, 1), over: -1 });
    expect(r.board[at(0, 1)]).toBe('R');
    expect(r.crowned).toBe(true);
  });
  it('a side with no pieces or no moves loses; otherwise play goes on', () => {
    const b = empty();
    b[at(5, 0)] = 'r';
    expect(winnerOf(b, 'b')).toBe('r'); // black has no pieces
    const stuck = empty();
    stuck[at(6, 1)] = 'b'; stuck[at(7, 0)] = 'r'; stuck[at(7, 2)] = 'r'; // black's only man is blocked, with no room to jump
    expect(winnerOf(stuck, 'b')).toBe('r');
    expect(winnerOf(startBoard(), 'r')).toBe('');
  });
});
