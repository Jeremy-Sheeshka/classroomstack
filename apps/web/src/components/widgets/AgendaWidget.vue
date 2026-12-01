<script setup>
// Agenda: today's plan, step by step. Tap a step to check it off; the step that's on now stands out,
// and its timer (its minutes) runs with one tap. Next checks it off and moves on, starting the next
// step's timer if one was running. Type your own steps, or fill it from today's planner.
import { ref, computed, watch, onUnmounted } from 'vue';
import { periodTimes } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { formatMs } from '../../kit/countdown.js';
import { parseStep, stepLine, plannerSteps } from '../../kit/data/agenda.js';
import { periodsOf } from '../../data/classroom.js';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, {
  title: '',
  source: 'mine', // 'mine' (typed here) or 'planner' (today's planned periods)
  steps: tl('widgets.agenda.starter'),
  done: [], // indexes checked off today
  day: null,
  current: 0,
  endsAt: null, // the current step's timer
  sound: 'chime',
});

const day = ref(today());
const now = ref(Date.now());
const tick = setInterval(() => { now.value = Date.now(); day.value = today(); }, 500);
onUnmounted(() => clearInterval(tick));
// a new day starts with nothing checked off
watch(day, (d) => { if (s.day !== d) { s.day = d; s.done = []; s.current = 0; s.endsAt = null; } }, { immediate: true });

// ---- the planner (for "from the planner"): this stack's class, this week's plan
const plan = useLive(async () => {
  if (s.source !== 'planner') return null;
  const w = props.widget;
  const stack = w ? await repo.stacks.get(w.stackId) : null;
  const cls = stack && stack.classId ? await repo.classes.get(stack.classId) : null;
  if (!cls) return { cls: null, steps: [] };
  const week = await repo.plans.forWeek(cls.id, day.value);
  const periods = periodsOf(cls);
  const titles = Object.fromEntries((await repo.stacks.list()).map((x) => [x.id, x.title]));
  const weekday = (new Date(day.value + 'T12:00:00').getDay() + 6) % 7;
  return { cls, steps: plannerSteps(periods, periodTimes(periods), week ? week.cells : {}, weekday, (id) => titles[id] || '') };
}, ['plans', 'classes', 'stacks'], () => s.source + day.value);

const steps = computed(() => (s.source === 'planner' ? (plan.value.value && plan.value.value.steps) || [] : s.steps.map(parseStep).filter((x) => x.text)));
const dayName = computed(() => new Date(day.value + 'T12:00:00').toLocaleDateString(currentLocale(), { weekday: 'long', month: 'long', day: 'numeric' }));
const isDone = (i) => s.done.includes(i);
function toggle(i) { s.done = isDone(i) ? s.done.filter((x) => x !== i) : [...s.done, i].sort((a, b) => a - b); }
const cur = computed(() => Math.min(s.current, Math.max(0, steps.value.length - 1)));

// ---- the current step's timer
const left = computed(() => (s.endsAt == null ? null : s.endsAt - now.value));
const over = computed(() => left.value != null && left.value <= 0);
let rang = null;
watch(over, (o) => { if (o && rang !== s.endsAt) { rang = s.endsAt; playSound(s.sound || 'chime'); } });
function startStep(i = cur.value) {
  const st = steps.value[i];
  s.current = i;
  s.endsAt = st && st.minutes ? Date.now() + st.minutes * 60000 : null;
}
function next() {
  const from = cur.value;
  const wasTiming = s.endsAt != null;
  if (!isDone(from)) toggle(from);
  const n = Math.min(from + 1, steps.value.length - 1);
  s.endsAt = null;
  s.current = n;
  if (wasTiming && n !== from && !isDone(n)) startStep(n);
}
const fraction = computed(() => {
  const st = steps.value[cur.value];
  if (!st || !st.minutes || s.endsAt == null) return 0;
  return Math.max(0, Math.min(1, left.value / (st.minutes * 60000)));
});

// ---- editing
const editing = ref(false);
const draft = ref('');
const draftTitle = ref('');
const draftSource = ref('mine');
function edit() {
  draft.value = s.steps.map((l) => stepLine(parseStep(l))).join('\n');
  draftTitle.value = s.title;
  draftSource.value = s.source;
  editing.value = true;
}
function save() {
  s.steps = draft.value.split('\n').map((x) => x.trim()).filter(Boolean);
  s.title = draftTitle.value.trim();
  s.source = draftSource.value;
  s.done = []; s.current = 0; s.endsAt = null;
  editing.value = false;
}
</script>

<template>
  <div class="ag">
    <template v-if="editing">
      <div class="ag-edit">
        <input v-model="draftTitle" class="w-input" :placeholder="t('widgets.agenda.titlePlaceholder')" :aria-label="t('widgets.agenda.titleLabel')" />
        <div class="w-row src" role="radiogroup" :aria-label="t('widgets.agenda.source')">
          <button class="w-btn" role="radio" :aria-checked="draftSource === 'mine'" :class="{ primary: draftSource === 'mine' }" @click="draftSource = 'mine'">{{ t('widgets.agenda.mine') }}</button>
          <button class="w-btn" role="radio" :aria-checked="draftSource === 'planner'" :class="{ primary: draftSource === 'planner' }" @click="draftSource = 'planner'">{{ t('widgets.agenda.planner') }}</button>
        </div>
        <template v-if="draftSource === 'mine'">
          <p class="w-muted">{{ t('widgets.agenda.help') }}</p>
          <textarea v-model="draft" class="w-input steps-edit" :aria-label="t('widgets.agenda.stepsLabel')"></textarea>
        </template>
        <p v-else class="w-muted">{{ t('widgets.agenda.plannerHelp') }}</p>
        <div class="w-row">
          <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
          <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="ag-head">
        <span class="ag-title">{{ s.title || t('widgets.agenda.defaultTitle') }}</span>
        <span class="ag-day">{{ dayName }}</span>
      </div>
      <ol v-if="steps.length" class="ag-list">
        <li v-for="(st, i) in steps" :key="i" :class="{ done: isDone(i), now: i === cur && !isDone(i) }">
          <button class="ag-check" role="checkbox" :aria-checked="isDone(i)" :aria-label="t('widgets.agenda.check', { step: st.text })" @click="toggle(i)"><span aria-hidden="true">{{ isDone(i) ? '✓' : '' }}</span></button>
          <span class="ag-text">{{ st.text }}</span>
          <span v-if="i === cur && s.endsAt != null" class="ag-left" :class="{ over }" role="timer">{{ over ? t('widgets.agenda.timeUp') : formatMs(left) }}</span>
          <span v-else-if="st.minutes" class="ag-min">{{ t('widgets.agenda.minutes', { n: st.minutes }) }}</span>
          <button v-if="i !== cur || s.endsAt == null" class="ag-go" :aria-label="t('widgets.agenda.startStep', { step: st.text })" @click="startStep(i)">▶</button>
          <span v-if="i === cur && s.endsAt != null" class="ag-bar" aria-hidden="true"><span :style="{ width: fraction * 100 + '%' }"></span></span>
        </li>
      </ol>
      <p v-else class="w-muted ag-empty">{{ s.source === 'planner' ? (plan.value.value && !plan.value.value.cls ? t('widgets.agenda.noClass') : t('widgets.agenda.nothingPlanned')) : t('widgets.agenda.empty') }}</p>
      <div class="w-row ag-controls">
        <button v-if="steps.length" class="w-btn primary" @click="next">{{ t('widgets.agenda.next') }} ›</button>
        <button v-if="s.endsAt != null" class="w-btn" @click="s.endsAt = null">{{ t('widgets.agenda.stopTimer') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.common.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ag { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 4cqmin 5cqmin; }
.ag-head { display: flex; align-items: baseline; justify-content: space-between; gap: 3cqmin; flex-wrap: wrap; }
.ag-title { font: 800 clamp(13px, 7cqmin, 48px)/1.1 var(--font-head); color: var(--signal-ink); }
.ag-day { font-size: clamp(10px, 3.8cqmin, 20px); color: var(--muted); font-weight: 600; }
.ag-list { flex: 1; min-height: 0; overflow: auto; list-style: none; display: flex; flex-direction: column; gap: 1.2cqmin; }
.ag-list li { position: relative; display: flex; align-items: center; gap: 2.5cqmin; padding: 1.4cqmin 2cqmin; border-radius: 2cqmin; font: 700 clamp(11px, 5.4cqmin, 38px)/1.2 var(--font-head); color: var(--ink); }
.ag-list li.now { background: var(--signal-soft); box-shadow: inset 4px 0 0 var(--signal); }
.ag-list li.done .ag-text { color: var(--muted); text-decoration: line-through; text-decoration-thickness: 2px; }
.ag-check { flex: none; width: 1.3em; height: 1.3em; border-radius: .3em; border: 2px solid var(--line-strong); background: var(--surface); display: grid; place-items: center; font-size: 1em; color: var(--green-ink); }
li.done .ag-check { border-color: var(--green-ink); background: var(--green-soft); }
.ag-text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.ag-min { flex: none; font-size: .7em; color: var(--muted); font-weight: 600; }
.ag-left { flex: none; font-size: .85em; font-variant-numeric: tabular-nums; color: var(--signal-ink); }
.ag-left.over { color: var(--red-ink); }
.ag-go { flex: none; width: 1.6em; height: 1.6em; border-radius: 50%; font-size: .6em; color: var(--signal-ink); border: 1px solid var(--line-strong); background: var(--surface); opacity: .7; }
.ag-go:hover { opacity: 1; }
.ag-bar { position: absolute; left: 2cqmin; right: 2cqmin; bottom: .5cqmin; height: .8cqmin; min-height: 3px; border-radius: 99px; background: var(--line); overflow: hidden; }
.ag-bar span { display: block; height: 100%; background: var(--signal); transition: width .5s linear; }
.ag-empty { flex: 1; display: grid; place-items: center; text-align: center; }
.ag-controls { justify-content: flex-start; }
.ag-edit { display: flex; flex-direction: column; gap: 2cqmin; height: 100%; overflow: auto; }
.src { justify-content: flex-start; }
.steps-edit { flex: 1; min-height: 6em; resize: none; }
</style>
