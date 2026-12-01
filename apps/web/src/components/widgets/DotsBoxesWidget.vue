<script setup>
// Dots and boxes for two to four teams: tap between two dots to draw a line. Closing a box wins it and
// that team goes again. The team with the most boxes at the end wins.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { allLines, drawLine, totalBoxes, scores as scoreOf } from '../../kit/data/dots.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#2B5CE6', '#E8611B', '#12A05A', '#8A3FE0'];
const INK = ['#1F45B4', '#A8410C', '#0B6B3C', '#6A2BB8']; // the same colours, dark enough for text
const SIZES = { small: [4, 5], medium: [5, 6], large: [6, 8] }; // rows × columns of dots
const s = useWidgetState(props, { size: 'medium', players: 2, lines: {}, boxes: {}, turn: 0, last: '' });
const root = ref(null);
const dims = computed(() => SIZES[s.size] || SIZES.medium);
const rows = computed(() => dims.value[0]), cols = computed(() => dims.value[1]);
const GAP = 100, PAD = 40;
const W = computed(() => (cols.value - 1) * GAP + PAD * 2), H = computed(() => (rows.value - 1) * GAP + PAD * 2);
const px = (c) => PAD + c * GAP, py = (r) => PAD + r * GAP;
const lines = computed(() => allLines(rows.value, cols.value).map((key) => {
  const [k, r, c] = key.split(':').map((x, i) => (i ? Number(x) : x));
  const x1 = px(c), y1 = py(r), x2 = px(k === 'h' ? c + 1 : c), y2 = py(k === 'h' ? r : r + 1);
  // the tap target: a band along the line, stopping short of the dots
  const hit = k === 'h' ? { x: x1 + 12, y: y1 - 20, w: GAP - 24, h: 40 } : { x: x1 - 20, y: y1 + 12, w: 40, h: GAP - 24 };
  return { key, x1, y1, x2, y2, hit, from: `${r + 1}, ${c + 1}`, to: k === 'h' ? `${r + 1}, ${c + 2}` : `${r + 2}, ${c + 1}` };
}));
const scores = computed(() => scoreOf(s.boxes, s.players));
const over = computed(() => Object.keys(s.boxes).length === totalBoxes(rows.value, cols.value));
const teamName = (i) => t('widgets.dots.team', { n: i + 1 });
const status = computed(() => {
  if (!over.value) return t('widgets.dots.turn', { team: teamName(s.turn) });
  const best = Math.max(...scores.value);
  const top = scores.value.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
  return top.length > 1 ? t('widgets.dots.tie') : t('widgets.dots.wins', { team: teamName(top[0]) });
});

function draw(key) {
  if (over.value) return;
  const r = drawLine({ lines: s.lines, boxes: s.boxes }, key, s.turn, rows.value, cols.value);
  if (!r) return;
  Object.assign(s, { lines: r.lines, boxes: r.boxes, last: key, turn: r.again ? s.turn : (s.turn + 1) % s.players });
  playSound('pop', { volume: r.again ? 0.7 : 0.35 });
  if (over.value) { celebrate(root.value); playSound('chime', { volume: 0.6 }); }
}
function newGame() { Object.assign(s, { lines: {}, boxes: {}, turn: 0, last: '' }); }
function setSize(v) { s.size = v; newGame(); }
function setPlayers(v) { s.players = Number(v); newGame(); }
</script>

<template>
  <div ref="root" class="db">
    <div class="bar">
      <select :value="s.size" class="w-input" :aria-label="t('widgets.dots.size')" @change="setSize($event.target.value)"><option v-for="k in Object.keys(SIZES)" :key="k" :value="k">{{ t('widgets.dots.sizes.' + k) }}</option></select>
      <select :value="s.players" class="w-input" :aria-label="t('widgets.dots.teams')" @change="setPlayers($event.target.value)"><option v-for="n in [2, 3, 4]" :key="n" :value="n">{{ t('widgets.dots.teamsN', { n }) }}</option></select>
      <button class="w-btn" @click="newGame">{{ t('widgets.common.newGame') }}</button>
    </div>
    <div class="status" aria-live="polite"><span v-if="!over" class="dot" :style="{ background: COLOURS[s.turn] }" aria-hidden="true"></span>{{ status }}</div>
    <svg class="field" :viewBox="`0 0 ${W} ${H}`" role="group" :aria-label="status">
      <g v-for="(owner, key) in s.boxes" :key="'b' + key">
        <rect :x="px(Number(key.split(':')[1])) + 6" :y="py(Number(key.split(':')[0])) + 6" :width="GAP - 12" :height="GAP - 12" rx="8" :fill="COLOURS[owner]" fill-opacity=".22" />
        <text :x="px(Number(key.split(':')[1])) + GAP / 2" :y="py(Number(key.split(':')[0])) + GAP / 2 + 12" text-anchor="middle" class="box-label" :fill="INK[owner]">{{ owner + 1 }}</text>
      </g>
      <g v-for="l in lines" :key="l.key" class="line" :class="{ drawn: s.lines[l.key] !== undefined }" :role="s.lines[l.key] === undefined ? 'button' : 'img'" :tabindex="s.lines[l.key] === undefined ? 0 : -1"
        :aria-label="t(s.lines[l.key] === undefined ? 'widgets.dots.line' : 'widgets.dots.drawn', { from: l.from, to: l.to })" @click="draw(l.key)" @keydown.enter.prevent="draw(l.key)" @keydown.space.prevent="draw(l.key)">
        <rect :x="l.hit.x" :y="l.hit.y" :width="l.hit.w" :height="l.hit.h" fill="transparent" />
        <line :x1="l.x1" :y1="l.y1" :x2="l.x2" :y2="l.y2" class="ink" :stroke="s.lines[l.key] !== undefined ? COLOURS[s.lines[l.key]] : '#D5DAE3'" :stroke-width="s.lines[l.key] !== undefined ? 9 : 5" :stroke-dasharray="s.lines[l.key] !== undefined ? '' : '2 12'" stroke-linecap="round" />
        <line v-if="s.last === l.key" :x1="l.x1" :y1="l.y1" :x2="l.x2" :y2="l.y2" stroke="#131722" stroke-width="3" stroke-linecap="round" />
      </g>
      <template v-for="r in rows" :key="'r' + r"><circle v-for="c in cols" :key="c" :cx="px(c - 1)" :cy="py(r - 1)" r="9" fill="#131722" /></template>
    </svg>
    <div class="teams">
      <span v-for="n in s.players" :key="n" class="team" :class="{ on: !over && s.turn === n - 1 }" :style="{ '--c': COLOURS[n - 1] }">{{ teamName(n - 1) }} <b>{{ scores[n - 1] }}</b></span>
    </div>
  </div>
</template>

<style scoped>
.db { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 1.2cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; justify-content: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.9cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.status { display: flex; align-items: center; gap: .4em; flex: none; font: 800 clamp(11px, 4.2cqmin, 26px)/1.2 var(--font-head); color: var(--ink); }
.dot { width: .8em; height: .8em; border-radius: 50%; }
.field { flex: 1 1 0; min-height: 0; width: 100%; } /* basis 0, not 0%: the drawing never pushes the scores off */
.line { cursor: pointer; outline: none; }
.line.drawn { cursor: default; }
.line:not(.drawn):hover .ink, .line:not(.drawn):focus-visible .ink { stroke: #8592AD; stroke-dasharray: none; }
.box-label { font: 800 34px var(--font-head); }
.teams { display: flex; flex-wrap: wrap; justify-content: center; gap: 1cqmin; flex: none; }
.team { padding: .3em .8em; border-radius: 999px; border: 2px solid var(--c); font: 700 clamp(10px, 3.2cqmin, 19px)/1 var(--font); color: var(--ink); }
.team.on { background: color-mix(in srgb, var(--c) 72%, #000); border-color: color-mix(in srgb, var(--c) 72%, #000); color: #fff; }
</style>
