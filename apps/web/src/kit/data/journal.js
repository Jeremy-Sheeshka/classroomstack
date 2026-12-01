// Journal topics: a bank of writing prompts by topic (the starter prompts plus the teacher's own),
// today's prompt chosen from the ones not used yet, and what's been used.

/** "Topic | prompt" or just "prompt" → { text, topic } (a teacher's own prompt; topic '' = no topic). */
export function parsePrompt(line) {
  const i = (line || '').indexOf(' | ');
  return i < 0 ? { text: (line || '').trim(), topic: '' } : { text: line.slice(i + 3).trim(), topic: line.slice(0, i).trim() };
}

/** The bank: the teacher's own prompts first, then the starter prompts (topic id → list). */
export function makeBank(own, starter) {
  const mine = own.map(parsePrompt).filter((p) => p.text).map((p) => ({ ...p, mine: true }));
  const seen = new Set(mine.map((p) => p.text));
  const rest = Object.entries(starter || {}).flatMap(([topic, list]) => list.map((text) => ({ text, topic, mine: false }))).filter((p) => !seen.has(p.text));
  return [...mine, ...rest];
}

/** Prompts in a topic: 'all', 'mine' (the teacher's own), or a topic. */
export function inTopic(bank, topic) {
  if (topic === 'all') return bank;
  if (topic === 'mine') return bank.filter((p) => p.mine);
  return bank.filter((p) => p.topic === topic);
}

/**
 * Today's prompt: one not used yet (at random), marked as used today. When every prompt in the list
 * has been used, it starts over. Returns { text, used } (used: text → the day it was used).
 */
export function pickToday(list, used, today, rng = Math.random) {
  if (!list.length) return { text: '', used };
  let pool = list.filter((p) => !used[p.text]);
  let next = { ...used };
  if (!pool.length) {
    pool = list;
    for (const p of list) delete next[p.text]; // this list starts over
  }
  const p = pool[Math.floor(rng() * pool.length)];
  next[p.text] = today;
  return { text: p.text, used: next };
}
