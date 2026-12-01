<script setup>
// Number merge (a 2048-style game): swipe, use the arrow keys or the arrow buttons; two matching tiles
// join and double. Start from 2 for the classic game, or from 3, 5 or 10 for doubling practice.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { SIZE, WIN_LEVEL, move, canMove, addTile, newGrid, valueOf } from '../../kit/data/merge.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const BASES = [2, 3, 5, 10];
const s = useWidgetState(props, { grid: [], score: 0, best: { 2: 0, 3: 0, 5: 0, 10: 0 }, base: 2, won: false, keepGoing: false });
const root = ref(null);
const fresh = ref(-1);
if (s.grid.length !== SIZE * SIZE) Object.assign(s, { grid: newGrid(), score: 0, won: false, keepGoing: false });

const over = computed(() => !canMove(s.grid));
const paused = computed(() => s.won && !s.keepGoing);
const best = computed(() => s.best[s.base] || 0);
const goal = computed(() => valueOf(WIN_LEVEL, s.base));
const COLOURS = ['#EEF1F6', '#DCE5FB', '#FFE7B8', '#FFD08A', '#FFAE6B', '#FF8A5C', '#F9DA5C', '#F2C230', '#A7E08A', '#5FC78A', '#2B5CE6', '#5B4BE0', '#131722'];
const colour = (level) => COLOURS[Math.min(level, COLOURS.length) - 1];
const digits = (level) => String(valueOf(level, s.base)).length;

function go(dir) {
  if (over.value || paused.value) return;
  const r = move(s.grid, dir);
  if (!r.moved) return;
  const added = addTile(r.grid);
  const score = s.score + r.merged.reduce((sum, l) => sum + valueOf(l, s.base), 0);
  const reached = !s.won && r.merged.some((l) => l >= WIN_LEVEL);
  Object.assign(s, { grid: added.grid, score, best: { ...s.best, [s.base]: Math.max(best.value, score) }, won: s.won || reached });
  fresh.value = added.at;
  if (r.merged.length) playSound('pop', { volume: 0.3 });
  if (reached) { celebrate(root.value); playSound('chime', { volume: 0.6 }); }
}
function newGame() { Object.assign(s, { grid: newGrid(), score: 0, won: false, keepGoing: false }); fresh.value = -1; }
function setBase(b) { s.base = Number(b); newGame(); }

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const ARROWS = { left: '←', up: '↑', down: '↓', right: '→' };
function onKey(e) { const dir = KEYS[e.key]; if (dir) { e.preventDefault(); go(dir); } }
let start = null;
function down(e) { start = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); }
function up(e) {
  if (!start) return;
  const dx = e.clientX - start.x, dy = e.clientY - start.y;
  start = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
}
const tileLabel = (i) => t('widgets.merge.tile', { row: Math.floor(i / SIZE) + 1, col: (i % SIZE) + 1, value: s.grid[i] ? valueOf(s.grid[i], s.base) : t('widgets.merge.empty') });
</script>

<template>
  <div ref="root" class="mg">
    <div class="top">
      <div class="box"><span>{{ t('widgets.merge.score') }}</span><b>{{ s.score }}</b></div>
      <div class="box"><span>{{ t('widgets.merge.best') }}</span><b>{{ best }}</b></div>
      <label class="field">{{ t('widgets.merge.startAt') }}
        <select :value="s.base" class="w-input" :aria-label="t('widgets.merge.startAt')" @change="setBase($event.target.value)"><option v-for="b in BASES" :key="b" :value="b">{{ b }}</option></select>
      </label>
      <button class="w-btn" @click="newGame">{{ t('widgets.merge.newGame') }}</button>
    </div>
    <div class="board" tabindex="0" role="group" :aria-label="t('widgets.merge.board', { n: s.score })" @keydown="onKey" @pointerdown.stop="down" @pointerup="up" @pointercancel="start = null">
      <div v-for="(level, i) in s.grid" :key="i" class="cell" role="img" :aria-label="tileLabel(i)">
        <span v-if="level" class="tile" :class="['d' + Math.min(digits(level), 5), { fresh: fresh === i, dark: level >= 10 }]" :style="{ background: colour(level) }">{{ valueOf(level, s.base) }}</span>
      </div>
      <div v-if="over || paused" class="overlay" aria-live="polite">
        <strong>{{ over ? t('widgets.merge.over', { n: s.score }) : t('widgets.merge.won', { n: goal }) }}</strong>
        <div class="w-row">
          <button v-if="paused && !over" class="w-btn primary" @click="s.keepGoing = true">{{ t('widgets.merge.keepGoing') }}</button>
          <button class="w-btn" :class="{ primary: over }" @click="newGame">{{ t('widgets.merge.newGame') }}</button>
        </div>
      </div>
    </div>
    <div class="pad">
      <button v-for="d in ['left', 'up', 'down', 'right']" :key="d" class="w-btn arrow" :aria-label="t('widgets.merge.dirs.' + d)" @click="go(d)">{{ ARROWS[d] }}</button>
    </div>
    <div class="w-muted help">{{ t('widgets.merge.help') }}</div>
  </div>
</template>

<style scoped>
.mg { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 1.4cqmin; padding: 1.8cqmin; }
.top { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1.2cqmin; flex: none; }
.top .w-btn, .top .w-input { font-size: clamp(10px, 3cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.box { display: flex; flex-direction: column; align-items: center; min-width: 4.5em; padding: .3em .7em; border-radius: .6em; background: #131722; color: #fff; }
.box span { font: 700 clamp(8px, 2.2cqmin, 13px)/1 var(--font); text-transform: uppercase; letter-spacing: .05em; opacity: .75; }
.box b { font: 800 clamp(12px, 4.4cqmin, 26px)/1.1 var(--font-head); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3cqmin, 17px)/1 var(--font); color: var(--muted); }
.board { position: relative; flex: 1; min-height: 0; aspect-ratio: 1; max-width: 100%; display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(4, 1fr); gap: 1.4cqmin; padding: 1.4cqmin; border-radius: 1.6cqmin; background: #C9D1E0; touch-action: none; outline: none; }
.board:focus-visible { box-shadow: 0 0 0 3px var(--signal); }
.cell { container-type: size; border-radius: 1cqmin; background: #DCE2EC; min-height: 0; }
.tile { display: grid; place-items: center; width: 100%; height: 100%; border-radius: inherit; font: 800 46cqmin/1 var(--font-head); color: #131722; }
.tile.dark { color: #fff; }
.d3 { font-size: 38cqmin; }
.d4 { font-size: 30cqmin; }
.d5 { font-size: 24cqmin; }
.fresh { animation: appear .18s ease-out; }
@keyframes appear { from { transform: scale(.4); opacity: .3; } to { transform: none; opacity: 1; } }
.overlay { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; border-radius: inherit; background: rgba(255, 255, 255, .82); text-align: center; padding: 4%; }
.overlay strong { font: 800 clamp(13px, 5cqmin, 32px)/1.2 var(--font-head); color: var(--ink); }
.pad { display: flex; gap: 1cqmin; flex: none; }
.arrow { font-size: clamp(12px, 4cqmin, 22px); min-width: 2.4em; }
.help { flex: none; text-align: center; font-size: clamp(9px, 2.6cqmin, 15px); }
@media (prefers-reduced-motion: reduce) { .fresh { animation: none; } }
</style>
