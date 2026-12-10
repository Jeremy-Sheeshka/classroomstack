<script setup>
// Teaching clock: drag either hand and the other follows, like a real clock (the hour hand creeps as
// the minutes pass). Digital time and the time in words can be shown or hidden; "Random time" hides
// them so the class can answer first. In 24-hour time the clock knows before and after noon (the minute
// hand carries it past 12), with a sun or a moon on the face.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { minutes: 195, digital: true, words: false, hidden: false, snap: 5, h24: false, pm: false }); // minutes past 12, 0-719
const svg = ref(null);
const dragging = ref(null); // 'minute' | 'hour'

const m = computed(() => ((s.minutes % 720) + 720) % 720);
const minuteAngle = computed(() => (m.value % 60) * 6);
const hourAngle = computed(() => m.value / 2);
const hour12 = computed(() => Math.floor(m.value / 60) || 12);
const hour24 = computed(() => (Math.floor(m.value / 60) % 12) + (s.pm ? 12 : 0));
const night = computed(() => hour24.value < 6 || hour24.value >= 18);
const digital = computed(() => (s.h24
  ? t('widgets.common.time', { h: String(hour24.value).padStart(2, '0'), m: String(m.value % 60).padStart(2, '0') }) // 15:45, 15 h 45
  : t('widgets.common.time', { h: hour12.value, m: String(m.value % 60).padStart(2, '0') }))); // 3:15, or 3 h 15 in French
const NUM = tl('widgets.teachingClock.numbers');
const inWords = computed(() => {
  const mins = m.value % 60, h = hour12.value, next = (h % 12) + 1;
  const word = (n) => (n % 5 === 0 ? NUM[n] : t('widgets.teachingClock.minuteWord', { n, w: NUM[n] }));
  // n is the hour, so languages that say "heure" or "heures" can choose
  if (mins === 0) return t('widgets.teachingClock.oclock', { h: NUM[h], n: h });
  if (mins === 15) return t('widgets.teachingClock.quarterPast', { h: NUM[h], n: h });
  if (mins === 30) return t('widgets.teachingClock.halfPast', { h: NUM[h], n: h });
  if (mins === 45) return t('widgets.teachingClock.quarterTo', { h: NUM[next], n: next });
  if (mins < 30) return t('widgets.teachingClock.past', { m: word(mins), h: NUM[h], n: h });
  return t('widgets.teachingClock.to', { m: word(60 - mins), h: NUM[next], n: next });
});
const spoken = computed(() => (s.hidden ? t('widgets.teachingClock.hidden') : digital.value));

const ticks = Array.from({ length: 60 }, (_, i) => i);
const numbers = Array.from({ length: 12 }, (_, i) => { const n = i + 1, a = (n / 12) * Math.PI * 2; return { n, x: 200 + 146 * Math.sin(a), y: 200 - 146 * Math.cos(a) + 13 }; });

function angleOf(ev) {
  const pt = svg.value.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  const p = pt.matrixTransform(svg.value.getScreenCTM().inverse());
  return ((Math.atan2(p.x - 200, -(p.y - 200)) * 180) / Math.PI + 360) % 360; // 0 at 12, clockwise
}
function grab(ev, hand) {
  ev.preventDefault();
  ev.stopPropagation(); // don't move the whole widget
  dragging.value = hand;
  svg.value.setPointerCapture(ev.pointerId);
  turn(ev);
}
function turn(ev) {
  if (!dragging.value) return;
  const a = angleOf(ev), snap = Math.max(1, s.snap | 0);
  if (dragging.value === 'minute') {
    const target = (Math.round(a / 6 / snap) * snap) % 60;
    let delta = target - (m.value % 60);
    if (delta > 30) delta -= 60; // crossed the 12 going backwards
    if (delta < -30) delta += 60; // crossed it going forwards: the hour moves on
    moveBy(delta);
  } else {
    let delta = ((Math.round((a * 2) / snap) * snap) % 720) - m.value;
    if (delta > 360) delta -= 720; // crossed the 12 going backwards
    if (delta < -360) delta += 720; // crossed it going forwards: morning turns into afternoon
    moveBy(delta);
  }
}
function moveBy(delta) {
  const next = m.value + delta;
  if (next >= 720 || next < 0) s.pm = !s.pm;
  s.minutes = (next + 720) % 720;
}
function adjust(event, step) {
  const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
  if (!direction || event.altKey || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  event.stopPropagation();
  moveBy(direction * step);
}
function release() { dragging.value = null; }
function now() { const d = new Date(); Object.assign(s, { minutes: (d.getHours() % 12) * 60 + d.getMinutes(), pm: d.getHours() >= 12, hidden: false }); }
function random() {
  const step = Math.max(1, s.snap | 0);
  Object.assign(s, { minutes: Math.floor(Math.random() * (720 / step)) * step, pm: s.h24 ? Math.random() < 0.5 : s.pm, hidden: true });
}
</script>

<template>
  <div class="tclock">
    <div class="face-wrap">
      <svg ref="svg" class="face" viewBox="0 0 400 400" role="group" :aria-label="t('widgets.teachingClock.clock', { time: spoken })"
        @pointermove="turn" @pointerup="release" @pointercancel="release">
        <circle cx="200" cy="200" r="190" :fill="s.h24 && night ? '#E6EBF7' : '#fff'" stroke="#131722" stroke-width="8" />
        <text v-if="s.h24" x="200" y="300" text-anchor="middle" class="sky" aria-hidden="true">{{ night ? '🌙' : '☀️' }}</text>
        <line v-for="i in ticks" :key="i" x1="200" :y1="i % 5 ? 24 : 18" x2="200" y2="36" :stroke="i % 5 ? '#9AA4B6' : '#131722'" :stroke-width="i % 5 ? 2 : 5" :transform="`rotate(${i * 6} 200 200)`" />
        <text v-for="n in numbers" :key="n.n" :x="n.x" :y="n.y" text-anchor="middle" class="num">{{ n.n }}</text>
        <g class="hand" tabindex="0" role="slider" :aria-label="t('widgets.teachingClock.hourHand')"
          aria-valuemin="1" aria-valuemax="12" :aria-valuenow="hour12" @keydown="adjust($event, 60)"
          :class="{ active: dragging === 'hour' }" :transform="`rotate(${hourAngle} 200 200)`" @pointerdown="grab($event, 'hour')">
          <line x1="200" y1="214" x2="200" y2="102" stroke="transparent" stroke-width="44" />
          <line x1="200" y1="214" x2="200" y2="102" stroke="#131722" stroke-width="14" stroke-linecap="round" />
        </g>
        <g class="hand" tabindex="0" role="slider" :aria-label="t('widgets.teachingClock.minuteHand')"
          aria-valuemin="0" aria-valuemax="59" :aria-valuenow="m % 60" @keydown="adjust($event, s.snap)"
          :class="{ active: dragging === 'minute' }" :transform="`rotate(${minuteAngle} 200 200)`" @pointerdown="grab($event, 'minute')">
          <line x1="200" y1="222" x2="200" y2="44" stroke="transparent" stroke-width="40" />
          <line x1="200" y1="222" x2="200" y2="44" stroke="#2B5CE6" stroke-width="9" stroke-linecap="round" />
        </g>
        <circle cx="200" cy="200" r="11" fill="#131722" />
      </svg>
    </div>
    <div class="side">
      <div v-if="s.hidden" class="read hidden-q">{{ t('widgets.teachingClock.hidden') }}</div>
      <template v-else>
        <div v-if="s.digital" class="read digital" aria-live="polite">{{ digital }}</div>
        <div v-if="s.words" class="read words">{{ inWords }}</div>
      </template>
      <div class="w-row">
        <button class="w-btn" @click="now">{{ t('widgets.teachingClock.now') }}</button>
        <button class="w-btn primary" @click="random">{{ t('widgets.teachingClock.random') }}</button>
        <button class="w-btn" :aria-pressed="s.hidden" @click="s.hidden = !s.hidden">{{ s.hidden ? t('widgets.teachingClock.show') : t('widgets.teachingClock.hide') }}</button>
      </div>
      <div class="w-row">
        <button class="w-btn" :aria-pressed="s.digital" @click="s.digital = !s.digital">{{ t('widgets.teachingClock.digital') }}</button>
        <button class="w-btn" :aria-pressed="s.words" @click="s.words = !s.words">{{ t('widgets.teachingClock.words') }}</button>
        <button class="w-btn" :aria-pressed="s.h24" @click="s.h24 = !s.h24">{{ t('widgets.teachingClock.h24') }}</button>
        <button v-if="s.h24" class="w-btn" :aria-label="t('widgets.teachingClock.switchHalf')" @click="s.pm = !s.pm">{{ s.pm ? t('widgets.teachingClock.pm') : t('widgets.teachingClock.am') }}</button>
        <select v-model.number="s.snap" class="w-input" :aria-label="t('widgets.teachingClock.snap')">
          <option v-for="n in [1, 5, 15]" :key="n" :value="n">{{ t('widgets.teachingClock.snaps.' + n) }}</option>
        </select>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tclock { width: 100%; height: 100%; display: flex; align-items: center; gap: 3cqmin; padding: 3cqmin; }
.face-wrap { height: 100%; aspect-ratio: 1; max-width: 62%; flex: none; display: grid; place-items: center; }
.face { width: 100%; height: 100%; touch-action: none; }
.num { font: 800 34px var(--font-head); fill: #131722; }
.sky { font-size: 44px; }
.hand { cursor: grab; }
.hand.active { cursor: grabbing; }
.side { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 2.4cqmin; text-align: center; }
.read { font: 800 clamp(16px, 13cqmin, 120px)/1 var(--font-head); color: var(--ink); font-variant-numeric: tabular-nums; }
.words { font-size: clamp(12px, 5.5cqmin, 40px); line-height: 1.2; }
.hidden-q { font-size: clamp(14px, 7cqmin, 48px); color: var(--signal-ink); }
.side .w-btn, .side .w-input { font-size: clamp(10px, 3.6cqmin, 20px); }
@container (max-aspect-ratio: 4/5) {
  .tclock { flex-direction: column; justify-content: center; }
  .face-wrap { width: 100%; height: auto; max-width: min(100%, 56cqh); }
  .side { flex: none; width: 100%; }
}
</style>
