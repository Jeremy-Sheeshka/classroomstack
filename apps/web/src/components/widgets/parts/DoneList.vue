<script setup>
// The done list: who has finished a piece of work today ("Journals", "Spelling"), by name. It is the part of the
// participation tracker the class sees: each student taps their own name on the board when they're done, the way
// they'd write it on the whiteboard, and nothing else about them shows. At the desk the teacher names the list,
// looks back at another day or downloads it. Lists are kept by day and name in the tracker's saved data.
// The desk and the board each show a done list at once (the desk's stays alive while presenting), so neither
// keeps a copy: both read the tracker's saved data and write straight to it.
import { computed, ref, watch } from 'vue';
import { plain } from '@classroomstack/core';
import { saveWidgetDataSoon } from '../../../data/widgetData.js';
import { t } from '../../../kit/i18n.js';
import { csv, download } from '../../../data/classroom.js';
import { playSound } from '../../../kit/audio.js';

const props = defineProps({
  widget: Object,
  students: { type: Array, required: true },
  today: { type: String, required: true },
  board: Boolean, // on the board: the list and its names only
});
const data = computed(() => props.widget?.data || {});
const taskChecks = computed(() => (Array.isArray(data.value.taskChecks) ? data.value.taskChecks : []));
const listTitle = computed(() => (typeof data.value.listTitle === 'string' ? data.value.listTitle : ''));
const write = (patch) => { if (props.widget) saveWidgetDataSoon(props.widget, plain(patch)); };
const date = ref(props.today);
watch(() => props.today, (next, previous) => { if (date.value === previous) date.value = next; });
const day = computed(() => (props.board ? props.today : date.value));
const lists = computed(() => taskChecks.value.filter((task) => task?.date === day.value && typeof task.title === 'string' && Array.isArray(task.done)));
const current = computed(() => lists.value.find((task) => task.title === listTitle.value) || lists.value.at(-1) || null);
const done = computed(() => new Set(current.value?.done || []));
const finished = computed(() => props.students.filter((p) => done.value.has(p.id)).length);
const heading = computed(() => current.value?.title || t('widgets.participation.whoFinished'));
const title = ref('');

function save(task, changes, extra = {}) {
  write({ taskChecks: taskChecks.value.map((item) => (item === task ? { ...task, ...changes } : item)), ...extra });
}
function toggle(person) {
  const task = current.value;
  const finishing = !done.value.has(person.id);
  if (!task) write({ taskChecks: [...taskChecks.value, { date: day.value, title: '', done: [person.id] }] });
  else save(task, { done: finishing ? [...task.done, person.id] : task.done.filter((id) => id !== person.id) });
  if (finishing) playSound('pop', { volume: 0.5 });
}
function addList() {
  const name = title.value.trim();
  if (!name || day.value > props.today) return;
  const same = lists.value.find((task) => task.title.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (same) write({ listTitle: same.title });
  else if (current.value && !current.value.title) save(current.value, { title: name }, { listTitle: name }); // names the list the class started
  else write({ taskChecks: [...taskChecks.value, { date: day.value, title: name, done: [] }], listTitle: name });
  title.value = '';
}
function exportList() {
  const { date: when, done: ids } = current.value;
  const rows = [[t('widgets.participation.taskRoster'), when + ' · ' + heading.value, t('widgets.participation.doneLegend')]];
  for (const p of props.students) rows.push([p.name, ids.includes(p.id) ? '✓' : '', '']);
  download('done-' + when + '.csv', csv(rows));
}
</script>

<template>
  <div class="done-list" :class="{ 'dl-board': board }">
    <div v-if="!board" class="dl-lists">
      <div v-if="lists.length" class="dl-chips" role="group" :aria-label="t('widgets.participation.lists')">
        <button v-for="task in lists" :key="task.title" type="button" class="w-btn" :aria-pressed="task === current" @click="write({ listTitle: task.title })">{{ task.title || t('widgets.participation.whoFinished') }}</button>
      </div>
      <form class="dl-new" @submit.prevent="addList">
        <input v-model="title" v-keep-typing class="w-input" maxlength="80" :aria-label="t('widgets.participation.listName')" :placeholder="t('widgets.participation.listPlaceholder')" />
        <button class="w-btn" :disabled="!title.trim() || day > today">{{ t(current && !current.title ? 'widgets.participation.nameList' : 'widgets.participation.addList') }}</button>
      </form>
    </div>
    <header class="dl-head">
      <h3 class="dl-title">{{ heading }}</h3>
      <p class="dl-sum" role="status">{{ t('widgets.participation.doneSum', { n: finished, total: students.length }) }}</p>
    </header>
    <ul class="dl-names" :aria-label="t('widgets.participation.tapYourName')">
      <li v-for="p in students" :key="p.id">
        <button type="button" class="dl-name" :aria-pressed="done.has(p.id)" @click="toggle(p)">
          <svg class="dl-box" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M7.2 12.6l3.1 3.1 6.5-6.6" /></svg>
          <span class="dl-n">{{ p.name }}</span>
        </button>
      </li>
    </ul>
    <div v-if="!board" class="dl-foot">
      <label class="dl-day">{{ t('widgets.participation.taskDate') }} <input v-model="date" class="w-input" type="date" :max="today" required /></label>
      <button class="w-btn" :disabled="!current" @click="exportList">{{ t('widgets.participation.taskExport') }}</button>
    </div>
  </div>
</template>

<style scoped>
.done-list { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: clamp(6px, 1.6cqmin, 14px); }
.done-list.dl-board { width: 100%; height: 100%; padding: clamp(10px, 3cqmin, 30px); background: var(--surface); }
.dl-lists { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
/* the teacher's controls stay quieter than the list the class reads */
.dl-lists .w-btn, .dl-lists .w-input, .dl-foot .w-btn, .dl-foot .w-input, .dl-foot label { font-size: clamp(11px, 3.1cqmin, 18px); }
.dl-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.dl-chips [aria-pressed=true] { background: var(--green-soft); border-color: var(--green-ink); color: var(--green-ink); }
.dl-new { flex: 1 1 17em; min-width: 0; display: flex; gap: 6px; }
.dl-new .w-input { flex: 1; min-width: 0; }
.dl-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 4cqmin; }
.dl-title { margin: 0; font: 800 clamp(16px, 6.4cqmin, 56px)/1.1 var(--font-head); letter-spacing: -.01em; overflow-wrap: anywhere; }
.dl-sum { margin: 0; color: var(--muted); font: 650 clamp(12px, 3.8cqmin, 28px)/1.2 var(--font); font-variant-numeric: tabular-nums; }
/* names run down the first column, then the next, like a list written on the whiteboard */
.dl-names { flex: 1; min-height: 0; overflow-y: auto; list-style: none; margin: 0; padding: 0 2px 0 0; columns: 8em auto; column-gap: clamp(6px, 1.5cqmin, 16px); font-size: clamp(12px, 4.1cqmin, 32px); }
.dl-names li { break-inside: avoid; padding-bottom: clamp(4px, 1cqmin, 10px); }
.dl-name { width: 100%; display: flex; align-items: center; gap: .45em; padding: .3em .55em; border: 2px solid var(--line-strong); border-radius: .5em; background: var(--surface); color: var(--ink); font: 700 1em/1.15 var(--font); text-align: left; touch-action: manipulation; transition: background-color .15s, border-color .15s; }
.dl-name:hover { background: var(--cloud); }
.dl-name[aria-pressed=true] { background: var(--green-soft); border-color: var(--green-ink); }
.dl-name:focus-visible { outline: 3px solid var(--signal); outline-offset: 2px; }
.dl-n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dl-box { flex: none; width: 1.1em; height: 1.1em; }
.dl-box circle { fill: var(--surface); stroke: rgba(17, 17, 17, .32); stroke-width: 2.2; transition: fill .15s, stroke .15s; }
.dl-box path { fill: none; stroke: #fff; stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; opacity: 0; }
[aria-pressed=true] .dl-box circle { fill: var(--green-ink); stroke: var(--green-ink); }
[aria-pressed=true] .dl-box path { opacity: 1; }
.dl-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.dl-day { display: flex; align-items: center; gap: 6px; }
@media (prefers-reduced-motion: reduce) { .dl-name, .dl-box circle { transition: none; } }
</style>
