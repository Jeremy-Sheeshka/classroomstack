import { describe, it, expect } from 'vitest';
import { parsePrompt, makeBank, inTopic, pickToday } from './journal.js';

const STARTER = { me: ['What makes you happy?', 'What are you proud of?'], imagine: ['If you could fly, where would you go?'] };
describe('journal topics', () => {
  it('reads a prompt with or without a topic', () => {
    expect(parsePrompt('Science | Why is the sky blue?')).toEqual({ text: 'Why is the sky blue?', topic: 'Science' });
    expect(parsePrompt('What did you learn today?')).toEqual({ text: 'What did you learn today?', topic: '' });
  });
  it("puts the teacher's prompts first and doesn't repeat a starter prompt they kept", () => {
    const bank = makeBank(['Science | Why is the sky blue?', 'What makes you happy?'], STARTER);
    expect(bank.map((p) => p.text)).toEqual(['Why is the sky blue?', 'What makes you happy?', 'What are you proud of?', 'If you could fly, where would you go?']);
    expect(inTopic(bank, 'mine')).toHaveLength(2);
    expect(inTopic(bank, 'me').map((p) => p.text)).toEqual(['What are you proud of?']);
    expect(inTopic(bank, 'all')).toHaveLength(4);
    expect(makeBank([], null)).toEqual([]);
  });
  it("picks today's prompt from the unused ones, then starts over", () => {
    const list = makeBank([], STARTER).filter((p) => p.topic === 'me');
    const a = pickToday(list, {}, '2026-10-26', () => 0);
    expect(a.text).toBe('What makes you happy?');
    const b = pickToday(list, a.used, '2026-10-27', () => 0);
    expect(b.text).toBe('What are you proud of?');
    const c = pickToday(list, b.used, '2026-10-28', () => 0);
    expect(c.text).toBe('What makes you happy?'); // all used: start over
    expect(Object.keys(c.used)).toEqual(['What makes you happy?']);
    expect(pickToday([], {}, '2026-10-26')).toEqual({ text: '', used: {} });
  });
});
