<script setup>
// Arrays and the area model: rows × columns of dots, or a rectangle with a grid. Tap between rows or
// columns to split it, and the parts show the distributive property (4 × 7 = 4 × 5 + 4 × 2).
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { rows: 4, cols: 7, splitRow: 0, splitCol: 0, mode: 'dots', showTotal: true });
const R = computed(() => Math.max(1, Math.min(12, s.rows | 0)));
const C = computed(() => Math.max(1, Math.min(12, s.cols | 0)));
const cell = computed(() => Math.min(360 / C.value, 220 / R.value));
const W = computed(() => C.value * cell.value), H = computed(() => R.value * cell.value);
const sr = computed(() => (s.splitRow > 0 && s.splitRow < R.value ? s.splitRow : 0));
const sc = computed(() => (s.splitCol > 0 && s.splitCol < C.value ? s.splitCol : 0));
const parts = computed(() => {
  const rs = sr.value ? [sr.value, R.value - sr.value] : [R.value];
  const cs = sc.value ? [sc.value, C.value - sc.value] : [C.value];
  return rs.flatMap((r) => cs.map((c) => ({ r, c })));
});
const equation = computed(() => {
  const total = R.value * C.value;
  const split = parts.value.length > 1 ? ' = ' + parts.value.map((p) => `${p.r} × ${p.c}`).join(' + ') : '';
  return `${R.value} × ${C.value}${split} = ${s.showTotal ? total : '?'}`;
});
const FILL = ['#DCE7FF', '#FFE3D6', '#DFF3E6', '#F2E2FF'];
const quadFill = (r, c) => FILL[(r >= sr.value && sr.value ? 2 : 0) + (c >= sc.value && sc.value ? 1 : 0)];
const toggleRow = (k) => { s.splitRow = s.splitRow === k ? 0 : k; };
const toggleCol = (k) => { s.splitCol = s.splitCol === k ? 0 : k; };
</script>

<template>
  <div class="ar w-fill">
    <div class="bar">
      <label class="field">{{ t('widgets.arrays.rows') }} <input v-model.number="s.rows" type="number" min="1" max="12" class="w-input num" :aria-label="t('widgets.arrays.rows')" /></label>
      <label class="field">{{ t('widgets.arrays.cols') }} <input v-model.number="s.cols" type="number" min="1" max="12" class="w-input num" :aria-label="t('widgets.arrays.cols')" /></label>
      <select v-model="s.mode" class="w-input" :aria-label="t('widgets.arrays.mode')"><option v-for="m in ['dots', 'area']" :key="m" :value="m">{{ t('widgets.arrays.modes.' + m) }}</option></select>
      <button class="w-btn" :disabled="!sr && !sc" @click="s.splitRow = 0; s.splitCol = 0">{{ t('widgets.arrays.unsplit') }}</button>
      <button class="w-btn" @click="s.showTotal = !s.showTotal">{{ s.showTotal ? t('widgets.arrays.hideTotal') : t('widgets.arrays.showTotal') }}</button>
    </div>
    <svg class="grid" :viewBox="`-30 -30 ${W + 60} ${H + 60}`" role="img" :aria-label="equation">
      <template v-if="s.mode === 'area'">
        <rect v-for="(_, i) in R * C" :key="'a' + i" :x="(i % C) * cell" :y="Math.floor(i / C) * cell" :width="cell" :height="cell" :fill="quadFill(Math.floor(i / C), i % C)" stroke="#8592AD" stroke-width="1" />
      </template>
      <template v-else>
        <circle v-for="(_, i) in R * C" :key="'d' + i" :cx="(i % C) * cell + cell / 2" :cy="Math.floor(i / C) * cell + cell / 2" :r="cell * 0.32" :fill="['#2B5CE6', '#E8611B', '#12A05A', '#8A3FE0'][(Math.floor(i / C) >= sr && sr ? 2 : 0) + ((i % C) >= sc && sc ? 1 : 0)]" />
      </template>
      <line v-if="sr" :x1="-8" :x2="W + 8" :y1="sr * cell" :y2="sr * cell" stroke="#131722" stroke-width="3" stroke-dasharray="8 5" />
      <line v-if="sc" :y1="-8" :y2="H + 8" :x1="sc * cell" :x2="sc * cell" stroke="#131722" stroke-width="3" stroke-dasharray="8 5" />
      <!-- tap targets between rows and between columns -->
      <rect v-for="k in C - 1" :key="'gc' + k" :x="k * cell - 6" y="-26" width="12" height="22" rx="4" class="gap" role="button" :aria-label="t('widgets.arrays.gapCol', { n: k })" @click="toggleCol(k)" />
      <rect v-for="k in R - 1" :key="'gr' + k" x="-26" :y="k * cell - 6" width="22" height="12" rx="4" class="gap" role="button" :aria-label="t('widgets.arrays.gapRow', { n: k })" @click="toggleRow(k)" />
    </svg>
    <div class="eq" aria-live="polite">{{ equation }}</div>
    <div class="w-muted small">{{ t('widgets.arrays.splitHelp') }}</div>
  </div>
</template>

<style scoped>
.bar { display: flex; flex-wrap: wrap; gap: 1cqmin; justify-content: center; align-items: center; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 18px); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3.2cqmin, 18px)/1 var(--font); color: var(--muted); }
.num { width: 3.6em; }
.grid { flex: 1 1 0; min-height: 0; width: 100%; } /* basis 0: the drawing never pushes the equation out */
.gap { fill: transparent; stroke: #C4CAD6; stroke-dasharray: 3 3; cursor: pointer; }
.gap:hover { fill: #E3E6EC; stroke: #8592AD; }
.eq { font: 800 clamp(12px, 6cqmin, 40px)/1.2 var(--font-head); color: var(--ink); font-variant-numeric: tabular-nums; }
.small { font-size: clamp(9px, 3cqmin, 15px); }
</style>
