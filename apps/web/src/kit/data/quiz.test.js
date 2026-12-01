// Quiz board: questions grouped by category, sorted by points, with sensible defaults.
import { describe, it, expect } from 'vitest';
import { parseQuiz, quizTextFromRows } from './quiz.js';

describe('parseQuiz', () => {
  it('groups by category in the order they first appear, sorted by points', () => {
    const cats = parseQuiz('Math | 200 | 6 × 7 | 42\nCanada | 100 | Capital? | Ottawa\nmath | 100 | 2 + 2 | 4');
    expect(cats.map((c) => c.name)).toEqual(['Math', 'Canada']);
    expect(cats[0].tiles.map((q) => [q.points, q.question, q.answer])).toEqual([[100, '2 + 2', '4'], [200, '6 × 7', '42']]);
  });
  it('skips blank or broken lines, and fills in missing points', () => {
    const cats = parseQuiz('\nnot a question\nWords | | Opposite of hot | Cold\nWords | lots | Rhymes with cat |');
    expect(cats[0].tiles.map((q) => [q.points, q.answer])).toEqual([[100, 'Cold'], [200, '']]);
  });
  it('keeps at most six categories of six questions', () => {
    const lines = [];
    for (let c = 0; c < 8; c++) for (let q = 0; q < 8; q++) lines.push(`Cat ${c} | ${(q + 1) * 100} | Question ${q} | Answer`);
    const cats = parseQuiz(lines.join('\n'));
    expect(cats).toHaveLength(6);
    expect(cats.every((c) => c.tiles.length === 6)).toBe(true);
  });
  it('reads lines pasted from a spreadsheet (tabs between columns)', () => {
    expect(parseQuiz('Math\t100\t3 × 4\t12')[0].tiles[0]).toMatchObject({ points: 100, question: '3 × 4', answer: '12' });
  });
  it('turns spreadsheet rows into board lines, skipping a header row', () => {
    const text = quizTextFromRows([['Category', 'Points', 'Question', 'Answer'], ['Math', '100', 'Half of 10', '5'], ['Math', '200', 'A | pipe', 'x']]);
    expect(text).toBe('Math | 100 | Half of 10 | 5\nMath | 200 | A pipe | x');
    expect(parseQuiz(text)[0].tiles).toHaveLength(2);
  });
  it('gives each question an id that stays the same for the same text', () => {
    const text = 'A | 100 | One | 1\nA | 200 | Two | 2';
    expect(parseQuiz(text)[0].tiles.map((q) => q.id)).toEqual(parseQuiz(text)[0].tiles.map((q) => q.id));
  });
});
