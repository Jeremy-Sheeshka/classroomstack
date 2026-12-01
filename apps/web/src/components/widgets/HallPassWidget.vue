<script setup>
// Hall pass: tap a name when a student leaves the room (to the washroom, for water, to the office or the
// library) and they show as out, with how long they've been gone; tap Back when they return. One out at
// a time, or two or three. Today's passes can be shown (they stay on this computer; a new day starts
// fresh).
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { out: [], max: 1, place: 'washroom', day: null, counts: {}, showCounts: false });
const roster = useClassList(props);
const students = computed(() => roster.present.value.map((p) => ({ id: p.id, name: p.name })));
const PLACES = { washroom: '🚻', water: '💧', office: '🏫', library: '📚' };

const now = ref(Date.now());
const tick = setInterval(() => { now.value = Date.now(); }, 1000);
onUnmounted(() => clearInterval(tick));
watch(() => today(new Date(now.value)), (d) => { if (s.day !== d) Object.assign(s, { day: d, counts: {}, out: [] }); }, { immediate: true });

const outIds = computed(() => new Set(s.out.map((o) => o.id)));
const full = computed(() => s.out.length >= s.max);
const nameOf = (id) => (students.value.find((p) => p.id === id) || {}).name || '?';
const since = (o) => { const sec = Math.max(0, Math.floor((now.value - o.since) / 1000)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const long = (o) => now.value - o.since > 10 * 60000; // ten minutes: worth a look

function leave(p) {
  if (outIds.value.has(p.id) || full.value) return;
  s.out = [...s.out, { id: p.id, place: s.place, since: Date.now() }];
  s.counts = { ...s.counts, [p.id]: (s.counts[p.id] || 0) + 1 };
  playSound('pop', { volume: 0.4 });
}
function back(id) { s.out = s.out.filter((o) => o.id !== id); }
</script>

<template>
  <div class="hp">
    <template v-if="!students.length">
      <div class="w-fill">
        <div class="w-label">{{ t('widgets.common.whoInClass') }}</div>
        <div class="w-muted">{{ t('widgets.hallPass.empty') }}</div>
        <button class="w-btn primary" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.common.addStudents') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="bar">
        <span class="w-muted">{{ t('widgets.hallPass.goingTo') }}</span>
        <button v-for="(e, k) in PLACES" :key="k" class="w-btn" :class="{ primary: s.place === k }" :aria-pressed="s.place === k" @click="s.place = k">{{ e }} {{ t('widgets.hallPass.places.' + k) }}</button>
        <select v-model.number="s.max" class="w-input" :aria-label="t('widgets.hallPass.atATime')">
          <option v-for="n in [1, 2, 3]" :key="n" :value="n">{{ t('widgets.hallPass.max', { n }) }}</option>
        </select>
      </div>
      <ul v-if="s.out.length" class="out" :aria-label="t('widgets.hallPass.outNow')">
        <li v-for="o in s.out" :key="o.id" :class="{ long: long(o) }">
          <span class="who">{{ PLACES[o.place] }} {{ nameOf(o.id) }}</span>
          <span class="time" role="timer">{{ since(o) }}</span>
          <button class="w-btn primary" @click="back(o.id)">{{ t('widgets.hallPass.back') }}</button>
        </li>
      </ul>
      <p v-else class="w-muted none">{{ t('widgets.hallPass.noneOut') }}</p>
      <p v-if="full" class="w-muted wait" role="status">{{ t('widgets.hallPass.wait') }}</p>
      <div class="names" role="group" :aria-label="t('widgets.hallPass.tapToLeave')">
        <button v-for="p in students" :key="p.id" class="name" :class="{ gone: outIds.has(p.id) }" :disabled="outIds.has(p.id) || full" :aria-label="t('widgets.hallPass.leaves', { name: p.name })" @click="leave(p)">
          {{ p.name }}<small v-if="s.showCounts && s.counts[p.id]"> · {{ s.counts[p.id] }}</small>
        </button>
      </div>
      <div class="w-row foot">
        <button class="w-btn" :aria-pressed="s.showCounts" @click="s.showCounts = !s.showCounts">{{ s.showCounts ? t('widgets.hallPass.hideCounts') : t('widgets.hallPass.showCounts') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.hp { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.bar { flex: none; display: flex; flex-wrap: wrap; gap: 1cqmin; align-items: center; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 18px); }
.out { flex: none; list-style: none; display: flex; flex-direction: column; gap: 1cqmin; }
.out li { display: flex; align-items: center; gap: 2cqmin; padding: 1cqmin 2cqmin; border-radius: 1.5cqmin; background: var(--signal-soft); font: 800 clamp(13px, 5.4cqmin, 40px)/1.1 var(--font-head); }
.out li.long { background: #FDECC8; }
.who { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.time { font-variant-numeric: tabular-nums; color: var(--signal-ink); }
.out .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
.none, .wait { flex: none; font-size: clamp(10px, 3.4cqmin, 18px); }
.names { flex: 1; min-height: 0; overflow: auto; display: flex; flex-wrap: wrap; gap: 1cqmin; align-content: flex-start; }
.name { font: 700 clamp(10px, 3.6cqmin, 22px)/1.1 var(--font); padding: .45em .8em; border-radius: 999px; border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink); }
.name:hover:not(:disabled) { background: var(--cloud); }
.name:disabled { opacity: .45; }
.name.gone { text-decoration: line-through; }
.foot { flex: none; justify-content: flex-start; }
.foot .w-btn { font-size: clamp(10px, 3.2cqmin, 18px); }
</style>
