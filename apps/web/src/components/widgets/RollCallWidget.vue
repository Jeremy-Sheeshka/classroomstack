<script setup>
// Roll call: students tap their own name as they come in. The count says who's here; "Who's not
// here yet?" lists the rest for the teacher. Starts fresh each day; each day is kept (60 days) for
// attendance.
import { ref, computed, onMounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { day: '', present: {}, history: [] }); // present: student id -> 'HH:MM'
const roster = useClassList(props);
const showMissing = ref(false);

function archive() {
  if (!s.day || !Object.keys(s.present).length) return;
  s.history = [...s.history.filter((h) => h.day !== s.day), { day: s.day, present: Object.keys(s.present) }].slice(-60);
}
onMounted(() => { if (s.day && s.day !== today()) { archive(); s.present = {}; } s.day = today(); });

const people = computed(() => [...roster.present.value].sort((a, b) => a.name.localeCompare(b.name, currentLocale())));
const hereCount = computed(() => people.value.filter((p) => s.present[p.id]).length);
const missing = computed(() => people.value.filter((p) => !s.present[p.id]));
function tap(p) {
  s.day = today();
  const next = { ...s.present };
  if (next[p.id]) delete next[p.id];
  else { next[p.id] = new Date().toTimeString().slice(0, 5); playSound('pop', { volume: 0.5 }); }
  s.present = next;
}
function startAgain() { archive(); s.present = {}; }
</script>

<template>
  <div class="rc w-fill">
    <template v-if="!people.length">
      <div class="w-label">{{ t('widgets.rollCall.title') }}</div>
      <div class="w-muted">{{ t('widgets.rollCall.noStudents') }}</div>
      <button class="w-btn primary" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.rollCall.addStudents') }}</button>
    </template>
    <template v-else>
      <div class="head">
        <span class="w-label">{{ t('widgets.rollCall.title') }}</span>
        <span class="count" aria-live="polite">{{ t('widgets.rollCall.here', { n: hereCount, total: people.length }) }}</span>
      </div>
      <div v-if="showMissing" class="missing">
        <strong>{{ t('widgets.rollCall.missing') }}:</strong>
        <span v-if="!missing.length">{{ t('widgets.rollCall.everyone') }}</span>
        <span v-else>{{ missing.map((p) => p.name).join(', ') }}</span>
      </div>
      <div class="names">
        <button v-for="p in people" :key="p.id" class="name" :class="{ in: s.present[p.id] }" :aria-pressed="!!s.present[p.id]"
          :aria-label="s.present[p.id] ? t('widgets.rollCall.arrived', { name: p.name, time: s.present[p.id] }) : p.name" @click="tap(p)">
          <span class="tick" aria-hidden="true">{{ s.present[p.id] ? '✓' : '' }}</span>{{ p.name }}
        </button>
      </div>
      <div class="w-row">
        <button class="w-btn" @click="showMissing = !showMissing">{{ showMissing ? t('widgets.rollCall.hideMissing') : t('widgets.rollCall.showMissing') }}</button>
        <button class="w-btn" :disabled="!hereCount" @click="startAgain">{{ t('widgets.rollCall.reset') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.rc { justify-content: flex-start; align-items: stretch; text-align: left; }
.head { display: flex; align-items: baseline; justify-content: space-between; gap: 2cqmin; flex-wrap: wrap; }
.count { font: 800 clamp(12px, 5.4cqmin, 32px)/1 var(--font-head); color: var(--signal-ink); }
.missing { font-size: clamp(11px, 4cqmin, 22px); background: var(--cloud); border-radius: 1cqmin; padding: .5em .7em; }
.names { flex: 1; min-height: 0; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(max(100px, 24cqmin), 1fr)); gap: 1.4cqmin; align-content: start; }
.name { display: flex; align-items: center; gap: .4em; text-align: left; padding: .55em .65em; border-radius: .6em; border: 1px solid var(--line); background: var(--surface); font: 700 clamp(11px, 4.4cqmin, 26px)/1.2 var(--font); color: var(--ink); }
.name.in { background: var(--green-soft); border-color: var(--green); color: var(--green-ink); }
.tick { width: 1.1em; height: 1.1em; border-radius: 50%; border: 2px solid currentColor; display: grid; place-items: center; font-size: .8em; flex: none; }
</style>
