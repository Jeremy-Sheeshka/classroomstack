// The Crossword's layout: words placed crossing one another, the longest first, each where it crosses
// the most letters (then where the grid stays smallest), never touching another word side by side or
// running into one's end. Words that can't cross anything are listed as unplaced. The same words give
// the same crossword every time. A word that fits nowhere at first is tried again once others are in.
// Capitals without accents or spaces, as crosswords are written (CÈDRE crosses AIGLE at its E).

export const letters = (w) => String(w || '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleUpperCase('fr-CA').replace(/[^\p{L}]/gu, '');

export function layout(input) {
  const words = input.map((w) => ({ ...w, word: letters(w.word) })).filter((w) => w.word.length >= 2);
  const order = words.map((w, i) => ({ w, i })).sort((a, b) => b.w.word.length - a.w.word.length || a.i - b.i).map((x) => x.w);
  const grid = new Map(); // "r,c" → { letter, dirs: Set of 'across' | 'down' }
  const placed = [];
  const unplaced = [];
  const at = (r, c) => grid.get(`${r},${c}`);
  const step = (dir) => (dir === 'across' ? [0, 1] : [1, 0]);

  function crossings(word, row, col, dir) {
    const [dr, dc] = step(dir);
    if (at(row - dr, col - dc) || at(row + dr * word.length, col + dc * word.length)) return 0; // its ends are free
    let n = 0;
    for (let i = 0; i < word.length; i++) {
      const r = row + dr * i, c = col + dc * i, cell = at(r, c);
      if (cell) {
        if (cell.letter !== word[i] || cell.dirs.has(dir)) return 0;
        n++;
      } else if (dir === 'across' ? at(r - 1, c) || at(r + 1, c) : at(r, c - 1) || at(r, c + 1)) return 0; // no side by side
    }
    return n;
  }
  function bounds(extra) {
    const all = [...grid.keys()].map((k) => k.split(',').map(Number)).concat(extra);
    const rs = all.map(([r]) => r), cs = all.map(([, c]) => c);
    return (Math.max(...rs) - Math.min(...rs) + 1) * (Math.max(...cs) - Math.min(...cs) + 1);
  }
  function put(w, row, col, dir) {
    const [dr, dc] = step(dir);
    for (let i = 0; i < w.word.length; i++) {
      const k = `${row + dr * i},${col + dc * i}`;
      const cell = grid.get(k) || { letter: w.word[i], dirs: new Set() };
      cell.dirs.add(dir);
      grid.set(k, cell);
    }
    placed.push({ ...w, row, col, dir });
  }

  function tryPlace(w) {
    let best = null;
    for (const p of placed) for (let i = 0; i < p.word.length; i++) for (let j = 0; j < w.word.length; j++) {
      if (p.word[i] !== w.word[j]) continue;
      const dir = p.dir === 'across' ? 'down' : 'across';
      const sr = p.row + (p.dir === 'down' ? i : 0), sc = p.col + (p.dir === 'across' ? i : 0); // the shared letter
      const row = dir === 'down' ? sr - j : sr, col = dir === 'across' ? sc - j : sc;
      const n = crossings(w.word, row, col, dir);
      if (!n) continue;
      const [dr, dc] = step(dir);
      const area = bounds([[row, col], [row + dr * (w.word.length - 1), col + dc * (w.word.length - 1)]]);
      if (!best || n > best.n || (n === best.n && area < best.area)) best = { row, col, dir, n, area };
    }
    if (best) put(w, best.row, best.col, best.dir);
    return !!best;
  }
  if (order.length) put(order[0], 0, 0, 'across');
  let waiting = order.slice(1);
  // a word that fits nowhere yet may fit once later words are in: go round again while any gets placed
  for (let progress = true; progress && waiting.length;) {
    const before = waiting.length;
    waiting = waiting.filter((w) => !tryPlace(w));
    progress = waiting.length < before;
  }
  unplaced.push(...waiting);

  // from 0,0, and numbered in reading order (across and down share a number when they start together)
  const minR = Math.min(0, ...placed.map((w) => w.row)), minC = Math.min(0, ...placed.map((w) => w.col));
  for (const w of placed) { w.row -= minR; w.col -= minC; }
  const starts = [...new Set(placed.map((w) => `${w.row},${w.col}`))]
    .sort((a, b) => { const [ra, ca] = a.split(',').map(Number), [rb, cb] = b.split(',').map(Number); return ra - rb || ca - cb; });
  for (const w of placed) w.num = starts.indexOf(`${w.row},${w.col}`) + 1;
  const width = placed.length ? Math.max(...placed.map((w) => w.col + (w.dir === 'across' ? w.word.length : 1))) : 0;
  const height = placed.length ? Math.max(...placed.map((w) => w.row + (w.dir === 'down' ? w.word.length : 1))) : 0;
  placed.sort((a, b) => a.num - b.num || (a.dir === 'across' ? -1 : 1));
  return { words: placed, width, height, unplaced };
}
