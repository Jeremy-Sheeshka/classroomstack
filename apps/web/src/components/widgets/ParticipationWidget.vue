<script setup>
// Invitations live only in this view. The teacher explicitly records an observed contribution.
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { fairPool, tallyRows, trimHistory } from '../../kit/data/participation.js';
import { csv, download } from '../../data/classroom.js';
import { playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';
import { savedClassLists } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import DailyTaskChecks from './parts/DailyTaskChecks.vue';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { counts: {}, day: null, showCounts: false, history: {}, last: null, onlyNotYet: false, rosterMode: 'auto', listId: '', seatCount: 24, dailyTasksOpen: false });
const roster = useClassList(props);
const namesMode = computed(() => s.rosterMode === 'names' || (s.rosterMode === 'auto' && !!roster.all.value.length));
const lists = useLive(() => namesMode.value ? savedClassLists() : [], ['classLists']);
function refreshLists() { if (namesMode.value) lists.refresh(); }
onMounted(() => window.addEventListener('focus', refreshLists));
onUnmounted(() => window.removeEventListener('focus', refreshLists));
const choices = computed(() => (lists.value.value || []).filter(list => list.id !== roster.info.value.list?.id && list.students.length));
watch([namesMode, roster.loading], async ([usingNames, loadingRoster]) => {
  if (!usingNames || loadingRoster) return;
  await lists.refresh();
  if (namesMode.value && !s.listId && !roster.all.value.length && choices.value.length === 1) {
    s.listId = choices.value[0].id;
  }
});
const named = computed(() => {
  if (!s.listId || s.listId === roster.info.value.list?.id) return roster.all.value;
  return choices.value.find(list => list.id === s.listId)?.students || [];
});
const seats = n => Array.from({ length: n }, (_, i) => ({ id: 'seat:' + (i + 1), name: t('widgets.participation.seat', { n: i + 1 }) }));
const seatCount = computed(() => Math.max(1, Math.min(100, Math.round(s.seatCount))));
const students = computed(() => namesMode.value ? named.value.filter(p => !p.hidden) : seats(seatCount.value));
function setSeats(event) {
  const n = event.target.valueAsNumber;
  if (Number.isFinite(n)) s.seatCount = Math.max(1, Math.min(100, Math.round(n)));
  event.target.value = seatCount.value;
}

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

const count = (id) => s.counts[id] || 0;
const turned = computed(() => students.value.filter((p) => count(p.id) > 0).length);
const shown = computed(() => (s.onlyNotYet ? students.value.filter((p) => !count(p.id)) : students.value));
const undoStack = ref([]);
const picked = ref(null);
const passed = ref([]);
const available = computed(() => students.value.filter((p) => !passed.value.includes(p.id)));
const invited = computed(() => students.value.find((p) => p.id === picked.value));
function clearInvitations() {
  picked.value = null;
  passed.value = [];
}
watch([namesMode, () => s.listId, seatCount], () => { clearInvitations(); undoStack.value = []; });
watch(day, (date) => {
  if (s.day !== date) {
    bank();
    clearInvitations();
    undoStack.value = [];
    s.day = date;
  }
}, { immediate: true });
function tally(id, d = 1) {
  const n = Math.max(0, count(id) + d);
  s.counts = { ...s.counts, [id]: n };
  if (d > 0) undoStack.value.push(id);
}
function tap(p) {
  if (!p) return;
  tally(p.id);
  s.last = p.id;
  if (picked.value === p.id) picked.value = null;
  passed.value = passed.value.filter((id) => id !== p.id);
  playSound('pop', { volume: 0.5 });
}
function undo() { const id = undoStack.value.pop(); if (id) tally(id, -1); }
function next() {
  const pool = fairPool(available.value, s.counts, s.last);
  if (pool.length) picked.value = pool[Math.floor(Math.random() * pool.length)].id;
}
function pass() {
  if (invited.value) passed.value.push(invited.value.id);
  picked.value = null;
}
function newLesson() { bank(); undoStack.value = []; clearInvitations(); }
function exportCsv() {
  const label = t('widgets.participation.csvHeader', { measure: t('widgets.participation.title'), legend: t('widgets.participation.legend') });
  const recordedSeats = Object.keys(Object.assign({}, ...Object.values(s.history), s.counts))
    .filter(id => /^seat:\d+$/.test(id)).map(id => Math.min(100, Number(id.slice(5))));
  const people = namesMode.value ? named.value : seats(Math.max(seatCount.value, ...recordedSeats));
  download(`participation-${day.value}.csv`, csv(tallyRows(people, day.value, s.counts, s.history, label)));
}
</script>

<template>
  <div class="pt">
    <div class="pt-modes">
      <button class="w-btn" :aria-pressed="!namesMode" @click="s.rosterMode = 'seats'">{{ t('widgets.participation.numberedSeats') }}</button>
      <button class="w-btn" :aria-pressed="namesMode" @click="s.rosterMode = 'names'">{{ t('widgets.participation.namesMode') }}</button>
      <label v-if="!namesMode">{{ t('widgets.participation.seatCount') }} <input class="w-input" type="number" min="1" max="100" :value="seatCount" v-keep-typing @change="setSeats" /></label>
      <select v-else-if="choices.length || s.listId" v-model="s.listId" class="w-input" :aria-label="t('widgets.participation.savedList')">
        <option value="">{{ roster.info.value.list?.title || t('widgets.participation.localList') }}</option>
        <option v-for="list in choices" :key="list.id" :value="list.id">{{ list.title }}</option>
      </select>
      <button v-if="namesMode && !s.listId && roster.all.value.length" class="w-btn" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('settings.editStudents') }}</button>
      <button class="w-btn" :aria-pressed="s.dailyTasksOpen" @click="s.dailyTasksOpen = !s.dailyTasksOpen">{{ t('widgets.participation.dailyTasks') }}</button>
    </div>
    <template v-if="!students.length">
      <div class="w-fill">
        <div class="w-label">{{ t(choices.length ? 'widgets.participation.chooseSaved' : 'widgets.common.whoInClass') }}</div>
        <div v-if="!choices.length" class="w-muted">{{ t('widgets.participation.empty') }}</div>
        <button class="w-btn primary" @click="s.listId = ''; openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.common.addStudents') }}</button>
      </div>
    </template>
    <DailyTaskChecks v-else-if="s.dailyTasksOpen" :widget="widget" :students="students" :today="day" />
    <template v-else>
      <div class="pt-head">
        <span class="pt-title">{{ t('widgets.participation.title') }}</span>
        <span class="pt-sum" aria-live="polite">{{ t('widgets.participation.sum', { n: turned, total: students.length }) }}</span>
      </div>
      <div class="pt-names" role="group" :aria-label="t('widgets.participation.names')">
        <button v-for="p in shown" :key="p.id" class="pt-name" :class="{ had: count(p.id) > 0, picked: picked === p.id }" :aria-label="t('widgets.participation.tap', { name: p.name })" @click="tap(p)">
          <span class="pt-tick" aria-hidden="true">{{ count(p.id) > 0 ? '✓' : '' }}</span>
          <span class="pt-n">{{ p.name }}</span>
          <span v-if="s.showCounts && count(p.id)" class="pt-count">{{ count(p.id) }}</span>
        </button>
        <span v-if="!shown.length" class="w-muted">{{ t('widgets.participation.everyone') }}</span>
      </div>
      <div class="pt-invite">
        <div class="pt-invite-text" role="status">{{ invited ? t('widgets.participation.invited', { name: invited.name }) : t('widgets.participation.rule') }}</div>
        <div class="pt-invite-actions">
          <template v-if="invited">
            <button class="w-btn primary" @click="tap(invited)">{{ t('widgets.participation.record') }}</button>
            <button class="w-btn" @click="pass">{{ t('widgets.participation.pass') }}</button>
          </template>
          <button v-else-if="available.length" class="w-btn primary" @click="next">{{ t('widgets.participation.next') }}</button>
          <button v-else class="w-btn" @click="clearInvitations">{{ t('widgets.participation.restart') }}</button>
        </div>
      </div>
      <div class="w-row pt-controls">
        <button class="w-btn" :aria-pressed="s.onlyNotYet" @click="s.onlyNotYet = !s.onlyNotYet">{{ t('widgets.participation.notYet') }}</button>
        <button class="w-btn" :disabled="!undoStack.length" @click="undo">{{ t('widgets.participation.undo') }}</button>
        <button class="w-btn" :aria-pressed="s.showCounts" @click="s.showCounts = !s.showCounts">{{ s.showCounts ? t('widgets.participation.hideCounts') : t('widgets.participation.showCounts') }}</button>
        <button class="w-btn" @click="newLesson">{{ t('widgets.participation.newLesson') }}</button>
        <button class="w-btn" :title="t('widgets.participation.downloadHelp')" @click="exportCsv">{{ t('widgets.participation.download') }}</button>
      </div>
      <p class="pt-legend">{{ t('widgets.participation.legend') }}</p>
    </template>
  </div>
</template>

<style scoped>
.pt-modes { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pt-modes .w-input { max-width: 100%; }
.pt-modes input { width: 4.5em; }
.pt-modes [aria-pressed=true] { background: var(--signal-soft); color: var(--signal-ink); }
.pt { width: 100%; height: 100%; display: flex; flex-direction: column; gap: clamp(6px, 1.5cqmin, 12px); padding: clamp(8px, 2.5cqmin, 22px); overflow-y: auto; }
.pt .w-btn, .pt .w-input { font-size: clamp(12px, 3.3cqmin, 19px); }
.pt-controls { gap: clamp(4px, 1.2cqmin, 10px); }
.pt-head { display: flex; align-items: baseline; justify-content: space-between; gap: 3cqmin; flex-wrap: wrap; }
.pt-title { font: 800 clamp(12px, 5.6cqmin, 36px)/1.1 var(--font-head); }
.pt-sum { font-size: clamp(10px, 3.8cqmin, 20px); color: var(--muted); font-weight: 600; }
.pt-invite { display: flex; align-items: center; justify-content: space-between; gap: 1.5cqmin 3cqmin; flex-wrap: wrap; background: var(--signal-soft); padding: 2cqmin 2.5cqmin; border-radius: 2.5cqmin; }
.pt-invite-text { flex: 1 1 13em; color: var(--ink); font: 650 clamp(11px, 3.6cqmin, 22px)/1.25 var(--font); }
.pt-invite-actions { display: flex; flex-wrap: wrap; gap: 1.4cqmin; }
.pt-names { flex: 1; min-height: 52px; overflow: auto; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 1.6cqmin; }
.pt-name { display: inline-flex; align-items: center; gap: .4em; padding: .45em .8em; border-radius: 999px; border: 2px solid var(--line-strong); background: var(--surface); font: 700 clamp(11px, 4.6cqmin, 30px)/1.1 var(--font); color: var(--ink); touch-action: manipulation; }
.pt-name.had { border-color: var(--green-ink); background: var(--green-soft); }
.pt-name.picked { border-color: var(--signal); box-shadow: 0 0 0 3px var(--signal-soft); }
.pt-tick { width: .9em; color: var(--green-ink); }
.pt-count { min-width: 1.5em; padding: 0 .35em; border-radius: 999px; background: var(--green-ink); color: #fff; font-size: .8em; text-align: center; }
.pt-controls { justify-content: flex-start; flex: none; }
.pt-legend { margin: 0; color: var(--muted); font-size: clamp(13px, 4cqmin, 20px); line-height: 1.25; }
</style>
