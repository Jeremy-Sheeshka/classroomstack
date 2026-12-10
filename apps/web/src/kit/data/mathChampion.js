// Questions for Math Champion, made the way the owner's game makes them (its ranges, and wrong answers
// that sit just either side of the right one): addition, subtraction, repeated addition, the 2, 5 and
// 10 times tables, and odd or even, at three levels.
export const TOPICS = ['add', 'sub', 'rep', 'mul', 'oe'];
export const LEVELS = ['easy', 'medium', 'hard'];
const between = (a, b, random) => Math.floor(random() * (b - a + 1)) + a;

/** `n` different wrong answers close to the right one, none below zero. */
export function nearMisses(answer, n, random = Math.random) {
  const out = new Set();
  for (const step of [-2, -1, 1, 2, -3, 3, -4, 4]) {
    if (out.size >= n) break;
    if (answer + step >= 0) out.add(answer + step);
  }
  while (out.size < n) { const v = answer + between(-6, 6, random); if (v >= 0 && v !== answer) out.add(v); }
  return [...out];
}

/** A question: { topic, text, answer, choices } (choices start with the answer), or for odd or even
 *  { topic: 'oe', oe: true, n, answer: 'odd' | 'even', choices: ['odd', 'even'] }. */
export function makeQuestion(topic, level, random = Math.random) {
  const r = (a, b) => between(a, b, random);
  if (topic === 'oe') {
    const n = r(1, level === 'easy' ? 20 : level === 'medium' ? 50 : 100);
    return { topic, oe: true, n, answer: n % 2 ? 'odd' : 'even', choices: ['odd', 'even'] };
  }
  let a, b, text, answer;
  if (topic === 'sub') {
    if (level === 'easy') { b = r(0, 8); a = r(b, 10); } else if (level === 'medium') { b = r(1, 9); a = r(b, 20); } else { b = r(5, 24); a = r(b, 50); }
    text = `${a} − ${b} = ?`; answer = a - b;
  } else if (topic === 'rep') {
    let times;
    if (level === 'easy') { a = r(2, 5); times = r(2, 3); } else if (level === 'medium') { a = r(2, 7); times = r(2, 4); } else { a = r(3, 9); times = r(2, 5); }
    text = Array(times).fill(a).join(' + ') + ' = ?'; answer = a * times;
  } else if (topic === 'mul') {
    a = [2, 5, 10][r(0, 2)]; b = r(1, level === 'easy' ? 5 : 10);
    text = `${a} × ${b} = ?`; answer = a * b;
  } else {
    if (level === 'easy') { a = r(0, 9); b = r(0, 9 - a); } else if (level === 'medium') { a = r(1, 14); b = r(1, 20 - a); } else { a = r(5, 38); b = r(5, 50 - a); }
    text = `${a} + ${b} = ?`; answer = a + b;
  }
  return { topic, oe: false, text, answer, choices: [answer, ...nearMisses(answer, 3, random)] };
}
