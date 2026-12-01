<script setup>
// Number line: whole numbers, fractions or decimals between two numbers (negatives too). Tap a mark,
// then another, to draw a jump labelled with the difference. "Hide labels" turns it into a quiz: tap
// a mark to reveal what it is.
import { ref, computed, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const VW = 1000, VH = 260, LINE_Y = 176, PAD = 44;
const s = useWidgetState(props, { mode: 'whole', from: 0, to: 10, parts: 4, jumps: [], hideLabels: false, revealed: [] });
const pending = ref(null);

// Every mark is a whole number of "steps" from the start, so there's no floating-point drift.
const den = computed(() => (s.mode === 'fraction' ? Math.max(2, Math.min(12, s.parts | 0)) : s.mode === 'decimal' ? 10 : 1));
const from = computed(() => Math.round(Number(s.from) || 0));
const to = computed(() => Math.max(from.value + 1, Math.round(Number(s.to) || 0)));
const count = computed(() => Math.min(120, (to.value - from.value) * den.value)); // number of steps
const x = (k) => PAD + (k / count.value) * (VW - 2 * PAD);
const isWhole = (k) => k % den.value === 0;

function format(steps) { // a value given in steps from zero
  const d = den.value;
  if (d === 1) return String(steps);
  if (s.mode === 'decimal') return (steps / 10).toLocaleString(currentLocale(), { maximumFractionDigits: 1 });
  const sign = steps < 0 ? '−' : '';
  const a = Math.abs(steps), whole = Math.floor(a / d), rest = a % d;
  if (!rest) return sign + whole;
  return sign + (whole ? whole + ' ' : '') + rest + '/' + d;
}
const label = (k) => format(from.value * den.value + k);
const marks = computed(() => Array.from({ length: count.value + 1 }, (_, k) => ({ k, x: x(k), whole: isWhole(k), text: label(k) })));
const showLabel = (k) => !s.hideLabels || s.revealed.includes(k);
const markWidth = computed(() => (VW - 2 * PAD) / count.value);
// Label every mark when there's room; otherwise the whole numbers only.
const labelAll = computed(() => markWidth.value >= 34);

watch(() => [s.mode, s.from, s.to, s.parts].join('|'), () => { s.jumps = []; s.revealed = []; pending.value = null; });

function tap(k) {
  if (s.hideLabels) { s.revealed = s.revealed.includes(k) ? s.revealed.filter((x) => x !== k) : [...s.revealed, k]; return; }
  if (pending.value === null) { pending.value = k; return; }
  if (k !== pending.value) s.jumps = [...s.jumps, { a: pending.value, b: k }];
  pending.value = null;
}
const arcs = computed(() => s.jumps.filter((j) => j.a <= count.value && j.b <= count.value).map((j) => {
  const xa = x(j.a), xb = x(j.b), h = 24 + Math.min(110, Math.abs(xb - xa) * 0.32);
  const diff = j.b - j.a;
  return { d: `M ${xa} ${LINE_Y - 8} Q ${(xa + xb) / 2} ${LINE_Y - 8 - 2 * h} ${xb} ${LINE_Y - 8}`, lx: (xa + xb) / 2, ly: LINE_Y - 14 - h, text: (diff > 0 ? '+' : '') + format(diff), back: diff < 0 };
}));
</script>

<template>
  <div class="nl">
    <div class="bar">
      <select v-model="s.mode" class="w-input" :aria-label="t('widgets.common.mode')">
        <option v-for="m in ['whole', 'fraction', 'decimal']" :key="m" :value="m">{{ t('widgets.numberLine.modes.' + m) }}</option>
      </select>
      <label class="field">{{ t('widgets.numberLine.from') }} <input v-model.number="s.from" type="number" class="w-input num" :aria-label="t('widgets.numberLine.from')" /></label>
      <label class="field">{{ t('widgets.numberLine.to') }} <input v-model.number="s.to" type="number" class="w-input num" :aria-label="t('widgets.numberLine.to')" /></label>
      <label v-if="s.mode === 'fraction'" class="field">{{ t('widgets.numberLine.parts') }}
        <select v-model.number="s.parts" class="w-input" :aria-label="t('widgets.numberLine.parts')"><option v-for="n in [2, 3, 4, 5, 6, 8, 10, 12]" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <button class="w-btn" :aria-pressed="s.hideLabels" @click="s.hideLabels = !s.hideLabels; s.revealed = []">{{ s.hideLabels ? t('widgets.numberLine.showLabels') : t('widgets.numberLine.hideLabels') }}</button>
      <button class="w-btn" :disabled="!s.jumps.length" @click="s.jumps = s.jumps.slice(0, -1)">{{ t('widgets.numberLine.undoJump') }}</button>
      <button class="w-btn" :disabled="!s.jumps.length" @click="s.jumps = []">{{ t('widgets.numberLine.clearJumps') }}</button>
    </div>
    <div class="w-muted help" aria-live="polite">{{ pending !== null ? t('widgets.numberLine.jumpFrom', { n: label(pending) }) : s.hideLabels ? '' : t('widgets.numberLine.jumpHelp') }}</div>
    <svg class="line" :viewBox="`0 0 ${VW} ${VH}`" preserveAspectRatio="xMidYMid meet" role="group" :aria-label="t('widgets.numberLine.line', { from: label(0), to: label(count) })">
      <g v-for="a in arcs" :key="a.d">
        <path :d="a.d" fill="none" :stroke="a.back ? '#E13A8A' : '#2B5CE6'" stroke-width="4" stroke-linecap="round" />
        <text :x="a.lx" :y="a.ly" text-anchor="middle" class="jump" :fill="a.back ? '#B0246A' : '#1F45B4'">{{ a.text }}</text>
      </g>
      <line :x1="PAD - 20" :x2="VW - PAD + 20" :y1="LINE_Y" :y2="LINE_Y" stroke="#131722" stroke-width="4" stroke-linecap="round" />
      <g v-for="m in marks" :key="m.k" class="mark" role="button" :aria-label="t('widgets.numberLine.mark', { n: showLabel(m.k) ? m.text : t('widgets.numberLine.hidden') })" tabindex="0"
        @click="tap(m.k)" @keydown.enter.prevent="tap(m.k)" @keydown.space.prevent="tap(m.k)">
        <rect :x="m.x - markWidth / 2" :y="LINE_Y - 70" :width="markWidth" height="140" fill="transparent" />
        <line :x1="m.x" :x2="m.x" :y1="LINE_Y - (m.whole ? 16 : 10)" :y2="LINE_Y + (m.whole ? 16 : 10)" stroke="#131722" :stroke-width="m.whole ? 4 : 2.5" />
        <circle v-if="pending === m.k" :cx="m.x" :cy="LINE_Y" r="10" fill="#2B5CE6" />
        <text v-if="(m.whole || labelAll) && showLabel(m.k)" :x="m.x" :y="LINE_Y + 50" text-anchor="middle" :class="m.whole ? 'num-big' : 'num-small'">{{ m.text }}</text>
        <text v-else-if="(m.whole || labelAll) && !showLabel(m.k)" :x="m.x" :y="LINE_Y + 50" text-anchor="middle" class="num-hidden">?</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.nl { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 2cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 18px); min-height: 2em; padding: .3em .6em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3.2cqmin, 18px)/1 var(--font); color: var(--muted); }
.num { width: 4.5em; }
.help { flex: none; min-height: 1.3em; }
.line { flex: 1 1 0; min-height: 0; width: 100%; }
.mark { cursor: pointer; outline: none; }
.mark:focus-visible rect { fill: rgba(43, 92, 230, .12); }
.num-big { font: 800 30px var(--font-head); fill: #131722; }
.num-small { font: 700 21px var(--font-head); fill: #3C424B; }
.num-hidden { font: 800 26px var(--font-head); fill: #9AA4B6; }
.jump { font: 800 26px var(--font-head); }
</style>
