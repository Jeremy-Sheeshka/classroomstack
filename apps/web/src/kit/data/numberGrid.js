// The number grid: sixteen numbers on a 4 × 4 grid and a target ("make 10"). The class finds ways to make the
// target by swiping across neighbouring numbers. Whatever adds, takes away, multiplies or divides along the path,
// in order, to the target is a way: "5 + 5 = 10", "2 + 1 + 7 = 10", "2 × 5 = 10". It's worked left to right,
// the way a class works it out aloud, and every step stays a whole number from 0 to 1,000. Plain numbers only, so
// it can be tested anywhere.

// every number from 5 to 30, then the bigger ones a class practises its tables with
export const TARGETS = [...Array.from({ length: 26 }, (_, i) => i + 5), 32, 35, 36, 40, 42, 45, 48, 50, 54, 56, 60, 63, 64, 70, 72, 75, 80, 90, 96, 100];
const OPS = ['+', '−', '×', '÷'];
const WEIGHT = { '+': 1, '−': 2, '×': 3, '÷': 4 };
const MOST = 1000; // no step along the way goes over this

/** One step: the total after it, or null when it isn't a whole number from 0 to MOST. */
function work(total, op, n) {
  const next = op === '+' ? total + n : op === '−' ? total - n : op === '×' ? total * n : total / n;
  return Number.isInteger(next) && next >= 0 && next <= MOST ? next : null;
}

/** "2 + 1 + 7 = 10". Worked left to right, so a step that multiplies or divides after an add or take away shows
 *  its brackets: "(2 + 3) × 2 = 10". */
export function equation(numbers, ops, target) {
  let text = String(numbers[0]);
  let low = false; // an add or take away not yet in brackets
  ops.forEach((op, i) => {
    const high = op === '×' || op === '÷';
    if (high && low) { text = `(${text})`; low = false; }
    if (!high) low = true;
    text += ` ${op} ${numbers[i + 1]}`;
  });
  return `${text} = ${target}`;
}

/** What makes two ways the same way, whichever tiles they used: their numbers and steps. The numbers a way starts by
 *  adding (or multiplying) one after another can come in any order: 2 + 1 + 7 and 7 + 2 + 1 are one way, and so are
 *  9 + 4 − 3 and 4 + 9 − 3, or 10 × 6 + 40 and 6 × 10 + 40. */
export function wayOf(numbers, ops) {
  let run = 0;
  while (run < ops.length && ops[run] === ops[0] && (ops[0] === '+' || ops[0] === '×')) run++;
  const all = [...numbers.slice(0, run + 1).sort((a, b) => a - b), ...numbers.slice(run + 1)];
  if (run === ops.length) return ops[0] + all.join(',');
  return all.map((n, i) => (i ? ops[i - 1] : '') + n).join('');
}

/** The simplest way the numbers, in order, make the target: { ops, text, key }, or null. Simplest: adding
 *  before taking away before multiplying before dividing, and as few kinds of step as it can. */
export function makeTarget(numbers, target) {
  if (!Array.isArray(numbers) || numbers.length < 2) return null;
  // Number by number: every total so far, with the simplest steps to it for each mix of the four kinds of step.
  // (Trying every combination of steps doubles with each number: a swipe across the whole grid froze the board.)
  let reached = [{ total: numbers[0], mix: 0, cost: 0 }];
  numbers.slice(1).forEach((n, i) => {
    const last = i === numbers.length - 2;
    const next = new Map();
    for (const from of reached) {
      OPS.forEach((op, kind) => {
        const total = work(from.total, op, n);
        if (total === null || (last && total !== target)) return;
        const mix = from.mix | (1 << kind);
        const cost = from.cost + WEIGHT[op];
        const known = next.get(total * 16 + mix);
        if (!known || cost < known.cost) next.set(total * 16 + mix, { total, mix, cost, op, from });
      });
    }
    reached = [...next.values()];
  });
  const price = ({ mix, cost }) => cost + 2 * OPS.filter((op, kind) => mix & (1 << kind)).length;
  let way = reached.reduce((best, w) => (!best || price(w) < price(best) ? w : best), null);
  if (!way) return null;
  const ops = [];
  for (; way.from; way = way.from) ops.unshift(way.op);
  return { ops, text: equation(numbers, ops, target), key: wayOf(numbers, ops) };
}

/** Whether two tiles of a grid touch: across, up and down, or corner to corner. */
export const touching = (a, b, size = 4) => a !== b && Math.abs(Math.floor(a / size) - Math.floor(b / size)) <= 1 && Math.abs((a % size) - (b % size)) <= 1;

/** Every way to make the target with paths of two to `longest` neighbouring numbers, each way once (wayOf):
 *  [{ key, tiles, text }]. */
export function allWays(grid, target, longest = 3, size = 4) {
  const found = new Map();
  const path = [];
  function walk(i) {
    path.push(i);
    if (path.length >= 2) {
      const made = makeTarget(path.map((t) => grid[t]), target);
      if (made && !found.has(made.key)) found.set(made.key, { key: made.key, tiles: [...path], text: made.text });
    }
    if (path.length < longest) for (let j = 0; j < grid.length; j++) if (!path.includes(j) && touching(path[path.length - 1], j, size)) walk(j);
    path.pop();
  }
  for (let i = 0; i < grid.length; i++) walk(i);
  return [...found.values()];
}

/** The numbers a grid is dealt from: 1 to 9 (the small ones a little more often: they combine in more ways), and for a
 *  number over 20 also the tens below half of it and its own factors from 10 to half of it (100: 10, 20, 25, 30, 40,
 *  50), so it can be made with two or three numbers in a good handful of ways. */
export function numberPool(target) {
  const pool = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9];
  if (target > 20) for (let n = 10; n <= target / 2; n++) if (n % 10 === 0 || target % n === 0) pool.push(n, n);
  return pool;
}

/** Sixteen numbers from the pool, dealt again a few times until the grid holds a good handful of ways to make the
 *  target with two or three numbers. */
export function makeNumberGrid(target = 10, random = Math.random) {
  const pool = numberPool(target);
  let best = null;
  for (let tries = 0; tries < 24; tries++) {
    const grid = Array.from({ length: 16 }, () => pool[Math.floor(random() * pool.length)]);
    const n = allWays(grid, target, 3).length;
    if (!best || n > best.n) best = { grid, n };
    if (n >= 10) break;
  }
  return best.grid;
}

/** The tiles a typed list of numbers takes on the grid, in order, each beside the last and none twice: the way a
 *  swipe would go. Null when they aren't there in that order. */
export function findNumbers(grid, numbers, size = 4) {
  if (!numbers.length) return null;
  const used = grid.map(() => false);
  const path = [];
  function from(i, at) {
    if (used[i] || grid[i] !== numbers[at]) return false;
    used[i] = true;
    path.push(i);
    if (at === numbers.length - 1) return true;
    for (let j = 0; j < grid.length; j++) if (touching(i, j, size) && from(j, at + 1)) return true;
    used[i] = false;
    path.pop();
    return false;
  }
  for (let i = 0; i < grid.length; i++) if (from(i, 0)) return path;
  return null;
}

/** The numbers in what a student typed: "2 1 7", "2, 1, 7" and "2+1+7" are all 2, 1, 7. */
export const typedNumbers = (text) => (String(text).match(/\d+/g) || []).map(Number);
