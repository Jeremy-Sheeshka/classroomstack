<script setup>
// Thermometer: drag the red line (or use the arrow keys, or − and +) to set a temperature, below zero
// too; read it in °C, with °F beside it if you like. Hide the number to practise reading the scale, or
// choose a random temperature. Marks for water freezing, a warm room and body temperature.
import { computed, ref } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { c: 20, range: 'winter', fahrenheit: false, hideValue: false, marks: true });

const RANGES = { winter: [-40, 40], summer: [-10, 50], lab: [0, 100] };
const lo = computed(() => RANGES[s.range][0]);
const hi = computed(() => RANGES[s.range][1]);
const clamp = (v) => Math.max(lo.value, Math.min(hi.value, Math.round(v)));
const f = (c) => Math.round(c * 9 / 5 + 32);
const num = (n) => n.toLocaleString(currentLocale()).replace('-', '−');
const reading = computed(() => `${num(s.c)} °C` + (s.fahrenheit ? ` · ${num(f(s.c))} °F` : ''));

// the drawing: a tube 0..1000 high, the bulb below it
const TOP = 30, BOTTOM = 830;
const yOf = (c) => BOTTOM - ((c - lo.value) / (hi.value - lo.value)) * (BOTTOM - TOP);
const ticks = computed(() => {
  const out = [];
  for (let c = lo.value; c <= hi.value; c++) if (c % 2 === 0) out.push({ c, y: yOf(c), big: c % 10 === 0 });
  return out;
});
const MARKS = computed(() => [[0, t('widgets.thermometer.freezes')], [20, t('widgets.thermometer.room')], [37, t('widgets.thermometer.body')], [100, t('widgets.thermometer.boils')]].filter(([c]) => c >= lo.value && c <= hi.value));

const svg = ref(null);
let dragging = false;
function setFrom(e) {
  const r = svg.value.getBoundingClientRect();
  const y = ((e.clientY - r.top) / r.height) * 1000;
  s.c = clamp(lo.value + ((BOTTOM - y) / (BOTTOM - TOP)) * (hi.value - lo.value));
}
function down(e) { dragging = true; e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); setFrom(e); }
function move(e) { if (dragging) setFrom(e); }
function up() { dragging = false; }
function key(e) {
  const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
  if (d) { e.preventDefault(); s.c = clamp(s.c + d); }
}
function random() { s.c = clamp(lo.value + Math.floor(Math.random() * (hi.value - lo.value + 1))); }
function setRange(r) { s.range = r; s.c = clamp(s.c); }
</script>

<template>
  <div class="th">
    <div class="bar">
      <select :value="s.range" class="w-input" :aria-label="t('widgets.thermometer.scale')" @change="setRange($event.target.value)">
        <option value="winter">−40 °C … 40 °C</option>
        <option value="summer">−10 °C … 50 °C</option>
        <option value="lab">0 °C … 100 °C</option>
      </select>
      <label class="w-muted opt"><input v-model="s.fahrenheit" type="checkbox" /> °F</label>
      <label class="w-muted opt"><input v-model="s.marks" type="checkbox" /> {{ t('widgets.thermometer.marks') }}</label>
    </div>
    <div class="body">
      <svg ref="svg" class="tube" viewBox="0 0 400 1000" role="slider" tabindex="0" :aria-label="t('widgets.thermometer.label')" :aria-valuemin="lo" :aria-valuemax="hi" :aria-valuenow="s.c" :aria-valuetext="reading"
        @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @keydown="key">
        <rect x="170" y="10" width="60" height="850" rx="30" class="glass" />
        <circle cx="200" cy="900" r="70" class="glass" />
        <rect x="185" :y="yOf(s.c)" width="30" :height="BOTTOM + 70 - yOf(s.c)" class="mercury" />
        <circle cx="200" cy="900" r="56" class="mercury" />
        <g v-for="tk in ticks" :key="tk.c">
          <line :x1="tk.big ? 120 : 140" :x2="165" :y1="tk.y" :y2="tk.y" class="tick" />
          <text v-if="tk.big" x="110" :y="tk.y + 10" class="num" text-anchor="end">{{ num(tk.c) }}</text>
          <template v-if="s.fahrenheit && tk.big">
            <line x1="235" x2="255" :y1="tk.y" :y2="tk.y" class="tick" />
            <text x="265" :y="tk.y + 10" class="num f">{{ num(f(tk.c)) }}</text>
          </template>
        </g>
        <g v-if="s.marks">
          <g v-for="[c, name] in MARKS" :key="c">
            <line x1="232" x2="300" :y1="yOf(c)" :y2="yOf(c)" class="mark" />
            <text x="305" :y="yOf(c) - 6" class="mark-text">{{ name }}</text>
          </g>
        </g>
        <line x1="160" x2="240" :y1="yOf(s.c)" :y2="yOf(s.c)" class="level" />
      </svg>
      <div class="side">
        <div class="value" aria-live="polite">
          <template v-if="!s.hideValue">{{ num(s.c) }}<span class="unit">°C</span></template>
          <template v-else>?</template>
        </div>
        <div v-if="s.fahrenheit && !s.hideValue" class="w-muted">{{ num(f(s.c)) }} °F</div>
        <div class="w-row">
          <button class="w-btn round" :aria-label="t('widgets.thermometer.colder')" @click="s.c = clamp(s.c - 1)">−</button>
          <button class="w-btn round" :aria-label="t('widgets.thermometer.warmer')" @click="s.c = clamp(s.c + 1)">+</button>
        </div>
        <button class="w-btn" @click="s.hideValue = !s.hideValue">{{ s.hideValue ? t('widgets.thermometer.show') : t('widgets.thermometer.hide') }}</button>
        <button class="w-btn" @click="random">🎲 {{ t('widgets.thermometer.random') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.th { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; }
.bar { flex: none; display: flex; flex-wrap: wrap; gap: 1.5cqmin; align-items: center; }
.opt { display: inline-flex; align-items: center; gap: .3em; }
.body { flex: 1; min-height: 0; display: flex; gap: 3cqmin; align-items: stretch; }
.tube { flex: 1; min-width: 0; height: 100%; touch-action: none; cursor: ns-resize; outline: none; }
.tube:focus-visible .glass { stroke: var(--signal); stroke-width: 6; }
.glass { fill: #f4f7fb; stroke: #3d4650; stroke-width: 4; }
.mercury { fill: #e23b2e; }
.tick { stroke: #3d4650; stroke-width: 3; }
.num { font: 700 30px var(--font); fill: var(--ink); }
.num.f { fill: var(--muted); font-size: 26px; }
.mark { stroke: var(--signal); stroke-width: 3; stroke-dasharray: 6 5; }
.mark-text { font: 600 22px var(--font); fill: var(--signal-ink); }
.level { stroke: var(--ink); stroke-width: 4; }
.side { flex: none; width: 40%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; }
.value { font: 800 clamp(20px, 13cqmin, 96px)/1 var(--font-head); font-variant-numeric: tabular-nums; }
.unit { font-size: .45em; margin-left: .15em; }
</style>
