<script setup>
// Hundreds chart: tap numbers to colour them or cover them, and highlight a skip-count. Also 0-99,
// 1-120, and a hundredths grid (each square is 0.01) for decimals.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#2B5CE6', '#E13A8A', '#12A05A', '#E0A106'];
const RANGES = { r100: [1, 100], r99: [0, 99], r120: [1, 120], hundredths: [1, 100] };
const s = useWidgetState(props, { range: 'r100', mode: 'colour', colour: 0, marks: {}, covered: {}, skip: 0 });

const cells = computed(() => {
  const [from, to] = RANGES[s.range] || RANGES.r100;
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
});
const decimal = computed(() => s.range === 'hundredths');
const shaded = computed(() => Object.keys(s.marks).length);
const label = (n) => (decimal.value ? '' : String(n));
const skipHit = (n) => s.skip > 0 && !decimal.value && n !== 0 && n % s.skip === 0;

function tap(n) {
  if (s.mode === 'cover' && !decimal.value) {
    const covered = { ...s.covered };
    if (covered[n]) delete covered[n]; else covered[n] = true;
    s.covered = covered;
    return;
  }
  const marks = { ...s.marks };
  if (marks[n] === s.colour) delete marks[n]; else marks[n] = s.colour;
  s.marks = marks;
}
function clearAll() { s.marks = {}; s.covered = {}; }
function setRange(r) { s.range = r; clearAll(); }
</script>

<template>
  <div class="hc">
    <div class="tools">
      <div class="seg" role="group">
        <button v-for="k in Object.keys(RANGES)" :key="k" class="w-btn opt" :class="{ on: s.range === k }" :aria-pressed="s.range === k" @click="setRange(k)">{{ t('widgets.hundreds.ranges.' + k) }}</button>
      </div>
      <div v-if="!decimal" class="seg" role="group">
        <button class="w-btn opt" :class="{ on: s.mode === 'colour' }" :aria-pressed="s.mode === 'colour'" @click="s.mode = 'colour'">{{ t('widgets.hundreds.colour') }}</button>
        <button class="w-btn opt" :class="{ on: s.mode === 'cover' }" :aria-pressed="s.mode === 'cover'" @click="s.mode = 'cover'">{{ t('widgets.hundreds.cover') }}</button>
      </div>
      <div class="seg" role="group">
        <button v-for="(c, i) in COLOURS" :key="c" class="hc-swatch" :class="{ on: s.colour === i && s.mode === 'colour' }" :style="{ background: c }" :aria-label="t('widgets.hundreds.colourName', { n: i + 1 })" :aria-pressed="s.colour === i" @click="s.colour = i; s.mode = 'colour'"></button>
      </div>
      <label v-if="!decimal" class="skip">{{ t('widgets.hundreds.countBy') }}
        <select v-model.number="s.skip" class="w-input">
          <option :value="0">{{ t('widgets.hundreds.off') }}</option>
          <option v-for="n in [2, 3, 4, 5, 10, 25]" :key="n" :value="n">{{ n }}</option>
        </select>
      </label>
      <button class="w-btn" @click="clearAll">{{ t('widgets.common.clear') }}</button>
    </div>
    <div class="grid" :class="{ decimal }" role="group" :aria-label="t('widgets.hundreds.grid')">
      <button v-for="n in cells" :key="n" class="cell" :class="{ skip: skipHit(n), covered: s.covered[n] }"
        :style="s.marks[n] !== undefined ? { background: COLOURS[s.marks[n]], color: '#fff', borderColor: COLOURS[s.marks[n]] } : null"
        :aria-label="s.covered[n] ? t('widgets.hundreds.cell', { n }) : decimal ? (n / 100).toFixed(2) : String(n)"
        :aria-pressed="s.marks[n] !== undefined" @click="tap(n)">{{ s.covered[n] ? '' : label(n) }}</button>
    </div>
    <div v-if="decimal" class="w-label readout">{{ t('widgets.hundreds.shaded', { n: shaded, decimal: (shaded / 100).toFixed(2) }) }}</div>
  </div>
</template>

<style scoped>
.hc { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 2cqmin; }
.tools { display: flex; flex-wrap: wrap; gap: 1.4cqmin; align-items: center; flex: none; }
.seg { display: flex; gap: .6cqmin; align-items: center; }
.tools .w-btn, .tools .w-input { font-size: clamp(10px, 3.2cqmin, 18px); min-height: 2em; padding: .3em .65em; }
.opt.on { background: var(--signal); border-color: var(--signal); color: #fff; }
.hc-swatch { width: clamp(18px, 5cqmin, 34px); aspect-ratio: 1; border-radius: .3em; border: 2px solid transparent; padding: 0; }
.hc-swatch.on { outline: 3px solid var(--ink); outline-offset: 1px; }
.skip { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3.2cqmin, 18px)/1 var(--font); color: var(--muted); }
.grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(10, 1fr); gap: .5cqmin; }
.cell { display: grid; place-items: center; border: 1px solid var(--line-strong); border-radius: .5cqmin; background: var(--surface); font: 700 clamp(9px, min(4cqh, 3.4cqw), 30px)/1 var(--font-head); font-variant-numeric: tabular-nums; color: var(--ink); padding: 0; min-height: 0; }
.cell.skip { box-shadow: inset 0 0 0 .5cqmin var(--signal); }
.cell.covered { background: repeating-linear-gradient(45deg, var(--cloud), var(--cloud) 4px, #e3e6ec 4px, #e3e6ec 8px); }
.decimal .cell { border-radius: 0; }
.readout { flex: none; text-align: center; }
</style>
