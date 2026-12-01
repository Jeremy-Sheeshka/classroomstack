<script setup>
// Crossword: made from your words and clues ("word | clue", one per line), laid out to cross one
// another. Tap a clue (or a square) and type the answer as the class works it out; Check marks wrong
// letters; reveal one word or all of them; print it for paper, with the answers on a second page.
import { ref, computed, nextTick } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { layout, letters } from '../../kit/data/crossword.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { lines: tl('widgets.crossword.sample'), typed: {}, revealed: [], checking: false });

const puzzle = computed(() => layout(s.lines.map((line) => { const [word, ...clue] = line.split('|'); return { word, clue: clue.join('|').trim() }; })));
const key = (r, c) => `${r},${c}`;
const cellsOf = (w) => Array.from({ length: w.word.length }, (_, i) => [w.row + (w.dir === 'down' ? i : 0), w.col + (w.dir === 'across' ? i : 0)]);
const solution = computed(() => {
  const m = new Map();
  for (const w of puzzle.value.words) cellsOf(w).forEach(([r, c], i) => m.set(key(r, c), w.word[i]));
  return m;
});
const numbers = computed(() => { const m = new Map(); for (const w of puzzle.value.words) m.set(key(w.row, w.col), w.num); return m; });
const wordId = (w) => `${w.num}${w.dir === 'across' ? 'a' : 'd'}`;
const revealedCells = computed(() => { const set = new Set(); for (const w of puzzle.value.words) if (s.revealed.includes(wordId(w))) for (const [r, c] of cellsOf(w)) set.add(key(r, c)); return set; });
const shown = (k) => (revealedCells.value.has(k) ? solution.value.get(k) : s.typed[k] || '');
const wrong = (k) => s.checking && !revealedCells.value.has(k) && s.typed[k] && s.typed[k] !== solution.value.get(k);
const solved = computed(() => [...solution.value.keys()].every((k) => shown(k) === solution.value.get(k)));

// where typing goes: the chosen word, or across
const chosen = ref(null);
const chosenCells = computed(() => new Set(chosen.value ? cellsOf(chosen.value).map(([r, c]) => key(r, c)) : []));
const grid = ref(null);
function choose(w) {
  chosen.value = w;
  nextTick(() => { const el = cellEl(w.row, w.col); if (el) el.focus(); });
}
const cellEl = (r, c) => grid.value && grid.value.querySelector(`[data-k="${key(r, c)}"]`);
function focusCell(e, r, c) {
  e.target.select(); // a letter typed replaces the one there
  if (!chosen.value || !chosenCells.value.has(key(r, c))) chosen.value = puzzle.value.words.find((w) => cellsOf(w).some(([a, b]) => a === r && b === c)) || null;
}
// along the chosen word: the next square after a letter, the one before after Backspace in an empty one
function along(r, c, by) {
  if (!chosen.value) return;
  const cs = cellsOf(chosen.value);
  const to = cs[cs.findIndex(([a, b]) => a === r && b === c) + by];
  if (to && cellEl(to[0], to[1])) cellEl(to[0], to[1]).focus();
}
function type(e, r, c) {
  const v = letters(e.target.value).slice(-1);
  e.target.value = v;
  s.typed = { ...s.typed, [key(r, c)]: v };
  s.checking = false;
  if (v) along(r, c, 1);
}
const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
function keys(e, r, c) {
  if (e.key === 'Backspace' && !e.target.value) { e.preventDefault(); along(r, c, -1); return; }
  const d = ARROWS[e.key];
  if (!d) return;
  e.preventDefault();
  const el = cellEl(r + d[0], c + d[1]);
  if (el) {
    // the arrow's way is the word to type along, where there is one
    const dir = d[0] ? 'down' : 'across';
    const w = puzzle.value.words.find((x) => x.dir === dir && cellsOf(x).some(([a, b]) => a === r + d[0] && b === c + d[1]));
    if (w) chosen.value = w;
    el.focus();
  }
}
const reveal = (w) => { s.revealed = [...new Set([...s.revealed, wordId(w)])]; };
function revealAll() { s.revealed = puzzle.value.words.map(wordId); }
function clearAll() { Object.assign(s, { typed: {}, revealed: [], checking: false }); }

function printIt() {
  const esc = (x) => String(x).replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]);
  const p = puzzle.value;
  const table = (answers) => `<table>${Array.from({ length: p.height }, (_, r) => `<tr>${Array.from({ length: p.width }, (_, c) => {
    const k = key(r, c), letter = solution.value.get(k), n = numbers.value.get(k);
    return letter ? `<td>${n ? `<small>${n}</small>` : ''}${answers ? esc(letter) : ''}</td>` : '<td class="x"></td>';
  }).join('')}</tr>`).join('')}</table>`;
  const clues = (dir) => p.words.filter((w) => w.dir === dir).map((w) => `<li value="${w.num}">${esc(w.clue)}</li>`).join('');
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(t('widgets.crossword.title'))}</title><style>@page{margin:12mm}body{font-family:sans-serif}table{border-collapse:collapse;margin:0 auto 8mm}td{width:9mm;height:9mm;border:1px solid #333;position:relative;text-align:center;font:700 18px sans-serif}td.x{border:none}small{position:absolute;top:1px;left:2px;font:600 9px sans-serif}.clues{display:flex;gap:10mm}.answers{break-before:page}</style>
    ${table(false)}<div class="clues"><div><h3>${esc(t('widgets.crossword.across'))}</h3><ol>${clues('across')}</ol></div><div><h3>${esc(t('widgets.crossword.down'))}</h3><ol>${clues('down')}</ol></div></div>
    <div class="answers"><h3>${esc(t('widgets.crossword.answers'))}</h3>${table(true)}</div>`);
  win.document.close();
  win.print();
}

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.lines.join('\n'); editing.value = true; }
function save() { Object.assign(s, { lines: draft.value.split('\n').map((x) => x.trim()).filter((x) => x.includes('|')).slice(0, 20), typed: {}, revealed: [], checking: false }); editing.value = false; chosen.value = null; }
</script>

<template>
  <div class="cw">
    <template v-if="editing">
      <p class="w-muted">{{ t('widgets.crossword.help') }}</p>
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.crossword.wordsLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="main">
        <div ref="grid" class="grid" :style="{ gridTemplateColumns: `repeat(${puzzle.width}, 1fr)`, aspectRatio: `${puzzle.width} / ${puzzle.height}` }" role="group" :aria-label="t('widgets.crossword.title')">
          <template v-for="r in puzzle.height" :key="r">
            <template v-for="c in puzzle.width" :key="c">
              <div v-if="solution.has(key(r - 1, c - 1))" class="cell" :class="{ on: chosenCells.has(key(r - 1, c - 1)), wrong: wrong(key(r - 1, c - 1)), shown: revealedCells.has(key(r - 1, c - 1)) }">
                <small v-if="numbers.get(key(r - 1, c - 1))" class="n">{{ numbers.get(key(r - 1, c - 1)) }}</small>
                <input :data-k="key(r - 1, c - 1)" :value="shown(key(r - 1, c - 1))" :readonly="revealedCells.has(key(r - 1, c - 1))" maxlength="2" autocomplete="off" :aria-label="t('widgets.crossword.square', { r, c })" @focus="focusCell($event, r - 1, c - 1)" @input="type($event, r - 1, c - 1)" @keydown="keys($event, r - 1, c - 1)" />
              </div>
              <div v-else class="blank" aria-hidden="true"></div>
            </template>
          </template>
        </div>
        <div class="clues">
          <section v-for="dir in ['across', 'down']" :key="dir">
            <h3>{{ t('widgets.crossword.' + dir) }}</h3>
            <ol>
              <li v-for="w in puzzle.words.filter((x) => x.dir === dir)" :key="wordId(w)">
                <button class="clue" :class="{ on: chosen && wordId(chosen) === wordId(w) }" :aria-pressed="!!chosen && wordId(chosen) === wordId(w)" @click="choose(w)"><b>{{ w.num }}</b> {{ w.clue }}</button>
              </li>
            </ol>
          </section>
          <p v-if="puzzle.unplaced.length" class="w-muted">{{ t('widgets.crossword.unplaced', { words: puzzle.unplaced.map((w) => w.word).join(', ') }) }}</p>
        </div>
      </div>
      <p v-if="solved" class="done" role="status">🎉 {{ t('widgets.crossword.solved') }}</p>
      <div class="w-row bar">
        <button class="w-btn" @click="s.checking = true">{{ t('widgets.crossword.check') }}</button>
        <button class="w-btn" :disabled="!chosen" @click="reveal(chosen)">{{ t('widgets.crossword.revealWord') }}</button>
        <button class="w-btn" @click="revealAll">{{ t('widgets.crossword.revealAll') }}</button>
        <button class="w-btn" @click="clearAll">{{ t('widgets.common.clear') }}</button>
        <button class="w-btn" @click="printIt">{{ t('widgets.crossword.print') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.crossword.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cw { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2cqmin; }
.main { flex: 1; min-height: 0; display: flex; gap: 2cqmin; }
.grid { flex: 0 1 auto; max-width: 58%; max-height: 100%; display: grid; gap: 1px; align-self: center; }
.cell { position: relative; border: 1px solid #333; background: #fff; }
.cell.on { background: var(--signal-soft); }
.cell.shown input { color: var(--signal-ink); }
.cell.wrong { background: #FDE2E0; }
.cell input { width: 100%; height: 100%; border: none; background: transparent; text-align: center; font: 800 clamp(9px, 4.4cqmin, 34px)/1 var(--font-head); color: var(--ink); text-transform: uppercase; padding: 0; caret-color: var(--signal); }
.cell input:focus { outline: 3px solid var(--signal); outline-offset: -3px; }
.n { position: absolute; top: 1px; left: 2px; font: 700 clamp(6px, 1.8cqmin, 12px)/1 var(--font); color: var(--muted); pointer-events: none; }
.blank { background: transparent; }
.clues { flex: 1; min-width: 0; overflow: auto; display: flex; flex-direction: column; gap: 1cqmin; }
.clues h3 { font: 800 clamp(10px, 3.4cqmin, 20px) var(--font-head); }
.clues ol { list-style: none; display: flex; flex-direction: column; gap: .3em; }
.clue { text-align: left; background: none; border: none; padding: .15em .3em; border-radius: .3em; font: 600 clamp(9px, 3cqmin, 18px)/1.25 var(--font); color: var(--ink); }
.clue.on { background: var(--signal-soft); }
.done { flex: none; text-align: center; font: 800 clamp(11px, 4cqmin, 26px) var(--font-head); color: var(--green-ink, #0F6A3C); }
.bar { flex: none; justify-content: flex-start; }
.bar .w-btn { font-size: clamp(9px, 3cqmin, 17px); }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
