<script setup>
// Activity clock: the lesson's steps as coloured parts of the clock face, so the class sees what's now,
// what's next and how long each has. The face shows the next hour on the minute ring (each colour
// shrinks as its time runs out); every step is listed beside it with its time. Start now, or at a time;
// a chime as each step ends. The steps are lines of "what | minutes". A start on another day doesn't
// count, so the same stack is ready again the next morning.
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { playSound } from '../../kit/audio.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#2B5CE6', '#12A05A', '#E8611B', '#8A3FE0', '#E13A8A', '#0E9E9A', '#B07F00', '#D93025'];
const s = useWidgetState(props, { lines: tl('widgets.activityClock.sample'), startsAt: null });
const now = ref(Date.now());
const tick = setInterval(() => { now.value = Date.now(); }, 1000);
onUnmounted(() => clearInterval(tick));

const MIN = 60000;
const startsAt = computed(() => (s.startsAt && new Date(s.startsAt).toDateString() === new Date(now.value).toDateString() ? s.startsAt : null));
// before it starts, the face shows the plan as if it started now
const steps = computed(() => {
  let at = startsAt.value || Math.floor(now.value / MIN) * MIN;
  return s.lines.map((line, i) => {
    const [text, mins] = line.split('|');
    const minutes = Math.max(1, Math.min(240, parseInt(mins, 10) || 5));
    const step = { text: (text || '').trim(), minutes, from: at, to: at + minutes * MIN, colour: COLOURS[i % COLOURS.length] };
    at = step.to;
    return step;
  });
});
const current = computed(() => (startsAt.value ? steps.value.findIndex((x) => now.value >= x.from && now.value < x.to) : -1));
const finished = computed(() => !!startsAt.value && steps.value.length > 0 && now.value >= steps.value[steps.value.length - 1].to);
watch(current, (i, was) => { if (startsAt.value && i !== was) playSound('chime', { volume: 0.6 }); });
const left = computed(() => (current.value >= 0 ? Math.ceil((steps.value[current.value].to - now.value) / MIN) : 0));
const clock = (ms) => new Date(ms).toLocaleTimeString(currentLocale(), { hour: 'numeric', minute: '2-digit' });

// the face: a time's angle on the minute ring, and each step's part of the next hour
const angle = (ms) => { const d = new Date(ms); return (d.getMinutes() + d.getSeconds() / 60) * 6; };
const pt = (deg, r) => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)];
function wedge(from, to) {
  const span = Math.min(to - from, 60 * MIN - 1000);
  const a = angle(from), b = a + (span / MIN) * 6;
  const [x1, y1] = pt(a, 82), [x2, y2] = pt(b, 82);
  return `M100 100 L${x1.toFixed(2)} ${y1.toFixed(2)} A82 82 0 ${b - a > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}
const parts = computed(() => {
  const start = startsAt.value ? now.value : steps.value.length ? steps.value[0].from : now.value, end = start + 60 * MIN;
  return steps.value.map((x, i) => ({ i, from: Math.max(x.from, start), to: Math.min(x.to, end), colour: x.colour })).filter((x) => x.to > x.from);
});
const hands = computed(() => {
  const d = new Date(now.value), m = d.getMinutes() + d.getSeconds() / 60;
  return { hour: pt(((d.getHours() % 12) + m / 60) * 30, 46), minute: pt(m * 6, 70) };
});

function startNow() { s.startsAt = Math.floor(Date.now() / MIN) * MIN; }
function startAt(value) {
  const [h, m] = value.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  s.startsAt = d.getTime();
}
const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.lines.join('\n'); editing.value = true; }
function save() {
  const lines = draft.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12);
  if (lines.length) s.lines = lines;
  editing.value = false;
}
</script>

<template>
  <div class="ac">
    <template v-if="editing">
      <p class="w-muted">{{ t('widgets.activityClock.help') }}</p>
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.activityClock.stepsLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="main">
        <svg class="face" viewBox="0 0 200 200" role="img" :aria-label="t('widgets.activityClock.clock')">
          <circle cx="100" cy="100" r="96" fill="#fff" stroke="#1d2530" stroke-width="3" />
          <path v-for="p in parts" :key="p.i" :d="wedge(p.from, p.to)" :fill="p.colour" :opacity="startsAt && p.i !== current ? 0.45 : 0.9" />
          <line v-for="k in 60" :key="'t' + k" :x1="pt(k * 6, k % 5 ? 89 : 85)[0]" :y1="pt(k * 6, k % 5 ? 89 : 85)[1]" :x2="pt(k * 6, 93)[0]" :y2="pt(k * 6, 93)[1]" stroke="#1d2530" :stroke-width="k % 5 ? 0.8 : 2" />
          <text v-for="h in 12" :key="'n' + h" :x="pt(h * 30, 72)[0]" :y="pt(h * 30, 72)[1]" class="num">{{ h }}</text>
          <line x1="100" y1="100" :x2="hands.hour[0]" :y2="hands.hour[1]" stroke="#1d2530" stroke-width="5" stroke-linecap="round" />
          <line x1="100" y1="100" :x2="hands.minute[0]" :y2="hands.minute[1]" stroke="#1d2530" stroke-width="3" stroke-linecap="round" />
          <circle cx="100" cy="100" r="4.5" fill="#1d2530" />
        </svg>
        <div class="side">
          <p class="now" role="status">
            <template v-if="finished">🎉 {{ t('widgets.activityClock.allDone') }}</template>
            <template v-else-if="current >= 0">{{ t('widgets.activityClock.now', { step: steps[current].text }) }} <span class="left">· {{ t('widgets.activityClock.left', { n: left }) }}</span></template>
            <template v-else-if="startsAt">{{ t('widgets.activityClock.startsAt', { time: clock(startsAt) }) }}</template>
            <template v-else>{{ t('widgets.activityClock.notStarted') }}</template>
          </p>
          <ol class="steps" :aria-label="t('widgets.activityClock.steps')">
            <li v-for="(x, i) in steps" :key="i" :class="{ on: i === current, past: startsAt && now >= x.to }">
              <span class="sw" :style="{ background: x.colour }" aria-hidden="true"></span>
              <span v-if="startsAt" class="time">{{ clock(x.from) }}</span>
              <span class="what">{{ x.text }}</span>
              <span class="w-muted mins">{{ t('widgets.activityClock.minutes', { n: x.minutes }) }}</span>
            </li>
          </ol>
        </div>
      </div>
      <div class="w-row bar">
        <template v-if="!startsAt">
          <button class="w-btn primary" @click="startNow">▶ {{ t('widgets.activityClock.startNow') }}</button>
          <label class="w-muted">{{ t('widgets.activityClock.startAt') }} <input type="time" class="w-input" :aria-label="t('widgets.activityClock.startAt')" @change="startAt($event.target.value)" /></label>
        </template>
        <button v-else class="w-btn" @click="s.startsAt = null">⏹ {{ t('widgets.activityClock.stop') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.activityClock.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ac { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.main { flex: 1; min-height: 0; display: flex; gap: 3cqmin; align-items: center; }
.face { flex: 0 0 auto; height: 100%; max-width: 55%; aspect-ratio: 1; }
.num { font: 700 11px var(--font-head); fill: #1d2530; text-anchor: middle; dominant-baseline: central; paint-order: stroke; stroke: rgba(255, 255, 255, .8); stroke-width: 2.5px; }
.side { flex: 1; min-width: 0; max-height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; overflow: auto; }
.now { font: 800 clamp(12px, 4.8cqmin, 34px)/1.2 var(--font-head); color: var(--ink); }
.left { color: var(--signal-ink); white-space: nowrap; }
.steps { list-style: none; display: flex; flex-direction: column; gap: .35em; font: 600 clamp(10px, 3.4cqmin, 22px)/1.25 var(--font); }
.steps li { display: flex; align-items: center; gap: .5em; padding: .2em .4em; border-radius: .4em; }
.steps li.on { background: var(--signal-soft); font-weight: 800; }
.steps li.past { color: var(--muted); }
.sw { width: .9em; height: .9em; border-radius: .25em; flex: none; }
.time { font-variant-numeric: tabular-nums; color: var(--muted); }
.what { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mins { flex: none; }
.bar { flex: none; justify-content: flex-start; }
.bar .w-btn, .bar label, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 17px); }
.bar label { display: inline-flex; align-items: center; gap: .4em; }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
