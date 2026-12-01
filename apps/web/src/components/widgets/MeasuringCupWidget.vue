<script setup>
// Measuring cup: drag the water level (or use the arrow keys, or − and +) and read the millilitres on
// the side; show it in litres too. A 250 mL cup, a 500 mL cup, or 1 or 2 L jugs. Hide the amount to
// practise reading the scale, or pour a random amount.
import { computed, ref } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { ml: 350, size: 1000, litres: false, hideValue: false });

const SIZES = [250, 500, 1000, 2000];
const step = computed(() => (s.size <= 250 ? 10 : s.size <= 500 ? 25 : 50));
const major = computed(() => (s.size <= 500 ? 50 : s.size <= 1000 ? 100 : 250));
const clamp = (v) => Math.max(0, Math.min(s.size, Math.round(v / step.value) * step.value));
const num = (n, d = 0) => n.toLocaleString(currentLocale(), { maximumFractionDigits: d });
const amount = computed(() => `${num(s.ml)} mL` + (s.litres ? ` · ${num(s.ml / 1000, 3)} L` : ''));

// the drawing: the cup's inside is from y=100 (full) to y=900 (empty)
const TOP = 100, BOTTOM = 900;
const yOf = (ml) => BOTTOM - (ml / s.size) * (BOTTOM - TOP);
const ticks = computed(() => {
  const out = [];
  for (let ml = step.value; ml <= s.size; ml += step.value) out.push({ ml, y: yOf(ml), big: ml % major.value === 0 });
  return out;
});
const label = (ml) => (s.litres ? `${num(ml / 1000, 3)} L` : `${num(ml)}`);

const svg = ref(null);
let dragging = false;
function setFrom(e) {
  const r = svg.value.getBoundingClientRect();
  const y = ((e.clientY - r.top) / r.height) * 1000;
  s.ml = clamp(((BOTTOM - y) / (BOTTOM - TOP)) * s.size);
}
function down(e) { dragging = true; e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); setFrom(e); }
function move(e) { if (dragging) setFrom(e); }
function up() { dragging = false; }
function key(e) {
  const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
  if (d) { e.preventDefault(); s.ml = clamp(s.ml + d * step.value); }
}
function random() { s.ml = clamp(Math.random() * s.size); }
function setSize(v) { s.size = Number(v); s.ml = clamp(s.ml); }
</script>

<template>
  <div class="mc">
    <div class="bar">
      <select :value="s.size" class="w-input" :aria-label="t('widgets.measuringCup.size')" @change="setSize($event.target.value)">
        <option v-for="n in SIZES" :key="n" :value="n">{{ n >= 1000 ? num(n / 1000) + ' L' : n + ' mL' }}</option>
      </select>
      <label class="w-muted opt"><input v-model="s.litres" type="checkbox" /> {{ t('widgets.measuringCup.litres') }}</label>
    </div>
    <div class="body">
      <svg ref="svg" class="cup" viewBox="0 0 600 1000" role="slider" tabindex="0" :aria-label="t('widgets.measuringCup.label')" :aria-valuemin="0" :aria-valuemax="s.size" :aria-valuenow="s.ml" :aria-valuetext="amount"
        @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @keydown="key">
        <clipPath :id="'cup-' + widget.id"><path d="M150,60 L450,60 L430,930 Q430,960 400,960 L200,960 Q170,960 170,930 Z" /></clipPath>
        <g :clip-path="`url(#cup-${widget.id})`">
          <rect x="0" :y="yOf(s.ml)" width="600" :height="1000 - yOf(s.ml)" class="water" />
          <path :d="`M0,${yOf(s.ml)} Q150,${yOf(s.ml) - 12} 300,${yOf(s.ml)} T600,${yOf(s.ml)}`" class="surface" />
        </g>
        <path d="M150,60 L450,60 L430,930 Q430,960 400,960 L200,960 Q170,960 170,930 Z" class="glass" />
        <path d="M450,180 Q560,200 540,420 Q530,560 440,600" class="handle" />
        <g v-for="tk in ticks" :key="tk.ml">
          <line :x1="175" :x2="tk.big ? 255 : 215" :y1="tk.y" :y2="tk.y" class="tick" />
          <text v-if="tk.big" x="262" :y="tk.y + 10" class="num">{{ label(tk.ml) }}</text>
        </g>
      </svg>
      <div class="side">
        <div class="value" aria-live="polite">
          <template v-if="!s.hideValue">{{ num(s.ml) }}<span class="unit">mL</span></template>
          <template v-else>?</template>
        </div>
        <div v-if="s.litres && !s.hideValue" class="w-muted">{{ num(s.ml / 1000, 3) }} L</div>
        <div class="w-row">
          <button class="w-btn round" :aria-label="t('widgets.measuringCup.less')" @click="s.ml = clamp(s.ml - step)">−</button>
          <button class="w-btn round" :aria-label="t('widgets.measuringCup.more')" @click="s.ml = clamp(s.ml + step)">+</button>
        </div>
        <button class="w-btn" @click="s.hideValue = !s.hideValue">{{ s.hideValue ? t('widgets.measuringCup.show') : t('widgets.measuringCup.hide') }}</button>
        <button class="w-btn" @click="random">🎲 {{ t('widgets.measuringCup.random') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mc { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; }
.bar { flex: none; display: flex; flex-wrap: wrap; gap: 1.5cqmin; align-items: center; }
.opt { display: inline-flex; align-items: center; gap: .3em; }
.body { flex: 1; min-height: 0; display: flex; gap: 3cqmin; }
.cup { flex: 1; min-width: 0; height: 100%; touch-action: none; cursor: ns-resize; outline: none; }
.cup:focus-visible .glass { stroke: var(--signal); }
.glass { fill: rgba(220, 235, 250, .25); stroke: #3d4650; stroke-width: 6; stroke-linejoin: round; }
.handle { fill: none; stroke: #3d4650; stroke-width: 22; stroke-linecap: round; }
.water { fill: #7cc4f2; opacity: .85; }
.surface { fill: none; stroke: #3d9ad6; stroke-width: 5; }
.tick { stroke: #1d2530; stroke-width: 4; }
.num { font: 700 34px var(--font); fill: #1d2530; }
.side { flex: none; width: 38%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; }
.value { font: 800 clamp(20px, 12cqmin, 90px)/1 var(--font-head); font-variant-numeric: tabular-nums; }
.unit { font-size: .4em; margin-left: .15em; }
</style>
