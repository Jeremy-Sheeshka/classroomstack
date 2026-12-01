<script setup>
// Protractor: a see-through half (or full) circle with two arms, or a set square (a right-angled
// triangle with the protractor inside and a measuring edge along its long side). Drag the round ends of
// the arms (or use the arrow keys) to make or measure an angle; the angle shows between the arms. The
// widget has no card behind it, so it can sit on top of a picture or a PDF. Turn it in its settings.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { full: false, square: false, a: 0, b: 50 });
const svg = ref(null);
const C = 360;
const R = computed(() => (s.square ? 224 : 320)); // the set square's scale sits inside its triangle
const H = computed(() => (s.full ? 720 : 400));
const CY = computed(() => (s.full ? 360 : 368));
const max = computed(() => (s.full ? 359 : 180));
const pt = (deg, r) => { const a = (deg * Math.PI) / 180; return [C + r * Math.cos(a), CY.value - r * Math.sin(a)]; };
const ticks = computed(() => Array.from({ length: max.value + 1 }, (_, d) => {
  const len = d % 10 === 0 ? 30 : d % 5 === 0 ? 20 : 11;
  const [x1, y1] = pt(d, R.value), [x2, y2] = pt(d, R.value - len);
  return { d, x1, y1, x2, y2, major: d % 10 === 0 };
}));
const labels = computed(() => ticks.value.filter((k) => k.major && !(s.full && k.d === 360)).map((k) => {
  const [ox, oy] = pt(k.d, R.value - 48), [ix, iy] = pt(k.d, R.value - 82);
  return { d: k.d, ox, oy, ix, iy, inner: s.full ? null : 180 - k.d };
}));
const angle = computed(() => {
  const d = s.full ? (((s.b - s.a) % 360) + 360) % 360 : Math.abs(s.b - s.a);
  return Math.round(d);
});
const arc = computed(() => {
  const from = s.full ? s.a : Math.min(s.a, s.b), sweep = angle.value;
  if (!sweep) return '';
  const r = 78, [x1, y1] = pt(from, r), [x2, y2] = pt(from + sweep, r);
  return `M ${C} ${CY.value} L ${x1} ${y1} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 0 ${x2} ${y2} Z`;
});
const labelAt = computed(() => { const from = s.full ? s.a : Math.min(s.a, s.b); return pt(from + angle.value / 2, angle.value < 30 ? 150 : 120); });
const kind = computed(() => (angle.value === 0 ? '' : angle.value < 90 ? 'acute' : angle.value === 90 ? 'right' : angle.value < 180 ? 'obtuse' : angle.value === 180 ? 'straight' : 'reflex'));

let dragging = '';
function toDeg(ev) {
  const m = svg.value.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
  let d = (Math.atan2(CY.value - p.y, p.x - C) * 180) / Math.PI;
  if (s.full) d = (d + 360) % 360;
  else d = d < -90 ? 180 : Math.max(0, Math.min(180, d));
  return Math.round(d);
}
function grab(ev, arm) {
  ev.preventDefault();
  ev.stopPropagation();
  dragging = arm;
  window.addEventListener('pointermove', moveArm);
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);
}
function moveArm(ev) { const d = toDeg(ev); if (d !== null && dragging) s[dragging] = d; }
function drop() { dragging = ''; window.removeEventListener('pointermove', moveArm); window.removeEventListener('pointerup', drop); window.removeEventListener('pointercancel', drop); }
onUnmounted(drop);
function key(ev, arm) {
  const step = ev.shiftKey ? 10 : 1;
  const d = { ArrowUp: step, ArrowRight: -step, ArrowDown: -step, ArrowLeft: step }[ev.key];
  if (d === undefined) return;
  ev.preventDefault();
  const v = s[arm] + d;
  s[arm] = s.full ? (v + 360) % 360 : Math.max(0, Math.min(180, v));
}
function setFull(v) { s.full = v; if (!v) { s.a = Math.min(180, s.a % 360); s.b = Math.min(180, s.b % 360); } }
const arm = (deg) => pt(deg, R.value + 18);
// the set square's long edge: marks every 16 units, numbered every 32 from the middle, both ways
const edge = Array.from({ length: 43 }, (_, i) => { const k = i - 21; return { x: C + k * 16, big: k % 2 === 0, n: Math.abs(k / 2) }; });
function setShape(v) { setFull(v === 'full'); s.square = v === 'square'; }
</script>

<template>
  <div class="pr">
    <div class="bar">
      <span class="read" aria-live="polite">{{ angle }}°<small v-if="kind"> · {{ t('widgets.protractor.kinds.' + kind) }}</small></span>
      <select class="field shape" :value="s.square ? 'square' : s.full ? 'full' : 'half'" :aria-label="t('widgets.protractor.shape')" @change="setShape($event.target.value)">
        <option value="half">{{ t('widgets.protractor.half') }}</option>
        <option value="full">{{ t('widgets.protractor.full') }}</option>
        <option value="square">{{ t('widgets.protractor.square') }}</option>
      </select>
    </div>
    <svg ref="svg" class="dial" :viewBox="`0 0 720 ${H}`" role="group" :aria-label="t('widgets.protractor.angle', { n: angle })">
      <path v-if="s.square" :d="`M ${C - 344} ${CY + 4} L ${C + 344} ${CY + 4} L ${C} ${CY - 340} Z`" class="body" />
      <path v-else-if="!s.full" :d="`M ${C - R - 12} ${CY + 4} A ${R + 12} ${R + 12} 0 0 1 ${C + R + 12} ${CY + 4} Z`" class="body" />
      <circle v-else :cx="C" :cy="CY" :r="R + 12" class="body" />
      <line v-for="k in ticks" :key="k.d" :x1="k.x1" :y1="k.y1" :x2="k.x2" :y2="k.y2" :class="k.major ? 'tick major' : 'tick'" />
      <g v-for="l in labels" :key="'l' + l.d">
        <text :x="l.ox" :y="l.oy + 6" text-anchor="middle" class="num">{{ l.d }}</text>
        <text v-if="l.inner !== null" :x="l.ix" :y="l.iy + 5" text-anchor="middle" class="num inner">{{ l.inner }}</text>
      </g>
      <line v-if="!s.full" :x1="C - R - 12" :x2="C + R + 12" :y1="CY" :y2="CY" class="base" />
      <g v-if="s.square">
        <line v-for="e in edge" :key="'e' + e.x" :x1="e.x" :x2="e.x" :y1="CY + 2" :y2="CY - (e.big ? 16 : 9)" class="tick" />
        <text v-for="e in edge.filter((x) => x.big && x.n)" :key="'n' + e.x" :x="e.x" :y="CY - 22" text-anchor="middle" class="num inner edge-num">{{ e.n }}</text>
      </g>
      <path v-if="arc" :d="arc" class="arc" />
      <text v-if="angle" :x="labelAt[0]" :y="labelAt[1] + 8" text-anchor="middle" class="arc-label">{{ angle }}°</text>
      <g v-for="name in ['a', 'b']" :key="name">
        <line :x1="C" :y1="CY" :x2="arm(s[name])[0]" :y2="arm(s[name])[1]" :class="'arm ' + name" />
        <circle :cx="arm(s[name])[0]" :cy="arm(s[name])[1]" r="17" :class="'knob ' + name" role="slider" tabindex="0" :aria-label="t('widgets.protractor.arm', { n: name === 'a' ? 1 : 2 })"
          aria-valuemin="0" :aria-valuemax="s.full ? 359 : 180" :aria-valuenow="s[name]" @pointerdown="grab($event, name)" @keydown="key($event, name)" />
      </g>
      <circle :cx="C" :cy="CY" r="6" class="centre" />
    </svg>
  </div>
</template>

<style scoped>
.pr { width: 100%; height: 100%; display: flex; flex-direction: column; gap: .6cqmin; padding: 1cqmin; }
.bar { display: flex; align-items: center; justify-content: space-between; gap: 1cqmin; flex: none; }
.read { padding: .15em .6em; border-radius: .5em; background: rgba(255, 255, 255, .9); font: 800 clamp(12px, 5cqmin, 34px)/1.2 var(--font-head); color: #1F45B4; }
.read small { font-size: .55em; color: var(--muted); }
.shape { border: 1px solid var(--line-strong); }
.field { display: flex; align-items: center; gap: .4em; padding: .2em .5em; border-radius: .5em; background: rgba(255, 255, 255, .9); font: 600 clamp(10px, 2.8cqmin, 16px)/1 var(--font); color: var(--ink); }
.dial { flex: 1 1 0; min-height: 0; width: 100%; touch-action: none; }
.body { fill: rgba(225, 236, 255, .55); stroke: #2B5CE6; stroke-width: 3; }
.tick { stroke: #1F45B4; stroke-width: 1.5; }
.tick.major { stroke-width: 2.5; }
.num { font: 700 17px var(--font); fill: #1F45B4; }
.num.inner { font-size: 13px; fill: #3C5BB0; }
.base { stroke: #1F45B4; stroke-width: 2.5; }
.arc { fill: rgba(242, 183, 5, .35); stroke: #B07F00; stroke-width: 2; }
.arc-label { font: 800 26px var(--font-head); fill: #131722; paint-order: stroke; stroke: #fff; stroke-width: 5px; }
.arm { stroke-width: 5; stroke-linecap: round; }
.arm.a { stroke: #D7261B; }
.arm.b { stroke: #12A05A; }
.knob { cursor: grab; stroke: #fff; stroke-width: 4; outline: none; }
.knob.a { fill: #D7261B; }
.knob.b { fill: #12A05A; }
.knob:focus-visible { stroke: #F2B705; stroke-width: 6; }
.centre { fill: #131722; }
</style>
