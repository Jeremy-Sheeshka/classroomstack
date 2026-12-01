<script setup>
// Geoboard: a grid of pegs. Tap pegs to stretch a band from one to the next; tap the first peg again
// to close the shape. Several bands in different colours; area and perimeter on request.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#2B5CE6', '#E13A8A', '#12A05A', '#E8611B', '#8A3FE0'];
const s = useWidgetState(props, { size: 5, bands: [], colour: 0, measure: false }); // bands: { c, pts: [[x, y]], closed }
const N = computed(() => Math.max(3, Math.min(11, s.size | 0)));
const STEP = computed(() => 360 / (N.value - 1));
const current = computed(() => s.bands.find((b) => !b.closed) || null);
const P = (pt) => [pt[0] * STEP.value, pt[1] * STEP.value];

function tapPeg(x, y) {
  const bands = s.bands.map((b) => ({ ...b, pts: b.pts.map((p) => [...p]) }));
  let b = bands.find((x) => !x.closed);
  if (!b) { b = { c: s.colour, pts: [], closed: false }; bands.push(b); }
  const first = b.pts[0];
  if (first && first[0] === x && first[1] === y && b.pts.length >= 3) b.closed = true;
  else if (!b.pts.some((p) => p[0] === x && p[1] === y)) b.pts.push([x, y]);
  s.bands = bands;
}
function undo() {
  const bands = s.bands.map((b) => ({ ...b, pts: b.pts.map((p) => [...p]) }));
  const last = bands[bands.length - 1];
  if (!last) return;
  if (last.closed) last.closed = false; else last.pts.pop();
  s.bands = bands.filter((b) => b.pts.length);
}
function newBand() { const bands = s.bands.map((b) => ({ ...b, closed: b.pts.length >= 3 ? true : b.closed })).filter((b) => b.closed || b.pts.length >= 2); s.bands = bands; s.colour = (s.colour + 1) % COLOURS.length; }
// shoelace area and perimeter, in peg units
const measures = computed(() => s.bands.filter((b) => b.closed).map((b) => {
  let a = 0, p = 0, exact = true;
  b.pts.forEach((pt, i) => {
    const q = b.pts[(i + 1) % b.pts.length];
    a += pt[0] * q[1] - q[0] * pt[1];
    const dx = q[0] - pt[0], dy = q[1] - pt[1];
    if (dx && dy) exact = false;
    p += Math.hypot(dx, dy);
  });
  return { c: b.c, area: Math.abs(a) / 2, perimeter: Math.round(p * 10) / 10, exact };
}));
const pegs = computed(() => Array.from({ length: N.value * N.value }, (_, i) => [i % N.value, Math.floor(i / N.value)]));
</script>

<template>
  <div class="gb w-fill">
    <div class="bar">
      <label class="field">{{ t('widgets.geoboard.size') }}
        <select v-model.number="s.size" class="w-input" :aria-label="t('widgets.geoboard.size')"><option v-for="n in [5, 7, 9, 11]" :key="n" :value="n">{{ n }} × {{ n }}</option></select>
      </label>
      <button v-for="(c, i) in COLOURS" :key="c" class="gb-swatch" :class="{ on: s.colour === i }" :style="{ background: c }" :aria-label="t('widgets.geoboard.colour', { n: i + 1 })" :aria-pressed="s.colour === i" @click="s.colour = i"></button>
      <button class="w-btn" @click="newBand">{{ t('widgets.geoboard.newBand') }}</button>
      <button class="w-btn" :disabled="!s.bands.length" @click="undo">{{ t('widgets.geoboard.undo') }}</button>
      <button class="w-btn" @click="s.measure = !s.measure">{{ s.measure ? t('widgets.geoboard.hideMeasure') : t('widgets.geoboard.measure') }}</button>
      <button class="w-btn" :disabled="!s.bands.length" @click="s.bands = []">{{ t('widgets.common.clear') }}</button>
    </div>
    <svg class="board" viewBox="-30 -30 420 420">
      <rect x="-30" y="-30" width="420" height="420" rx="18" fill="#E9DCC3" />
      <g v-for="(b, i) in s.bands" :key="i">
        <polygon v-if="b.closed" :points="b.pts.map((p) => P(p).join(',')).join(' ')" :fill="COLOURS[b.c]" fill-opacity=".18" :stroke="COLOURS[b.c]" stroke-width="5" stroke-linejoin="round" />
        <polyline v-else :points="b.pts.map((p) => P(p).join(',')).join(' ')" fill="none" :stroke="COLOURS[b.c]" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" />
      </g>
      <g v-for="pt in pegs" :key="pt.join()" class="peg" role="button" tabindex="0" :aria-label="t('widgets.geoboard.peg', { x: pt[0] + 1, y: pt[1] + 1 })" @click="tapPeg(pt[0], pt[1])" @keydown.enter.prevent="tapPeg(pt[0], pt[1])">
        <circle :cx="P(pt)[0]" :cy="P(pt)[1]" :r="Math.min(22, STEP / 2)" fill="transparent" />
        <circle :cx="P(pt)[0]" :cy="P(pt)[1]" r="6" :fill="current && current.pts.length && current.pts[0][0] === pt[0] && current.pts[0][1] === pt[1] ? COLOURS[current.c] : '#5B4636'" />
      </g>
    </svg>
    <div v-if="s.measure" class="measures" aria-live="polite">
      <span v-for="(m, i) in measures" :key="i" :style="{ color: COLOURS[m.c] }">{{ t('widgets.geoboard.area', { a: m.area }) }} · {{ m.exact ? t('widgets.geoboard.perimeter', { p: m.perimeter }) : t('widgets.geoboard.perimeterApprox', { p: m.perimeter }) }}</span>
    </div>
    <div v-else class="w-muted small">{{ t('widgets.geoboard.help') }}</div>
  </div>
</template>

<style scoped>
.bar { display: flex; flex-wrap: wrap; gap: 1cqmin; justify-content: center; align-items: center; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 18px); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3.2cqmin, 18px)/1 var(--font); color: var(--muted); }
.gb-swatch { width: clamp(18px, 5cqmin, 32px); aspect-ratio: 1; border-radius: 50%; border: 2px solid transparent; padding: 0; }
.gb-swatch.on { outline: 3px solid var(--ink); outline-offset: 1px; }
.board { flex: 1 1 0; min-height: 0; width: 100%; touch-action: none; }
.peg { cursor: pointer; outline: none; }
.peg:focus-visible circle:last-child { stroke: #131722; stroke-width: 3; }
.measures { display: flex; flex-wrap: wrap; gap: .3em 1em; justify-content: center; font: 800 clamp(11px, 4.6cqmin, 28px)/1.2 var(--font-head); }
.small { font-size: clamp(9px, 3cqmin, 15px); }
</style>
