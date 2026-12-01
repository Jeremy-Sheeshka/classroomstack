<script setup>
// Ruler: a see-through metric ruler (15 cm, 30 cm or a metre stick) with millimetres. Drag the marker
// (or use the arrow keys) to show a length. It has no card behind it, so it can lie on a picture;
// turn it in the widget's settings to measure a slanted line.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { length: 30, mark: 74 }); // mark in millimetres
const svg = ref(null);
const PAD = 24;
const perCm = computed(() => (s.length >= 100 ? 10 : 40));
const W = computed(() => s.length * perCm.value + PAD * 2);
const X = (mm) => PAD + (mm / 10) * perCm.value;
const ticks = computed(() => {
  const out = [];
  const stepMm = s.length >= 100 ? 10 : 1; // a metre stick shows centimetres, not millimetres
  for (let mm = 0; mm <= s.length * 10; mm += stepMm) {
    const cm = mm % 10 === 0, half = mm % 5 === 0;
    const len = s.length >= 100 ? (mm % 100 === 0 ? 40 : mm % 50 === 0 ? 28 : 16) : cm ? 40 : half ? 26 : 14;
    out.push({ mm, x: X(mm), len, label: s.length >= 100 ? (mm % 100 === 0 ? mm / 10 : null) : cm ? mm / 10 : null });
  }
  return out;
});
const markMm = computed(() => Math.max(0, Math.min(s.length * 10, Math.round(s.mark))));
const cmText = computed(() => (markMm.value / 10).toLocaleString(currentLocale(), { maximumFractionDigits: 1 }));

let dragging = false;
function toMm(ev) {
  const m = svg.value.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
  return Math.round(((p.x - PAD) / perCm.value) * 10);
}
function grab(ev) {
  ev.preventDefault();
  ev.stopPropagation();
  dragging = true;
  window.addEventListener('pointermove', moveMark);
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);
}
function moveMark(ev) { if (!dragging) return; const mm = toMm(ev); if (mm !== null) s.mark = Math.max(0, Math.min(s.length * 10, mm)); }
function drop() { dragging = false; window.removeEventListener('pointermove', moveMark); window.removeEventListener('pointerup', drop); window.removeEventListener('pointercancel', drop); }
onUnmounted(drop);
function key(ev) {
  const step = ev.shiftKey ? 10 : 1;
  const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[ev.key];
  if (d === undefined) return;
  ev.preventDefault();
  s.mark = Math.max(0, Math.min(s.length * 10, markMm.value + d));
}
function setLength(v) { s.length = Number(v); s.mark = Math.min(s.mark, s.length * 10); }
</script>

<template>
  <div class="ru">
    <div class="bar">
      <span class="read" aria-live="polite">{{ t('widgets.ruler.measure', { cm: cmText, mm: markMm }) }}</span>
      <select :value="s.length" class="w-input" :aria-label="t('widgets.ruler.length')" @change="setLength($event.target.value)"><option v-for="n in [15, 30, 100]" :key="n" :value="n">{{ t('widgets.ruler.lengths.' + n) }}</option></select>
    </div>
    <svg ref="svg" class="rule" :viewBox="`0 0 ${W} 150`" preserveAspectRatio="xMidYMid meet" role="group" :aria-label="t('widgets.ruler.ruler', { n: s.length })">
      <rect :x="4" y="20" :width="W - 8" height="110" rx="8" class="body" />
      <line v-for="k in ticks" :key="k.mm" :x1="k.x" :x2="k.x" y1="20" :y2="20 + k.len" class="tick" :class="{ major: k.label !== null }" />
      <text v-for="k in ticks.filter((x) => x.label !== null)" :key="'n' + k.mm" :x="k.x" y="82" text-anchor="middle" class="num">{{ k.label }}</text>
      <text :x="W - 16" y="120" text-anchor="end" class="unit">cm</text>
      <rect :x="X(0)" y="94" :width="Math.max(0, X(markMm) - X(0))" height="12" class="span" />
      <g class="marker" role="slider" tabindex="0" :aria-label="t('widgets.ruler.marker')" aria-valuemin="0" :aria-valuemax="s.length * 10" :aria-valuenow="markMm" :aria-valuetext="cmText + ' cm'" @pointerdown="grab" @keydown="key">
        <line :x1="X(markMm)" :x2="X(markMm)" y1="6" y2="140" class="mark-line" />
        <rect :x="X(markMm) - 16" y="132" width="32" height="18" rx="6" class="mark-handle" />
        <rect :x="X(markMm) - 22" y="0" width="44" height="150" fill="transparent" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.ru { width: 100%; height: 100%; display: flex; flex-direction: column; gap: .6cqmin; padding: .8cqmin; }
.bar { display: flex; align-items: center; justify-content: space-between; gap: 1cqmin; flex: none; }
.read { padding: .15em .6em; border-radius: .5em; background: rgba(255, 255, 255, .9); font: 800 clamp(11px, 4.4cqmin, 26px)/1.2 var(--font-head); color: #6B4E00; }
.bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); background: rgba(255, 255, 255, .9); }
.rule { flex: 1 1 0; min-height: 0; width: 100%; touch-action: none; }
.body { fill: rgba(255, 229, 138, .62); stroke: #B07F00; stroke-width: 2; }
.tick { stroke: #3C2E00; stroke-width: 1.4; }
.tick.major { stroke-width: 2.4; }
.num { font: 700 18px var(--font); fill: #3C2E00; }
.unit { font: 700 14px var(--font); fill: #6B4E00; }
.span { fill: rgba(215, 38, 27, .35); }
.marker { cursor: ew-resize; outline: none; }
.mark-line { stroke: #D7261B; stroke-width: 3; }
.mark-handle { fill: #D7261B; }
.marker:focus-visible .mark-handle { fill: #F2B705; }
</style>
