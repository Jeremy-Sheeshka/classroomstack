<script setup>
// Fraction strips: one whole down to twelfths, stacked so equal lengths line up. Tap pieces to shade
// them and compare; labels can be fractions, decimals or percents.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const ALL = [1, 2, 3, 4, 5, 6, 8, 10, 12];
const COLOURS = { 1: '#5B4BE0', 2: '#2B5CE6', 3: '#0E9E9A', 4: '#12A05A', 5: '#7FA012', 6: '#E0A106', 8: '#E8611B', 10: '#E13A8A', 12: '#8A3FE0' };
const LIGHT_TEXT = new Set([1, 2, 12]); // shaded pieces dark enough for white labels; the rest use dark text
const s = useWidgetState(props, { rows: [1, 2, 3, 4, 6, 8, 12], shaded: {}, label: 'fraction' });
const rows = computed(() => ALL.filter((n) => s.rows.includes(n)));

const isOn = (n, i) => (s.shaded[n] || []).includes(i);
function toggle(n, i) {
  const now = new Set(s.shaded[n] || []);
  if (now.has(i)) now.delete(i); else now.add(i);
  s.shaded = { ...s.shaded, [n]: [...now].sort((a, b) => a - b) };
}
function toggleRow(n) { s.rows = s.rows.includes(n) ? s.rows.filter((x) => x !== n) : [...s.rows, n]; }
const fmt = (n) => {
  if (s.label === 'decimal') return (1 / n).toLocaleString(currentLocale(), { maximumFractionDigits: 3 });
  if (s.label === 'percent') return (100 / n).toLocaleString(currentLocale(), { maximumFractionDigits: 1 }) + '%';
  return n === 1 ? '1' : '1/' + n;
};
</script>

<template>
  <div class="fs">
    <div class="bar">
      <label class="field">{{ t('widgets.fractions.show') }}
        <select v-model="s.label" class="w-input" :aria-label="t('widgets.fractions.show')">
          <option v-for="l in ['fraction', 'decimal', 'percent', 'none']" :key="l" :value="l">{{ t('widgets.fractions.labels.' + l) }}</option>
        </select>
      </label>
      <div class="rowpick" role="group" :aria-label="t('widgets.fractions.rows')">
        <button v-for="n in ALL" :key="n" class="w-btn opt" :class="{ on: s.rows.includes(n) }" :aria-pressed="s.rows.includes(n)" @click="toggleRow(n)">{{ n === 1 ? '1' : '1/' + n }}</button>
      </div>
      <button class="w-btn" :disabled="!Object.values(s.shaded).some((v) => v.length)" @click="s.shaded = {}">{{ t('widgets.fractions.clearShading') }}</button>
    </div>
    <div class="strips">
      <div v-for="n in rows" :key="n" class="strip" :style="{ '--c': COLOURS[n], '--on-text': LIGHT_TEXT.has(n) ? '#fff' : '#111' }">
        <button v-for="i in n" :key="i" class="piece" :class="{ on: isOn(n, i - 1) }" :aria-pressed="isOn(n, i - 1)"
          :aria-label="n === 1 ? t('widgets.fractions.whole') : t('widgets.fractions.piece', { n, i })" @click="toggle(n, i - 1)">
          <span v-if="s.label !== 'none'" class="lbl">{{ fmt(n) }}</span>
        </button>
        <span class="count" :aria-label="t('widgets.fractions.shaded', { n: (s.shaded[n] || []).length, d: n })">{{ (s.shaded[n] || []).length }}/{{ n }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fs { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 2cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3cqmin, 17px)/1 var(--font); color: var(--muted); }
.rowpick { display: flex; flex-wrap: wrap; gap: .5cqmin; }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.strips { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: .8cqmin; }
.strip { flex: 1; min-height: 0; display: flex; align-items: stretch; gap: 0; }
.piece { flex: 1; min-width: 0; display: grid; place-items: center; padding: 0; border: 2px solid color-mix(in srgb, var(--c) 70%, #000); margin-left: -2px; background: color-mix(in srgb, var(--c) 14%, #fff); color: var(--ink); font: 700 clamp(9px, min(4.4cqh, 2.6cqw), 26px)/1 var(--font-head); }
.piece:first-child { margin-left: 0; border-radius: .6cqmin 0 0 .6cqmin; }
.piece:nth-last-child(2) { border-radius: 0 .6cqmin .6cqmin 0; }
.piece.on { background: var(--c); color: var(--on-text); }
.count { width: 3.2em; display: grid; place-items: center; font: 800 clamp(9px, min(4.4cqh, 2.6cqw), 24px)/1 var(--font-head); color: var(--muted); }
</style>
