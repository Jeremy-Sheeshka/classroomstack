import { describe, it, expect } from 'vitest';
import { parseQuiz } from './quizgame.js';

describe('quiz game questions', () => {
  it('reads questions with a right answer and up to three wrong ones, mixed up', () => {
    const qs = parseQuiz(['What is 6 × 7? | 42 | 36 | 48 | 54 | 60', 'Capital of Manitoba? | Winnipeg | Regina', 'Not a question', 'Only one | answer'], 15, 3);
    expect(qs).toHaveLength(2);
    expect(qs[0].options).toHaveLength(4);
    expect(qs[0].options[qs[0].answer]).toBe('42');
    expect(qs[0].options.sort()).toEqual(['36', '42', '48', '54']);
    expect(qs[1]).toMatchObject({ q: 'Capital of Manitoba?', seconds: 15 });
    expect(qs[1].options[qs[1].answer]).toBe('Winnipeg');
  });
  it('mixes the answers the same way for the same seed', () => {
    expect(parseQuiz(['Q | a | b | c | d'], 20, 9)).toEqual(parseQuiz(['Q | a | b | c | d'], 20, 9));
  });
});
