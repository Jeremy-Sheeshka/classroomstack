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
