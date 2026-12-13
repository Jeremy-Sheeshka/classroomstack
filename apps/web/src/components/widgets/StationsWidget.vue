<script setup>
// Station rotation: groups from the class list, one per station, and a timer for each rotation. When
// time is up it chimes; "Next rotation" moves every group along (or let it move by itself).
import { ref, computed, watch, onUnmounted } from 'vue';
import { makeGroups } from '@classroomstack/core';
import { lines } from '../../kit/lines.js';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { useCountdown, formatMs } from '../../kit/countdown.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { stations: tl('widgets.stations.stationsDefault'), groups: [], rotation: 0, durationMs: 15 * 60000, endsAt: null, remainingMs: null, sound: 'chime', autoNext: false, numbered: false });
const roster = useClassList(props);
const cd = useCountdown(s);
const COLOURS = ['#2B5CE6', '#12A05A', '#E8611B', '#8A3FE0', '#E13A8A', '#0E9E9A', '#E0A106', '#5B4BE0'];

const byId = computed(() => Object.fromEntries(roster.present.value.map((p) => [p.id, p.name])));
const groups = computed(() => s.numbered ? s.stations.map(() => []) : s.groups.map((ids) => ids.map((id) => byId.value[id]).filter(Boolean)));
const n = computed(() => s.stations.length);
const done = computed(() => s.rotation >= n.value);
/** Which group is at a station this rotation: groups move one station along each time. */
const groupAt = (station) => ((station - (s.rotation % n.value)) + n.value) % n.value;

function numbered() {
  Object.assign(s, { numbered: true, groups: [], rotation: 0, endsAt: null, remainingMs: null });
}
function make() {
  const g = makeGroups(roster.present.value, { count: n.value });
  Object.assign(s, { numbered: false, groups: g.map((grp) => grp.map((p) => p.id)), rotation: 0, endsAt: null, remainingMs: null });
}
function next() { s.rotation = s.rotation + 1; cd.reset(); if (s.rotation < n.value) cd.start(); }
let advancing;
watch(() => cd.finished.value, (f) => {
  clearTimeout(advancing);
  if (f && s.autoNext && !done.value) advancing = setTimeout(next, 1500);
});
onUnmounted(() => clearTimeout(advancing));

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.stations.join('\n'); editing.value = true; }
function save() { const st = lines(draft.value, { max: 8 }); if (st.length >= 2) Object.assign(s, { stations: st, groups: [], rotation: 0 }); editing.value = false; }
</script>

<template>
  <div class="st">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.stations.stationsLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.stations.saveStations') }}</button></div>
    </template>
    <div v-else-if="!s.numbered && !roster.present.value.length" class="w-fill">
      <div class="w-muted">{{ t('widgets.stations.noStudents') }}</div>
      <button class="w-btn primary" @click="numbered">{{ t('desk.numbered') }}</button>
      <button class="w-btn" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.stations.addStudents') }}</button>
    </div>
    <template v-else>
      <div class="top">
        <div class="clock" :class="{ over: cd.finished.value }" role="timer" :aria-label="t('widgets.stations.timeLeft', { time: formatMs(cd.leftMs.value) })">{{ formatMs(Math.max(0, cd.leftMs.value)) }}</div>
        <div class="round w-muted">{{ done ? t('widgets.stations.done') : t('widgets.stations.rotation', { n: s.rotation + 1, total: n }) }}</div>
        <div class="w-row">
          <button v-if="!groups.length" class="w-btn primary" @click="make">{{ t('widgets.stations.makeGroups') }}</button>
          <template v-else>
            <button v-if="!done" class="w-btn primary" @click="cd.toggle()">{{ cd.running.value ? t('widgets.stations.pause') : t('widgets.stations.start') }}</button>
            <button class="w-btn" :disabled="done" @click="next">{{ t('widgets.stations.next') }} ›</button>
            <button v-if="s.numbered" class="w-btn" @click="numbered">{{ t('desk.restart') }}</button>
            <button v-if="roster.present.value.length" class="w-btn" @click="make">{{ t('widgets.stations.remix') }}</button>
          </template>
          <button class="w-btn" @click="edit">{{ t('widgets.stations.editStations') }}</button>
        </div>
      </div>
      <div class="cols" :style="{ gridTemplateColumns: `repeat(${n}, 1fr)` }">
        <section v-for="(name, i) in s.stations" :key="i" class="col">
          <h4>{{ name }}</h4>
          <div v-if="groups.length && !done" class="grp" :style="{ '--c': COLOURS[groupAt(i) % COLOURS.length] }">
            <strong>{{ t('widgets.stations.group', { n: groupAt(i) + 1 }) }}</strong>
            <span v-for="m in groups[groupAt(i)] || []" :key="m">{{ m }}</span>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.st { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 2cqmin; }
.top { display: flex; align-items: center; gap: 2.4cqmin; flex-wrap: wrap; flex: none; }
.clock { font: 800 clamp(20px, 12cqmin, 110px)/1 var(--font-head); font-variant-numeric: tabular-nums; color: var(--ink); }
.clock.over { color: var(--red-ink, #B42318); }
.round { flex: 1; }
.top .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
.cols { flex: 1; min-height: 0; display: grid; gap: 1.2cqmin; }
.col { display: flex; flex-direction: column; gap: 1cqmin; min-width: 0; background: var(--cloud); border-radius: 1.2cqmin; padding: 1.2cqmin; }
.col h4 { font: 800 clamp(11px, 4.2cqmin, 26px)/1.2 var(--font-head); color: var(--ink); }
.grp { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: .2em; border-left: .8cqmin solid var(--c); padding-left: 1.2cqmin; font: 600 clamp(10px, 3.6cqmin, 22px)/1.25 var(--font); }
.grp strong { color: color-mix(in srgb, var(--c) 80%, #000); }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
