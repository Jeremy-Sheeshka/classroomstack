<script setup>
// Word search from your own words. On the board: tap a word's first letter, then its last. Easy
// puzzles go across and down; hard ones go every way, backwards too. Print one for each student.
import { ref, computed } from 'vue';
import { parseNames } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { makeWordSearch } from '../../kit/data/wordsearch.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { words: t('widgets.wordSearch.sample'), size: 10, level: 'medium', seed: 1, found: [] });
const root = ref(null);
const start = ref(null);
const puzzle = computed(() => makeWordSearch(parseNames(s.words), { size: Math.max(6, Math.min(15, s.size | 0)), level: s.level, seed: s.seed }));
const cellsOf = (p) => Array.from({ length: p.word.length }, (_, i) => `${p.row + p.dr * i},${p.col + p.dc * i}`);
const foundCells = computed(() => new Set(puzzle.value.placed.filter((p) => s.found.includes(p.word)).flatMap(cellsOf)));

function tap(r, c) {
  if (!start.value) { start.value = [r, c]; return; }
  const [r0, c0] = start.value;
  start.value = null;
  const hit = puzzle.value.placed.find((p) => {
    const r1 = p.row + p.dr * (p.word.length - 1), c1 = p.col + p.dc * (p.word.length - 1);
    return (p.row === r0 && p.col === c0 && r1 === r && c1 === c) || (p.row === r && p.col === c && r1 === r0 && c1 === c0);
  });
  if (!hit || s.found.includes(hit.word)) return;
  s.found = [...s.found, hit.word];
  playSound('pop', { volume: 0.6 });
  if (s.found.length === puzzle.value.placed.length) celebrate(root.value);
}
function newPuzzle() { Object.assign(s, { seed: (s.seed % 100000) + 1, found: [] }); start.value = null; }
const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.words; editing.value = true; }
function save() { Object.assign(s, { words: draft.value, found: [], seed: s.seed + 1 }); editing.value = false; }

function printIt() {
  const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const rows = puzzle.value.grid.map((r) => '<tr>' + r.map((ch) => `<td>${ch}</td>`).join('') + '</tr>').join('');
  const words = puzzle.value.placed.map((p) => `<li>${esc((p.label || p.word).toLowerCase())}</li>`).sort().join('');
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(t('widgets.wordSearch.title'))}</title><style>body{font-family:sans-serif;margin:20mm}table{border-collapse:collapse;margin:0 auto 18px}td{width:9mm;height:9mm;text-align:center;font-size:18px;font-weight:700;border:1px solid #ccc}ul{columns:3;font-size:16px}</style><h1>${esc(t('widgets.wordSearch.title'))}</h1><table>${rows}</table><ul>${words}</ul>`);
  win.document.close();
  win.print();
}
</script>

<template>
  <div ref="root" class="ws">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.wordSearch.wordsLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.wordSearch.save') }}</button></div>
    </template>
    <template v-else>
      <div class="bar">
        <select v-model="s.level" class="w-input" :aria-label="t('widgets.wordSearch.level')" @change="s.found = []"><option v-for="l in ['easy', 'medium', 'hard']" :key="l" :value="l">{{ t('widgets.wordSearch.levels.' + l) }}</option></select>
        <label class="field">{{ t('widgets.wordSearch.size') }}
          <select v-model.number="s.size" class="w-input" :aria-label="t('widgets.wordSearch.size')" @change="s.found = []"><option v-for="n in [8, 10, 12, 15]" :key="n" :value="n">{{ n }} × {{ n }}</option></select>
        </label>
        <button class="w-btn" @click="newPuzzle">{{ t('widgets.wordSearch.newPuzzle') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.wordSearch.edit') }}</button>
        <button class="w-btn" @click="printIt">{{ t('widgets.wordSearch.print') }}</button>
      </div>
      <div class="body">
        <div class="grid" role="group" :aria-label="t('widgets.wordSearch.title')" :style="{ gridTemplateColumns: `repeat(${puzzle.size}, 1fr)` }">
          <template v-for="(row, r) in puzzle.grid" :key="r">
            <button v-for="(ch, c) in row" :key="c" class="cell" :class="{ found: foundCells.has(`${r},${c}`), start: start && start[0] === r && start[1] === c }"
              :aria-label="t('widgets.wordSearch.letter', { r: r + 1, c: c + 1, letter: ch })" @click="tap(r, c)">{{ ch }}</button>
          </template>
        </div>
        <ul class="list">
          <li v-for="p in puzzle.placed" :key="p.word" :class="{ found: s.found.includes(p.word) }">{{ (p.label || p.word).toLowerCase() }}</li>
        </ul>
      </div>
      <div class="w-muted status" aria-live="polite">
        {{ s.found.length === puzzle.placed.length && puzzle.placed.length ? t('widgets.wordSearch.allFound') : t('widgets.wordSearch.found', { n: s.found.length, total: puzzle.placed.length }) }}
        <span v-if="puzzle.skipped.length"> · {{ t('widgets.wordSearch.skipped', { words: puzzle.skipped.join(', ').toLowerCase() }) }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ws { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3cqmin, 17px)/1 var(--font); color: var(--muted); }
.body { flex: 1; min-height: 0; display: flex; gap: 2cqmin; }
.grid { flex: none; height: 100%; aspect-ratio: 1; max-width: 72%; display: grid; gap: .3cqmin; }
.cell { display: grid; place-items: center; padding: 0; border: none; border-radius: .6cqmin; background: var(--surface); font: 800 clamp(9px, 4.2cqmin, 32px)/1 var(--font-head); color: var(--ink); }
.cell.found { background: #FFE58A; }
.cell.start { background: var(--signal); color: #fff; }
.list { list-style: none; flex: 1; min-width: 0; overflow: auto; display: flex; flex-direction: column; gap: .4em; font: 700 clamp(10px, 3.8cqmin, 24px)/1.2 var(--font); }
.list li.found { text-decoration: line-through; color: var(--muted); }
.status { flex: none; }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
