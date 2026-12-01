<script setup>
// Participation tracker: tap a name when a student shares. Names with a turn get a tick; the counts
// themselves stay off the board unless the teacher shows them. "Who's next?" picks fairly, from those
// with the fewest turns. A new day (or New lesson) starts fresh; the tallies can be downloaded.
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { fairPool, tallyRows, trimHistory } from '../../kit/data/participation.js';
import { csv, download } from '../../data/classroom.js';
import { playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { counts: {}, day: null, showCounts: false, history: {}, last: null, onlyNotYet: false });
const roster = useClassList(props);
const students = computed(() => roster.present.value.map((p) => ({ id: p.id, name: p.name })));

// a new day: yesterday's tallies go into the history
const day = ref(today());
const dayTimer = setInterval(() => { day.value = today(); }, 60000);
onUnmounted(() => clearInterval(dayTimer));
function bank() {
  if (s.day && Object.keys(s.counts).length) {
    const before = s.history[s.day] || {};
    const merged = { ...before };
    for (const [id, n] of Object.entries(s.counts)) merged[id] = (merged[id] || 0) + n;
    s.history = trimHistory({ ...s.history, [s.day]: merged });
  }
  s.counts = {};
  s.last = null;
}
watch(day, (d) => { if (s.day !== d) { bank(); s.day = d; } }, { immediate: true });

const count = (id) => s.counts[id] || 0;
const turned = computed(() => students.value.filter((p) => count(p.id) > 0).length);
const shown = computed(() => (s.onlyNotYet ? students.value.filter((p) => !count(p.id)) : students.value));
const undoStack = ref([]);
const picked = ref(null);
let pickTimer = null;
function tally(id, d = 1) {
  const n = Math.max(0, count(id) + d);
  s.counts = { ...s.counts, [id]: n };
  if (d > 0) undoStack.value.push(id);
}
function tap(p) { tally(p.id); playSound('pop', { volume: 0.5 }); }
function undo() { const id = undoStack.value.pop(); if (id) tally(id, -1); }
function next() {
  const pool = fairPool(students.value, s.counts, s.last);
  if (!pool.length) return;
  const p = pool[Math.floor(Math.random() * pool.length)];
  s.last = p.id;
  tally(p.id);
  picked.value = p.id;
  playSound('chime', { volume: 0.5 });
  clearTimeout(pickTimer);
  pickTimer = setTimeout(() => { picked.value = null; }, 4000);
}
onUnmounted(() => clearTimeout(pickTimer));
function newLesson() { bank(); undoStack.value = []; picked.value = null; }
function exportCsv() {
  download(`participation-${day.value}.csv`, csv(tallyRows(students.value, day.value, s.counts, s.history)));
}
const pickedName = computed(() => (students.value.find((p) => p.id === picked.value) || {}).name || '');
</script>

<template>
  <div class="pt">
    <template v-if="!students.length">
      <div class="w-fill">
        <div class="w-label">{{ t('widgets.common.whoInClass') }}</div>
        <div class="w-muted">{{ t('widgets.participation.empty') }}</div>
        <button class="w-btn primary" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.common.addStudents') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="pt-head">
        <span class="pt-title">{{ t('widgets.participation.title') }}</span>
        <span class="pt-sum" aria-live="polite">{{ t('widgets.participation.sum', { n: turned, total: students.length }) }}</span>
      </div>
      <div v-if="pickedName" class="pt-picked" role="status">{{ pickedName }}</div>
      <div class="pt-names" role="group" :aria-label="t('widgets.participation.names')">
        <button v-for="p in shown" :key="p.id" class="pt-name" :class="{ had: count(p.id) > 0, picked: picked === p.id }" :aria-label="t('widgets.participation.tap', { name: p.name })" @click="tap(p)">
          <span class="pt-tick" aria-hidden="true">{{ count(p.id) > 0 ? '✓' : '' }}</span>
          <span class="pt-n">{{ p.name }}</span>
          <span v-if="s.showCounts && count(p.id)" class="pt-count">{{ count(p.id) }}</span>
        </button>
        <span v-if="!shown.length" class="w-muted">{{ t('widgets.participation.everyone') }}</span>
      </div>
      <div class="w-row pt-controls">
        <button class="w-btn primary" @click="next">{{ t('widgets.participation.next') }}</button>
        <button class="w-btn" :aria-pressed="s.onlyNotYet" @click="s.onlyNotYet = !s.onlyNotYet">{{ t('widgets.participation.notYet') }}</button>
        <button class="w-btn" :disabled="!undoStack.length" @click="undo">{{ t('widgets.participation.undo') }}</button>
        <button class="w-btn" :aria-pressed="s.showCounts" @click="s.showCounts = !s.showCounts">{{ s.showCounts ? t('widgets.participation.hideCounts') : t('widgets.participation.showCounts') }}</button>
        <button class="w-btn" @click="newLesson">{{ t('widgets.participation.newLesson') }}</button>
        <button class="w-btn" :title="t('widgets.participation.downloadHelp')" @click="exportCsv">{{ t('widgets.participation.download') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.pt { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3.5cqmin 4cqmin; }
.pt-head { display: flex; align-items: baseline; justify-content: space-between; gap: 3cqmin; flex-wrap: wrap; }
.pt-title { font: 800 clamp(12px, 5.6cqmin, 36px)/1.1 var(--font-head); }
.pt-sum { font-size: clamp(10px, 3.8cqmin, 20px); color: var(--muted); font-weight: 600; }
.pt-picked { align-self: center; font: 800 clamp(16px, 9cqmin, 72px)/1.1 var(--font-head); color: var(--signal-ink); background: var(--signal-soft); border-radius: 2.5cqmin; padding: 1cqmin 4cqmin; }
.pt-names { flex: 1; min-height: 0; overflow: auto; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 1.6cqmin; }
.pt-name { display: inline-flex; align-items: center; gap: .4em; padding: .45em .8em; border-radius: 999px; border: 2px solid var(--line-strong); background: var(--surface); font: 700 clamp(11px, 4.6cqmin, 30px)/1.1 var(--font); color: var(--ink); touch-action: manipulation; }
.pt-name.had { border-color: var(--green-ink); background: var(--green-soft); }
.pt-name.picked { border-color: var(--signal); box-shadow: 0 0 0 3px var(--signal-soft); }
.pt-tick { width: .9em; color: var(--green-ink); }
.pt-count { min-width: 1.5em; padding: 0 .35em; border-radius: 999px; background: var(--green-ink); color: #fff; font-size: .8em; text-align: center; }
.pt-controls { justify-content: flex-start; flex: none; }
</style>
