<script setup>
// Rekenrek and abacus: rows of ten beads in fives (red then white). Tap a bead to slide it across with
// the beads before it, or tap one already across to send it and those after it back. Or a bead string:
// 20 beads in fives or 100 in tens on one wire, the same way (arrow keys, and Page keys for tens).
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { mode: 'rekenrek', left: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], showTotal: true, across: 0 });
const rows = computed(() => (s.mode === 'abacus' ? 10 : 2));
const beads = computed(() => (s.mode === 'string100' ? 100 : s.mode === 'string20' ? 20 : 0));
const total = computed(() => (beads.value ? Math.min(s.across, beads.value) : s.left.slice(0, rows.value).reduce((a, b) => a + b, 0)));
// the string: beads across sit on the left, the rest on the right, a gap between
const group = computed(() => (beads.value === 100 ? 10 : 5));
const pitch = computed(() => 960 / (beads.value + 4));
const stringX = (i) => 20 + i * pitch.value + (i < s.across ? 0 : pitch.value * 4);
function tapString(i) { s.across = i < s.across ? i : i + 1; }
function keyString(e) {
  const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -999, End: 999 }[e.key];
  if (d) { e.preventDefault(); s.across = Math.max(0, Math.min(beads.value, s.across + d)); }
}
function resetAll() { s.left = Array(10).fill(0); s.across = 0; }
function tap(r, i) { // i: bead 0-9 in reading order; beads [0, left) are across
  const left = [...s.left];
  left[r] = i < left[r] ? i : i + 1;
  s.left = left;
}
// bead x position (0-100): beads across sit on the left, the rest on the right
const beadX = (r, i) => (i < s.left[r] ? 4 + i * 6.4 : 100 - 4 - (9 - i) * 6.4 - 6.4);
</script>

<template>
  <div class="rk w-fill">
    <div class="bar">
      <select v-model="s.mode" class="w-input" :aria-label="t('widgets.common.mode')">
        <option v-for="m in ['rekenrek', 'abacus', 'string20', 'string100']" :key="m" :value="m">{{ t('widgets.rekenrek.modes.' + m) }}</option>
      </select>
      <button class="w-btn" @click="s.showTotal = !s.showTotal">{{ s.showTotal ? t('widgets.rekenrek.hideTotal') : t('widgets.rekenrek.showTotal') }}</button>
      <button class="w-btn" @click="resetAll">{{ t('widgets.common.reset') }}</button>
    </div>
    <div v-if="beads" class="frame string">
      <svg viewBox="0 0 1000 120" class="string-svg" role="slider" tabindex="0" :aria-label="t('widgets.rekenrek.string', { n: beads })" :aria-valuemin="0" :aria-valuemax="beads" :aria-valuenow="total" @keydown="keyString">
        <line x1="6" y1="60" x2="994" y2="60" class="wire-line" />
        <circle v-for="i in beads" :key="i" :cx="stringX(i - 1) + pitch / 2" cy="60" :r="Math.min(30, pitch * 0.46)" :class="Math.floor((i - 1) / group) % 2 ? 'white' : 'red'" class="sbead" @click="tapString(i - 1)" />
      </svg>
    </div>
    <div v-else class="frame">
      <div v-for="r in rows" :key="r" class="row" role="group" :aria-label="t('widgets.rekenrek.row', { r, n: s.left[r - 1] })">
        <div class="wire"></div>
        <button v-for="i in 10" :key="i" class="bead" :class="i <= 5 ? 'red' : 'white'" :style="{ left: beadX(r - 1, i - 1) + '%' }" :aria-label="t('widgets.rekenrek.bead', { r, n: i })" @click="tap(r - 1, i - 1)"></button>
      </div>
    </div>
    <div class="total" aria-live="polite">{{ s.showTotal ? t('widgets.rekenrek.total', { n: total }) : t('widgets.rekenrek.hidden') }}</div>
  </div>
</template>

<style scoped>
.bar { display: flex; flex-wrap: wrap; gap: 1cqmin; justify-content: center; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.4cqmin, 18px); }
.frame { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; justify-content: space-evenly; padding: 1.5cqmin 2cqmin; border: 1cqmin solid #8A5A2B; border-radius: 1.4cqmin; background: #F7F1E6; }
.row { position: relative; flex: 1; max-height: 16cqh; }
.wire { position: absolute; left: 0; right: 0; top: 50%; height: .5cqmin; min-height: 2px; background: #9AA4B6; transform: translateY(-50%); }
.bead { position: absolute; top: 50%; width: 6cqw; aspect-ratio: 1; max-height: 100%; transform: translateY(-50%); border-radius: 50%; border: 2px solid rgba(0,0,0,.25); padding: 0; transition: left .25s ease; }
.bead.red { background: radial-gradient(circle at 35% 35%, #F27C82, #C62E36); }
.bead.white { background: radial-gradient(circle at 35% 35%, #fff, #D8DCE3); }
.frame.string { justify-content: center; }
.string-svg { width: 100%; outline: none; }
.string-svg:focus-visible { outline: 3px solid var(--signal); }
.wire-line { stroke: #9AA4B6; stroke-width: 4; }
.sbead { stroke: rgba(0,0,0,.3); stroke-width: 2; cursor: pointer; transition: cx .25s ease; }
.sbead.red { fill: #D9444C; }
.sbead.white { fill: #F4F6F9; }
.total { font: 800 clamp(12px, 6cqmin, 40px)/1.2 var(--font-head); color: var(--ink); }
@media (prefers-reduced-motion: reduce) { .bead, .sbead { transition: none; } }
</style>
