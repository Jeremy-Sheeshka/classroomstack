<script setup>
// Coordinate grid: plot points by tapping (or typing "3, 4"), join them to make a shape, in the first
// quadrant or all four. "Hidden ships" turns it into a class game: call points like (3, 4) to find
// four ships hidden on the grid.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { placeShips, callPoint } from '../../kit/data/ships.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { mode: 'plot', quadrants: 'first', points: [], join: false, ships: [], called: [], reveal: false });
const root = ref(null);
const typed = ref('');

const range = computed(() => (s.mode === 'ships' ? [0, 8] : s.quadrants === 'four' ? [-6, 6] : [0, 10]));
const lo = computed(() => range.value[0]), hi = computed(() => range.value[1]);
const span = computed(() => hi.value - lo.value);
const V = 600, PAD = 50, step = computed(() => (V - PAD * 2) / span.value);
const X = (x) => PAD + (x - lo.value) * step.value;
const Y = (y) => V - PAD - (y - lo.value) * step.value;
const ticks = computed(() => Array.from({ length: span.value + 1 }, (_, k) => lo.value + k));
const axisX = computed(() => (lo.value < 0 ? 0 : lo.value)), axisY = computed(() => (lo.value < 0 ? 0 : lo.value));
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const key = (x, y) => `${x},${y}`;
const fmt = (x, y) => t('widgets.coords.pair', { x: String(x).replace('-', '−'), y: String(y).replace('-', '−') });

// Hidden ships
if (s.mode === 'ships' && !s.ships.length) s.ships = placeShips(8);
const results = computed(() => {
  const out = new Map();
  const seen = [];
  for (const p of s.called) { out.set(p, callPoint(s.ships, seen, p)); seen.push(p); }
  return out;
});
const sunk = computed(() => s.ships.filter((ship) => ship.every((p) => s.called.includes(p))));
const allSunk = computed(() => s.ships.length > 0 && sunk.value.length === s.ships.length);
// Sunk ships show their outline; "Show the ships" shows the rest too.
const shipPaths = computed(() => s.ships.map((ship) => ({ sunk: ship.every((p) => s.called.includes(p)), pts: ship.map((p) => p.split(',').map(Number)) })).filter((x) => s.reveal || x.sunk));
const lastResult = computed(() => (s.called.length ? results.value.get(s.called[s.called.length - 1]) : ''));

function tapPoint(x, y) {
  const k = key(x, y);
  if (s.mode === 'plot') {
    s.points = s.points.some(([a, b]) => a === x && b === y) ? s.points.filter(([a, b]) => a !== x || b !== y) : [...s.points, [x, y]];
    return;
  }
  if (allSunk.value || s.called.includes(k)) return;
  s.called = [...s.called, k];
  const r = results.value.get(k);
  playSound(r === 'miss' ? 'beep' : 'pop', { volume: r === 'miss' ? 0.15 : 0.6 });
  if (allSunk.value) { celebrate(root.value); playSound('chime', { volume: 0.6 }); }
}
function submitTyped() {
  const m = typed.value.replace(/[−–]/g, '-').match(/^\s*\(?\s*(-?\d+)\s*[,;\s]\s*(-?\d+)\s*\)?\s*$/);
  if (!m) return;
  const x = Number(m[1]), y = Number(m[2]);
  if (x < lo.value || x > hi.value || y < lo.value || y > hi.value) return;
  tapPoint(x, y);
  typed.value = '';
}
function setMode(m) {
  s.mode = m;
  if (m === 'ships' && (!s.ships.length || allSunk.value)) newShips();
}
function newShips() { Object.assign(s, { ships: placeShips(8), called: [], reveal: false }); }
const pointLabel = (x, y) => {
  if (s.mode === 'plot') {
    const i = s.points.findIndex(([a, b]) => a === x && b === y);
    return t('widgets.coords.point', { at: fmt(x, y) }) + (i >= 0 ? ': ' + t('widgets.coords.plotted', { name: LETTERS[i % 26] }) : '');
  }
  const r = results.value.get(key(x, y));
  return t('widgets.coords.point', { at: fmt(x, y) }) + (r ? ': ' + t('widgets.coords.results.' + r) : '');
};
</script>

<template>
  <div ref="root" class="cg">
    <div class="bar">
      <button v-for="m in ['plot', 'ships']" :key="m" class="w-btn opt" :class="{ on: s.mode === m }" :aria-pressed="s.mode === m" @click="setMode(m)">{{ t('widgets.coords.modes.' + m) }}</button>
      <select v-if="s.mode === 'plot'" v-model="s.quadrants" class="w-input" :aria-label="t('widgets.coords.quadrants')"><option value="first">{{ t('widgets.coords.first') }}</option><option value="four">{{ t('widgets.coords.four') }}</option></select>
      <form class="typed" @submit.prevent="submitTyped">
        <input v-model="typed" class="w-input" :placeholder="t('widgets.coords.typeHint')" :aria-label="t('widgets.coords.type')" />
        <button class="w-btn primary" type="submit">{{ s.mode === 'ships' ? t('widgets.coords.call') : t('widgets.coords.plot') }}</button>
      </form>
    </div>
    <div class="main">
      <svg class="grid" :viewBox="`0 0 ${V} ${V}`" role="group" :aria-label="t('widgets.coords.modes.' + s.mode)">
        <g class="lines">
          <line v-for="v in ticks" :key="'x' + v" :x1="X(v)" :x2="X(v)" :y1="Y(lo)" :y2="Y(hi)" />
          <line v-for="v in ticks" :key="'y' + v" :y1="Y(v)" :y2="Y(v)" :x1="X(lo)" :x2="X(hi)" />
        </g>
        <line class="axis" :x1="X(lo)" :x2="X(hi) + 14" :y1="Y(axisY)" :y2="Y(axisY)" />
        <line class="axis" :y1="Y(lo)" :y2="Y(hi) - 14" :x1="X(axisX)" :x2="X(axisX)" />
        <text v-for="v in ticks" :key="'tx' + v" :x="X(v)" :y="Y(axisY) + 26" text-anchor="middle" class="num">{{ String(v).replace('-', '−') }}</text>
        <text v-for="v in ticks.filter((v) => v !== axisX || lo >= 0)" :key="'ty' + v" :x="X(axisX) - 12" :y="Y(v) + 6" text-anchor="end" class="num">{{ v === axisX && lo >= 0 ? '' : String(v).replace('-', '−') }}</text>
        <text :x="X(hi) + 18" :y="Y(axisY) + 6" class="axis-name">x</text>
        <text :x="X(axisX) + 8" :y="Y(hi) - 18" class="axis-name">y</text>

        <template v-if="s.mode === 'plot'">
          <polyline v-if="s.join && s.points.length > 1" class="shape" :points="[...s.points, s.points.length > 2 ? s.points[0] : null].filter(Boolean).map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')" />
          <g v-for="([x, y], i) in s.points" :key="'p' + x + ',' + y">
            <circle :cx="X(x)" :cy="Y(y)" r="9" class="pt" />
            <text :x="X(x) + 12" :y="Y(y) - 12" class="pt-label">{{ LETTERS[i % 26] }} {{ fmt(x, y) }}</text>
          </g>
        </template>
        <template v-else>
          <polyline v-for="(ship, i) in shipPaths" :key="'s' + i" class="ship" :class="{ sunk: ship.sunk }" :points="ship.pts.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')" />
          <g v-for="p in s.called" :key="'c' + p">
            <template v-if="results.get(p) === 'miss'"><circle :cx="X(+p.split(',')[0])" :cy="Y(+p.split(',')[1])" r="7" class="miss" /></template>
            <template v-else><path :d="`M${X(+p.split(',')[0]) - 10} ${Y(+p.split(',')[1]) - 10}l20 20m0 -20l-20 20`" class="hit" /></template>
          </g>
        </template>

        <template v-for="x in ticks" :key="'hx' + x">
          <circle v-for="y in ticks" :key="y" :cx="X(x)" :cy="Y(y)" :r="step / 2.4" class="hit-area" role="button" tabindex="0" :aria-label="pointLabel(x, y)"
            @click="tapPoint(x, y)" @keydown.enter.prevent="tapPoint(x, y)" @keydown.space.prevent="tapPoint(x, y)" />
        </template>
      </svg>
      <div class="side">
        <template v-if="s.mode === 'plot'">
          <label class="w-muted opt-row"><input v-model="s.join" type="checkbox" /> {{ t('widgets.coords.join') }}</label>
          <ol class="list">
            <li v-for="([x, y], i) in s.points" :key="i"><b>{{ LETTERS[i % 26] }}</b> {{ fmt(x, y) }}</li>
          </ol>
          <button class="w-btn" :disabled="!s.points.length" @click="s.points = []">{{ t('widgets.common.clear') }}</button>
        </template>
        <template v-else>
          <div class="result" :class="lastResult" aria-live="polite">{{ allSunk ? t('widgets.coords.allSunk', { n: s.called.length }) : lastResult ? t('widgets.coords.results.' + lastResult) : t('widgets.coords.shipsHelp') }}</div>
          <div class="w-muted">{{ t('widgets.coords.calls', { n: s.called.length }) }} · {{ t('widgets.coords.sunkCount', { n: sunk.length, total: s.ships.length }) }}</div>
          <button class="w-btn" @click="s.reveal = !s.reveal">{{ s.reveal ? t('widgets.coords.hide') : t('widgets.coords.reveal') }}</button>
          <button class="w-btn" @click="newShips">{{ t('widgets.common.newGame') }}</button>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cg { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); min-height: 2em; padding: .25em .55em; }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.typed { display: flex; gap: .5cqmin; }
.typed .w-input { width: 7em; }
.main { flex: 1; min-height: 0; display: flex; gap: 2cqmin; }
.grid { flex: 1; min-width: 0; height: 100%; }
.lines line { stroke: #D5DAE3; stroke-width: 1.5; }
.axis { stroke: #131722; stroke-width: 3; }
.num { font: 600 17px var(--font); fill: #3C424B; }
.axis-name { font: italic 700 20px var(--font); fill: #131722; }
.shape { fill: rgba(43, 92, 230, .12); stroke: #2B5CE6; stroke-width: 4; stroke-linejoin: round; }
.pt { fill: #2B5CE6; }
.pt-label { font: 700 16px var(--font); fill: #1F45B4; paint-order: stroke; stroke: #fff; stroke-width: 4px; }
.hit-area { fill: transparent; cursor: pointer; outline: none; }
.hit-area:hover, .hit-area:focus-visible { fill: rgba(43, 92, 230, .14); }
.miss { fill: #9AA4B6; }
.hit { stroke: #D7261B; stroke-width: 5; stroke-linecap: round; fill: none; }
.ship { fill: none; stroke: rgba(19, 23, 34, .18); stroke-width: 26; stroke-linecap: round; stroke-linejoin: round; }
.ship.sunk { stroke: rgba(215, 38, 27, .3); }
.side { flex: 0 0 26%; display: flex; flex-direction: column; gap: 1.2cqmin; min-width: 0; font-size: clamp(10px, 3cqmin, 17px); }
.side .w-btn { font-size: clamp(10px, 2.8cqmin, 16px); }
.opt-row { display: flex; align-items: center; gap: .4em; }
.list { flex: 1; min-height: 0; overflow: auto; padding-left: 1.2em; display: flex; flex-direction: column; gap: .3em; font: 600 clamp(10px, 3cqmin, 18px)/1.2 var(--font); }
.result { font: 800 clamp(12px, 4.4cqmin, 28px)/1.2 var(--font-head); color: var(--ink); }
.result.hit, .result.sunk { color: #B42318; }
</style>
