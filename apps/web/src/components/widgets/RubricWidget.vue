<script setup>
// Rubric: criteria down the side, levels across the top (BC's proficiency scale to start), what each
// level looks like in the boxes. Tap a box to mark where a piece of work is, for each criterion. Edit it
// as text: the levels on the first line, then a criterion on each line, its parts separated by |.
import { ref } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const split = (line) => line.split('|').map((x) => x.trim());
const sampleRows = tl('widgets.rubric.sampleRows').map((line) => { const [name, ...cells] = split(line); return { name, cells }; });
const s = useWidgetState(props, { title: t('widgets.rubric.sampleTitle'), levels: tl('widgets.rubric.levels'), rows: sampleRows, marked: {} });

function mark(r, l) { const m = { ...s.marked }; if (m[r] === l) delete m[r]; else m[r] = l; s.marked = m; }

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = [s.title, s.levels.join(' | '), ...s.rows.map((r) => [r.name, ...r.cells].join(' | '))].join('\n'); editing.value = true; }
function save() {
  const lines = draft.value.split('\n').map((x) => x.trim()).filter(Boolean);
  const levels = split(lines[1] || '').filter(Boolean).slice(0, 6);
  Object.assign(s, {
    title: (lines[0] || '').slice(0, 120),
    levels: levels.length ? levels : s.levels,
    rows: lines.slice(2, 10).map((line) => { const [name, ...cells] = split(line); return { name: name.slice(0, 60), cells: cells.slice(0, 6).map((c) => c.slice(0, 200)) }; }),
    marked: {},
  });
  editing.value = false;
}
</script>

<template>
  <div class="rb">
    <template v-if="editing">
      <p class="w-muted">{{ t('widgets.rubric.help') }}</p>
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.rubric.editLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="title">{{ s.title }}</div>
      <div class="scroll">
        <table class="grid" :aria-label="s.title">
          <thead><tr><th></th><th v-for="(l, i) in s.levels" :key="i" scope="col">{{ l }}</th></tr></thead>
          <tbody>
            <tr v-for="(r, ri) in s.rows" :key="ri">
              <th scope="row">{{ r.name }}</th>
              <td v-for="(l, li) in s.levels" :key="li">
                <button class="cell" :class="{ on: s.marked[ri] === li }" :aria-pressed="s.marked[ri] === li" :aria-label="t('widgets.rubric.cell', { criterion: r.name, level: l, text: r.cells[li] || '' })" @click="mark(ri, li)">{{ r.cells[li] || '' }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="w-row foot">
        <button class="w-btn" :disabled="!Object.keys(s.marked).length" @click="s.marked = {}">{{ t('widgets.rubric.clear') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.rubric.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.rb { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.title { flex: none; font: 800 clamp(12px, 4.6cqmin, 34px)/1.2 var(--font-head); text-align: center; }
.scroll { flex: 1; min-height: 0; overflow: auto; }
.grid { width: 100%; height: 100%; border-collapse: separate; border-spacing: .6cqmin; table-layout: fixed; }
.grid th { font: 800 clamp(9px, 3cqmin, 20px)/1.15 var(--font-head); padding: .4em; background: var(--cloud); border-radius: .8cqmin; }
.grid thead th:first-child { background: none; }
.grid th[scope='row'] { text-align: left; width: 18%; }
.grid td { padding: 0; }
.cell { width: 100%; height: 100%; min-height: 3.2em; padding: .45em; border-radius: .8cqmin; border: 1px solid var(--line-strong); background: var(--surface); text-align: left; font: 600 clamp(8px, 2.6cqmin, 18px)/1.25 var(--font); color: var(--ink); }
.cell:hover { background: var(--cloud); }
.cell.on { background: #FFE58A; border-color: #E0A106; box-shadow: inset 0 0 0 2px #E0A106; }
.foot { flex: none; justify-content: flex-start; }
.foot .w-btn { font-size: clamp(10px, 3.2cqmin, 18px); }
.edit { flex: 1; min-height: 0; resize: none; font-size: clamp(11px, 3.4cqmin, 18px); }
</style>
