// Math fact decks for Flashcards: every pair in a range, with its answer. Subtraction and division
// are built backwards from addition and multiplication, so answers are never negative or fractions.
const card = (front, back) => ({ front, back: String(back) });

export function factsDeck({ op = 'add', min = 0, max = 10 } = {}) {
  const out = [];
  for (let a = min; a <= max; a++) {
    for (let b = min; b <= max; b++) {
      if (op === 'add') out.push(card(`${a} + ${b}`, a + b));
      else if (op === 'sub') out.push(card(`${a + b} − ${b}`, a));
      else if (op === 'mul') out.push(card(`${a} × ${b}`, a * b));
      else if (op === 'div' && b !== 0) out.push(card(`${a * b} ÷ ${b}`, a));
    }
  }
  return out;
}
