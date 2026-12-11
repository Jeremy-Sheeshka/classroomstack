import { shuffle } from '@classroomstack/core';

// Every 2×2 square can be traversed in any order using neighbouring tiles.
// Plant two everyday words so even a first round has discoverable paths.
const words = {
  en: ['LEAF', 'FROG', 'NEST', 'RAIN', 'FISH', 'MINT', 'SAND', 'ROPE', 'WIND', 'CAMP', 'BARK', 'TIDE'],
  fr: ['LUNE', 'VENT', 'CHAT', 'PORT', 'BOIS', 'ROSE', 'CERF', 'MAIN', 'OURS', 'LOUP', 'CIEL', 'VASE'],
};
const squares = [[0, 1, 4, 5], [2, 3, 6, 7], [8, 9, 12, 13], [10, 11, 14, 15]];

export function makeLetterGrid(locale) {
  const board = Array(16).fill('');
  const selected = shuffle(words[locale === 'fr-CA' ? 'fr' : 'en']);
  const places = shuffle(squares);
  for (let n = 0; n < 2; n++) {
    shuffle(places[n]).forEach((position, i) => { board[position] = selected[n][i]; });
  }
  const vowels = shuffle([...'AAEEIOOU']).slice(0, 3);
  const consonants = shuffle([...'BCDFGHLMMNNPRRSSTTV', 'Qu']).slice(0, 5);
  const remaining = shuffle([...vowels, ...consonants]);
  return board.map(letter => letter || remaining.pop());
}

/** A word as the grid spells it: capital letters only, accents and anything else taken off ("Été" → "ETE"). */
export const gridWord = (word) => String(word).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '');

/** The tiles a word takes on a 4 × 4 grid, in order: each one beside the last (across, up and down or
 *  corner to corner), and no tile twice. A Qu tile is the two letters QU. Null when the word isn't there. */
export function findOnGrid(letters, word, size = 4) {
  const target = gridWord(word);
  if (!target) return null;
  const tiles = letters.map((letter) => String(letter).toUpperCase());
  const used = tiles.map(() => false);
  const path = [];
  function from(i, at) {
    if (used[i] || !target.startsWith(tiles[i], at)) return false;
    used[i] = true;
    path.push(i);
    const next = at + tiles[i].length;
    if (next === target.length) return true;
    const row = Math.floor(i / size), col = i % size;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = row + dr, c = col + dc;
        if ((dr || dc) && r >= 0 && c >= 0 && r < size && c < size && from(r * size + c, next)) return true;
      }
    }
    used[i] = false;
    path.pop();
    return false;
  }
  for (let i = 0; i < tiles.length; i++) if (from(i, 0)) return path;
  return null;
}

/** The words the grid counts for a language (letterGridWords/), loaded the first time they're needed: a Set of
 *  words in capitals. */
const lists = {};
export function loadGridWords(locale) {
  const lang = locale === 'fr-CA' ? 'fr' : 'en';
  lists[lang] ||= (lang === 'fr' ? import('./letterGridWords/fr.js') : import('./letterGridWords/en.js'))
    .then((m) => new Set(m.default.split(' ')))
    .catch((err) => { delete lists[lang]; throw err; }); // a list that couldn't load is tried again next time
  return lists[lang];
}

/** Every word of the list that's on the grid, three letters or more, each once and in alphabetical order: read the
 *  way findOnGrid reads a word (neighbouring tiles, none twice, a Qu tile as QU). */
export function wordsOnGrid(letters, words, size = 4) {
  const tiles = letters.map((letter) => String(letter).toUpperCase());
  const starts = prefixes(words);
  const used = tiles.map(() => false);
  const found = new Set();
  function from(i, sofar) {
    const word = sofar + tiles[i];
    if (!starts.has(word)) return; // no word on the list starts this way
    if (word.length >= 3 && words.has(word)) found.add(word);
    used[i] = true;
    const row = Math.floor(i / size), col = i % size;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = row + dr, c = col + dc;
        if ((dr || dc) && r >= 0 && c >= 0 && r < size && c < size && !used[r * size + c]) from(r * size + c, word);
      }
    }
    used[i] = false;
  }
  for (let i = 0; i < tiles.length; i++) from(i, '');
  return [...found].sort();
}

// every start of every word on a list (the words themselves too), worked out once for each list
const starting = new WeakMap();
function prefixes(words) {
  let starts = starting.get(words);
  if (!starts) {
    starts = new Set();
    for (const word of words) for (let n = 1; n <= word.length; n++) starts.add(word.slice(0, n));
    starting.set(words, starts);
  }
  return starts;
}
