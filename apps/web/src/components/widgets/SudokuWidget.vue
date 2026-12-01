<script setup>
// Sudoku in three sizes (4 × 4 for younger students, 6 × 6, 9 × 9) at three levels. Every puzzle has
// exactly one answer. Tap a square, then a number; repeats in a row, column or box show in red.
// "Check" marks wrong answers, "Hint" fills one square, and "Print" makes a copy with an answer key.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { seededRandom } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { makeSudoku, conflicts, SHAPES } from '../../kit/data/sudoku.js';
import { celebrate } from '../../kit/celebrate.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { n: 6, level: 'easy', seed: 1, puzzle: [], solution: [], entries: [], checked: false });
const root = ref(null);
const selected = ref(-1);

function generate() {
  const { puzzle, solution } = makeSudoku(s.n, s.level, seededRandom(s.seed));
  Object.assign(s, { puzzle, solution, entries: Array(s.n * s.n).fill(0), checked: false });
  selected.value = -1;
}
if (s.puzzle.length !== s.n * s.n || s.solution.length !== s.n * s.n) generate();
function newPuzzle() { s.seed = (s.seed % 1000000) + 1 + Math.floor(Math.random() * 1000); generate(); }
function setSize(n) { s.n = Number(n); newPuzzle(); }
function setLevel(l) { s.level = l; newPuzzle(); }

const shape = computed(() => SHAPES[s.n] || SHAPES[9]);
const grid = computed(() => s.puzzle.map((v, i) => v || s.entries[i] || 0));
const bad = computed(() => conflicts(grid.value, s.n));
const wrong = computed(() => (s.checked ? new Set(s.entries.map((v, i) => (v && v !== s.solution[i] ? i : -1)).filter((i) => i >= 0)) : new Set()));
const solved = computed(() => grid.value.length > 0 && grid.value.every((v, i) => v === s.solution[i]));
const filled = computed(() => grid.value.filter(Boolean).length);

function put(v) {
  const i = selected.value;
  if (i < 0 || s.puzzle[i] || solved.value) return;
  const entries = s.entries.slice();
  entries[i] = v;
  Object.assign(s, { entries, checked: false });
  if (solved.value) celebrate(root.value);
}
function hint() {
  const empty = grid.value.map((v, i) => (v === s.solution[i] ? -1 : i)).filter((i) => i >= 0);
  if (!empty.length) return;
  const i = empty.includes(selected.value) ? selected.value : empty[Math.floor(Math.random() * empty.length)];
  selected.value = i;
  put(s.solution[i]);
}
function onKey(e) {
  if (e.target.closest('select')) return;
  const v = Number(e.key);
  if (v >= 1 && v <= s.n) { put(v); e.preventDefault(); return; }
  if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { put(0); e.preventDefault(); return; }
  const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -s.n, ArrowDown: s.n }[e.key];
  if (move) { const next = Math.max(0, Math.min(s.n * s.n - 1, (selected.value < 0 ? 0 : selected.value) + move)); selected.value = next; e.preventDefault(); }
}
onMounted(() => root.value && root.value.addEventListener('keydown', onKey));
onUnmounted(() => root.value && root.value.removeEventListener('keydown', onKey));

const edgeClass = (i) => {
  const r = Math.floor(i / s.n), c = i % s.n;
  return { right: (c + 1) % shape.value.bc === 0 && c < s.n - 1, bottom: (r + 1) % shape.value.br === 0 && r < s.n - 1 };
};
const cellLabel = (i) => t('widgets.sudoku.cell', { row: Math.floor(i / s.n) + 1, col: (i % s.n) + 1, value: grid.value[i] || t('widgets.sudoku.empty') });

function printIt() {
  const table = (cells) => `<table>${Array.from({ length: s.n }, (_, r) => `<tr>${Array.from({ length: s.n }, (_, c) => {
    const i = r * s.n + c, cls = [(c + 1) % shape.value.bc === 0 && c < s.n - 1 ? 'r' : '', (r + 1) % shape.value.br === 0 && r < s.n - 1 ? 'b' : ''].join(' ');
    return `<td class="${cls}">${cells[i] || ''}</td>`;
  }).join('')}</tr>`).join('')}</table>`;
  const win = window.open('', '_blank');
  if (!win) return;
  const size = s.n === 9 ? 15 : s.n === 6 ? 20 : 26;
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${t('widgets.sudoku.title')}</title><style>body{font-family:sans-serif;margin:18mm}table{border-collapse:collapse;margin:0 auto}td{width:${size}mm;height:${size}mm;border:1px solid #999;text-align:center;font-size:${size * 1.6}px;font-weight:700}td.r{border-right:3px solid #000}td.b{border-bottom:3px solid #000}table{border:3px solid #000}.key{break-before:page}.key td{font-size:${size}px;font-weight:400}h2{font-size:16px;text-align:center}</style><h1>${t('widgets.sudoku.title')}</h1>${table(s.puzzle)}<div class="key"><h2>${t('widgets.sudoku.answers')}</h2>${table(s.solution)}</div>`);
  win.document.close();
  win.print();
}
</script>

<template>
  <div ref="root" class="sd" tabindex="0">
    <div class="bar">
      <select :value="s.n" class="w-input" :aria-label="t('widgets.sudoku.size')" @change="setSize($event.target.value)"><option v-for="n in [4, 6, 9]" :key="n" :value="n">{{ n }} × {{ n }}</option></select>
      <select :value="s.level" class="w-input" :aria-label="t('widgets.sudoku.level')" @change="setLevel($event.target.value)"><option v-for="l in ['easy', 'medium', 'hard']" :key="l" :value="l">{{ t('widgets.sudoku.levels.' + l) }}</option></select>
      <button class="w-btn" @click="newPuzzle">{{ t('widgets.sudoku.newPuzzle') }}</button>
      <button class="w-btn" :disabled="solved" @click="s.checked = true">{{ t('widgets.sudoku.check') }}</button>
      <button class="w-btn" :disabled="solved" @click="hint">{{ t('widgets.sudoku.hint') }}</button>
      <button class="w-btn" @click="printIt">{{ t('widgets.sudoku.print') }}</button>
    </div>
    <div class="body">
      <div class="grid" role="group" :aria-label="t('widgets.sudoku.title')" :style="{ gridTemplateColumns: `repeat(${s.n}, 1fr)` }">
        <button v-for="(v, i) in grid" :key="i" class="cell" :class="[edgeClass(i), { given: !!s.puzzle[i], sel: selected === i, clash: bad.has(i) && !s.puzzle[i], wrong: wrong.has(i), same: v && selected >= 0 && grid[selected] === v }]"
          :aria-label="cellLabel(i)" :aria-pressed="selected === i" @click="selected = i">{{ v || '' }}</button>
      </div>
      <div class="pad" :style="{ gridTemplateColumns: `repeat(${s.n <= 4 ? 2 : 3}, 1fr)` }">
        <button v-for="v in s.n" :key="v" class="w-btn key" :disabled="selected < 0 || !!s.puzzle[selected] || solved" @click="put(v)">{{ v }}</button>
        <button class="w-btn key erase" :aria-label="t('widgets.sudoku.erase')" :disabled="selected < 0 || !!s.puzzle[selected] || solved" @click="put(0)">⌫</button>
      </div>
    </div>
    <div class="status" aria-live="polite">{{ solved ? t('widgets.sudoku.solved') : s.checked ? (wrong.size ? t('widgets.sudoku.wrong', { n: wrong.size }) : t('widgets.sudoku.allRight')) : t('widgets.sudoku.progress', { n: filled, total: s.n * s.n }) }}</div>
  </div>
</template>

<style scoped>
.sd { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.8cqmin; outline: none; }
.sd:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); border-radius: 12px; } /* inside the widget, which clips an outline */
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); min-height: 2em; padding: .25em .55em; }
.body { flex: 1; min-height: 0; display: flex; gap: 2cqmin; align-items: center; justify-content: center; }
.grid { height: 100%; aspect-ratio: 1; max-width: 76%; display: grid; border: .6cqmin solid #131722; background: #131722; gap: 1px; }
.cell { container-type: size; display: grid; place-items: center; padding: 0; border: none; border-radius: 0; background: #fff; font: 600 clamp(10px, 4.6cqmin, 40px)/1 var(--font-head); color: #1F45B4; min-height: 0; }
.cell.right { margin-right: .4cqmin; }
.cell.bottom { margin-bottom: .4cqmin; }
.cell.given { color: #131722; font-weight: 800; background: #F1F3F7; }
.cell.same { background: #E8EEFD; }
.cell.sel { background: #FFE58A; }
.cell.clash, .cell.wrong { color: #B42318; background: #FDECEA; }
.cell.sel.clash, .cell.sel.wrong { background: #F9C9C3; }
.pad { flex: none; display: grid; gap: 1cqmin; }
.key { font: 800 clamp(12px, 4.4cqmin, 28px)/1 var(--font-head); min-width: 2.2em; min-height: 2.2em; padding: 0; }
.status { flex: none; text-align: center; font: 700 clamp(10px, 3.2cqmin, 19px)/1.2 var(--font); color: var(--muted); }
</style>
