<script setup>
// Graph maker: count things with the class (tap + and −), then show them as a bar graph, a pictograph
// with a key, a circle graph with each part's share, or a line graph (the groups in order, for a change
// over time); or record numbers on a line plot. Titles and labels are typed straight in.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { niceStep, axisTop } from '../../kit/data/graph.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#2B5CE6', '#E8611B', '#12A05A', '#8A3FE0', '#E0A106', '#E13A8A', '#0E9E9A', '#5B4BE0'];
const SYMBOLS = ['⭐', '🙂', '🍎', '⚽', '📚', '🌧️', '🐟', '❤️'];
const sample = tl('widgets.graph.sample').map((line) => { const [label, n] = line.split('|'); return { label: label.trim(), n: Number(n) || 0 }; });
const s = useWidgetState(props, { mode: 'bar', title: t('widgets.graph.sampleTitle'), rows: sample, symbol: '🌧️', per: 1, xLabel: '', yLabel: t('widgets.graph.count'), plot: { from: 0, to: 10, counts: {} } });

function bump(i, d) { const rows = s.rows.map((r) => ({ ...r })); rows[i].n = Math.max(0, Math.min(999, rows[i].n + d)); s.rows = rows; }
function rename(i, v) { const rows = s.rows.map((r) => ({ ...r })); rows[i].label = v.slice(0, 24); s.rows = rows; }
function addRow() { if (s.rows.length < 8) s.rows = [...s.rows, { label: t('widgets.graph.newRow', { n: s.rows.length + 1 }), n: 0 }]; }
function removeRow(i) { if (s.rows.length > 1) s.rows = s.rows.filter((_, k) => k !== i); }
const total = computed(() => s.rows.reduce((a, r) => a + r.n, 0));

// Bar graph geometry (SVG units)
const VW = 640, VH = 380, L = 64, B = 58, T = 20, R = 16;
const max = computed(() => Math.max(1, ...s.rows.map((r) => r.n)));
const step = computed(() => niceStep(max.value));
const top = computed(() => axisTop(max.value, step.value));
const gridValues = computed(() => Array.from({ length: Math.floor(top.value / step.value) + 1 }, (_, k) => k * step.value));
const yOf = (v) => VH - B - ((VH - B - T) * v) / top.value;
const slot = computed(() => (VW - L - R) / s.rows.length);

// Pictograph: one symbol stands for `per` things; a part symbol shows what's left over.
const picto = computed(() => s.rows.map((r) => {
  const whole = Math.floor(r.n / s.per), part = (r.n % s.per) / s.per;
  return { ...r, whole, part };
}));

// Line plot: an × above a number for each time it comes up.
const plotFrom = computed(() => Math.round(Number(s.plot.from) || 0));
const plotTo = computed(() => Math.max(plotFrom.value + 1, Math.min(plotFrom.value + 30, Math.round(Number(s.plot.to) || 0))));
const plotNumbers = computed(() => Array.from({ length: plotTo.value - plotFrom.value + 1 }, (_, k) => plotFrom.value + k));
const countAt = (v) => s.plot.counts[v] || 0;
function plotBump(v, d) { s.plot = { ...s.plot, counts: { ...s.plot.counts, [v]: Math.max(0, Math.min(20, countAt(v) + d)) } }; }
const plotMax = computed(() => Math.max(4, ...plotNumbers.value.map(countAt)));

// Circle graph: each group's share of the whole, from the top, clockwise.
const PR = 170, PC = 200;
const slices = computed(() => {
  if (!total.value) return [];
  let a = -Math.PI / 2;
  return s.rows.map((r, i) => {
    const share = r.n / total.value;
    const from = a, to = a + share * 2 * Math.PI;
    a = to;
    const pt = (ang, rad = PR) => [PC + rad * Math.cos(ang), PC + rad * Math.sin(ang)];
    const [x0, y0] = pt(from), [x1, y1] = pt(to), [lx, ly] = pt((from + to) / 2, PR * 0.64);
    const d = share >= 0.9999 ? null : `M${PC},${PC} L${x0},${y0} A${PR},${PR} 0 ${share > 0.5 ? 1 : 0} 1 ${x1},${y1} Z`;
    return { ...r, i, share, d, lx, ly, pct: Math.round(share * 100) };
  }).filter((x) => x.n > 0);
});
// Line graph: the groups in order along the bottom, each count a point, joined.
const points = computed(() => s.rows.map((r, i) => [L + slot.value * i + slot.value / 2, yOf(r.n)]));
</script>

<template>
  <div class="gm">
    <div class="bar">
      <button v-for="m in ['bar', 'picto', 'pie', 'trend', 'line']" :key="m" class="w-btn opt" :class="{ on: s.mode === m }" :aria-pressed="s.mode === m" @click="s.mode = m">{{ t('widgets.graph.modes.' + m) }}</button>
      <template v-if="s.mode === 'picto'">
        <select v-model="s.symbol" class="w-input" :aria-label="t('widgets.graph.symbol')"><option v-for="x in SYMBOLS" :key="x" :value="x">{{ x }}</option></select>
        <label class="field">{{ t('widgets.graph.eachIs') }} <select v-model.number="s.per" class="w-input" :aria-label="t('widgets.graph.eachIs')"><option v-for="n in [1, 2, 5, 10]" :key="n" :value="n">{{ n }}</option></select></label>
      </template>
      <template v-if="s.mode === 'line'">
        <label class="field">{{ t('widgets.graph.from') }} <input v-model.number="s.plot.from" type="number" class="w-input num" :aria-label="t('widgets.graph.from')" /></label>
        <label class="field">{{ t('widgets.graph.to') }} <input v-model.number="s.plot.to" type="number" class="w-input num" :aria-label="t('widgets.graph.to')" /></label>
      </template>
    </div>
    <input v-model="s.title" class="title" :aria-label="t('widgets.graph.titleLabel')" />

    <div v-if="s.mode !== 'line'" class="main">
      <svg v-if="s.mode === 'pie'" class="chart" viewBox="0 0 400 400" role="img" :aria-label="t('widgets.graph.summary', { title: s.title, items: slices.map((x) => x.label + ' ' + x.n + ' (' + x.pct + ' %)').join(', ') })">
        <circle v-if="!slices.length" :cx="PC" :cy="PC" :r="PR" class="pie-empty" />
        <text v-if="!slices.length" :x="PC" :y="PC + 6" text-anchor="middle" class="tick">{{ t('widgets.graph.nothingYet') }}</text>
        <g v-for="x in slices" :key="x.i" class="slice">
          <circle v-if="!x.d" :cx="PC" :cy="PC" :r="PR" :fill="COLOURS[x.i % COLOURS.length]" />
          <path v-else :d="x.d" :fill="COLOURS[x.i % COLOURS.length]" />
          <text v-if="x.share >= 0.07" :x="x.lx" :y="x.ly + 7" text-anchor="middle" class="pie-label">{{ x.pct }} %</text>
        </g>
      </svg>
      <svg v-else-if="s.mode === 'bar' || s.mode === 'trend'" class="chart" :viewBox="`0 0 ${VW} ${VH}`" role="img" :aria-label="t('widgets.graph.summary', { title: s.title, items: s.rows.map((r) => r.label + ' ' + r.n).join(', ') })">
        <g v-for="v in gridValues" :key="v">
          <line :x1="L" :x2="VW - R" :y1="yOf(v)" :y2="yOf(v)" class="grid-line" />
          <text :x="L - 10" :y="yOf(v) + 6" text-anchor="end" class="tick">{{ v }}</text>
        </g>
        <polyline v-if="s.mode === 'trend'" :points="points.map((p) => p.join(',')).join(' ')" class="trend" />
        <g v-for="(r, i) in s.rows" :key="i">
          <circle v-if="s.mode === 'trend'" :cx="points[i][0]" :cy="points[i][1]" r="7" :fill="COLOURS[0]" class="dot" />
          <rect v-else :x="L + slot * i + slot * 0.18" :y="yOf(r.n)" :width="slot * 0.64" :height="Math.max(0, VH - B - yOf(r.n))" :fill="COLOURS[i % COLOURS.length]" rx="4" />
          <text v-if="r.n" :x="L + slot * i + slot / 2" :y="yOf(r.n) - 8" text-anchor="middle" class="value">{{ r.n }}</text>
          <text :x="L + slot * i + slot / 2" :y="VH - B + 26" text-anchor="middle" class="cat">{{ r.label }}</text>
        </g>
        <line :x1="L" :x2="VW - R" :y1="VH - B" :y2="VH - B" class="axis" />
        <line :x1="L" :x2="L" :y1="T" :y2="VH - B" class="axis" />
        <text :x="18" :y="(VH - B + T) / 2" text-anchor="middle" class="axis-label" :transform="`rotate(-90 18 ${(VH - B + T) / 2})`">{{ s.yLabel }}</text>
      </svg>
      <div v-else class="picto" role="img" :aria-label="t('widgets.graph.summary', { title: s.title, items: s.rows.map((r) => r.label + ' ' + r.n).join(', ') })">
        <div v-for="(r, i) in picto" :key="i" class="p-row">
          <span class="p-label">{{ r.label }}</span>
          <span class="p-symbols"><span v-for="k in r.whole" :key="k" class="sym">{{ s.symbol }}</span><span v-if="r.part" class="sym part" :style="{ width: (r.part * 1.25) + 'em' }">{{ s.symbol }}</span></span>
        </div>
        <div class="key">{{ t('widgets.graph.key', { symbol: s.symbol, n: s.per }) }}</div>
      </div>
      <div class="table">
        <div v-for="(r, i) in s.rows" :key="i" class="t-row">
          <span class="swatch" :style="{ background: COLOURS[i % COLOURS.length] }" aria-hidden="true"></span>
          <input v-keep-typing class="t-label" :value="r.label" :aria-label="t('widgets.graph.rowName', { n: i + 1 })" @change="rename(i, $event.target.value)" />
          <button class="w-btn round sm" :aria-label="t('widgets.graph.less', { label: r.label })" @click="bump(i, -1)">−</button>
          <span class="t-n">{{ r.n }}</span>
          <button class="w-btn round sm" :aria-label="t('widgets.graph.more', { label: r.label })" @click="bump(i, 1)">+</button>
          <button class="x" :aria-label="t('widgets.graph.remove', { label: r.label })" :disabled="s.rows.length < 2" @click="removeRow(i)">×</button>
        </div>
        <div class="t-foot">
          <button class="w-btn sm" :disabled="s.rows.length >= 8" @click="addRow">{{ t('widgets.graph.addRow') }}</button>
          <span class="w-muted">{{ t('widgets.graph.total', { n: total }) }}</span>
        </div>
      </div>
    </div>

    <div v-else class="lineplot">
      <div class="lp-cols">
        <div v-for="v in plotNumbers" :key="v" class="lp-col">
          <button class="lp-stack" :aria-label="t('widgets.graph.addMark', { n: v, count: countAt(v) })" @click="plotBump(v, 1)">
            <span v-for="k in countAt(v)" :key="k" class="mark" :style="{ height: (100 / plotMax) + '%' }">×</span>
          </button>
          <span class="lp-num">{{ v }}</span>
          <button class="lp-minus" :aria-label="t('widgets.graph.removeMark', { n: v })" :disabled="!countAt(v)" @click="plotBump(v, -1)">−</button>
        </div>
      </div>
      <div class="w-muted">{{ t('widgets.graph.plotHelp') }}</div>
    </div>
  </div>
</template>

<style scoped>
.gm { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); min-height: 2em; padding: .25em .55em; }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.8cqmin, 16px)/1 var(--font); color: var(--muted); }
.num { width: 4em; }
.title { flex: none; border: none; background: none; text-align: center; font: 800 clamp(13px, 4.6cqmin, 32px)/1.2 var(--font-head); color: var(--ink); }
.main { flex: 1; min-height: 0; display: flex; gap: 2cqmin; }
.chart { flex: 1; min-width: 0; height: 100%; }
.grid-line { stroke: #E3E6EC; stroke-width: 1.5; }
.trend { fill: none; stroke: #2B5CE6; stroke-width: 4; stroke-linejoin: round; }
.dot { stroke: #fff; stroke-width: 2; }
.pie-empty { fill: var(--cloud); stroke: var(--line-strong); stroke-width: 2; }
.slice path, .slice circle { stroke: #fff; stroke-width: 3; }
.pie-label { font: 800 22px var(--font-head); fill: #fff; paint-order: stroke; stroke: rgba(0,0,0,.25); stroke-width: 3; }
.axis { stroke: #131722; stroke-width: 3; }
.tick { font: 600 16px var(--font); fill: #3C424B; }
.value { font: 800 18px var(--font-head); fill: #131722; }
.cat { font: 700 16px var(--font); fill: #131722; }
.axis-label { font: 700 16px var(--font); fill: #3C424B; }
.picto { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 1cqmin; overflow: hidden; }
.p-row { display: flex; align-items: center; gap: 1.5cqmin; border-bottom: 1px solid var(--line); padding-bottom: .5cqmin; }
.p-label { flex: 0 0 22%; font: 700 clamp(10px, 3.2cqmin, 20px)/1.1 var(--font); text-align: right; }
.p-symbols { display: flex; flex-wrap: wrap; gap: .1em; font-size: clamp(12px, 4.6cqmin, 34px); line-height: 1.1; }
.sym.part { display: inline-block; overflow: hidden; white-space: nowrap; }
.key { align-self: flex-end; padding: .3em .7em; border-radius: .5em; background: var(--cloud); font: 700 clamp(10px, 3cqmin, 18px)/1.2 var(--font); }
.table { flex: 0 0 34%; display: flex; flex-direction: column; gap: .6cqmin; overflow: auto; }
.t-row { display: flex; align-items: center; gap: .5em; }
.swatch { width: .9em; height: .9em; border-radius: .2em; flex: none; }
.t-label { flex: 1; min-width: 0; border: 1px solid var(--line); border-radius: .4em; padding: .2em .4em; font: 600 clamp(10px, 2.8cqmin, 16px)/1.2 var(--font); background: var(--surface); }
.t-n { min-width: 1.8em; text-align: center; font: 800 clamp(11px, 3.2cqmin, 19px)/1 var(--font-head); }
.sm { font-size: clamp(10px, 2.8cqmin, 16px); }
.x { width: 1.6em; height: 1.6em; border-radius: .4em; color: var(--muted); }
.x:hover:not(:disabled) { background: var(--cloud); color: var(--ink); }
.t-foot { display: flex; align-items: center; justify-content: space-between; gap: 1em; margin-top: .4em; font-size: clamp(10px, 2.8cqmin, 16px); }
.lineplot { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 1cqmin; }
.lp-cols { flex: 1; min-height: 0; display: flex; align-items: stretch; border-bottom: .5cqmin solid var(--ink); }
.lp-col { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; }
.lp-stack { flex: 1; width: 100%; display: flex; flex-direction: column-reverse; align-items: center; padding: 0; border: none; background: none; border-radius: .4em; }
.lp-stack:hover { background: var(--cloud); }
.mark { display: grid; place-items: center; max-height: 14cqmin; font: 800 clamp(12px, 4.6cqmin, 34px)/1 var(--font-head); color: #2B5CE6; }
.lp-num { font: 700 clamp(10px, 3cqmin, 18px)/1.4 var(--font); }
.lp-minus { width: 1.6em; height: 1.4em; border-radius: .3em; color: var(--muted); font-size: clamp(10px, 2.8cqmin, 16px); }
</style>
