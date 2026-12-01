<script setup>
// Connect four for two teams at the board: tap a column to drop a counter; four in a row across, down
// or diagonally wins. Keeps a running score, and the teams take turns going first.
import { ref, computed } from 'vue';
import { pickRandom } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList } from '../../kit/classList.js';
import { COLS, ROWS, drop, winLine, isFull } from '../../kit/data/connect4.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const blank = () => Array(COLS * ROWS).fill('');
const s = useWidgetState(props, { board: blank(), turn: 'R', starter: 'R', names: { R: t('widgets.connect.red'), Y: t('widgets.connect.yellow') }, score: { R: 0, Y: 0, tie: 0 } });
const roster = useClassList(props);
const root = ref(null);
const dropped = ref(-1); // the counter that just fell (animated)

const line = computed(() => winLine(s.board));
const winner = computed(() => (line.value ? s.board[line.value[0]] : ''));
const tie = computed(() => !winner.value && isFull(s.board));
const status = computed(() => (winner.value ? t('widgets.connect.wins', { name: s.names[winner.value] }) : tie.value ? t('widgets.connect.tie') : t('widgets.connect.turn', { name: s.names[s.turn] })));
const cell = (r, c) => s.board[r * COLS + c];
const full = (c) => !!s.board[c];

function play(c) {
  if (winner.value || tie.value) return;
  const r = drop(s.board, c, s.turn);
  if (!r) return;
  s.board = r.board;
  dropped.value = r.index;
  playSound('pop', { volume: 0.5 });
  if (winner.value) { s.score = { ...s.score, [winner.value]: s.score[winner.value] + 1 }; celebrate(root.value); playSound('chime', { volume: 0.6 }); }
  else if (tie.value) s.score = { ...s.score, tie: s.score.tie + 1 };
  else s.turn = s.turn === 'R' ? 'Y' : 'R';
}
function newGame() {
  const starter = s.starter === 'R' ? 'Y' : 'R';
  Object.assign(s, { board: blank(), turn: starter, starter });
  dropped.value = -1;
}
function pickPlayers() {
  const people = roster.present.value;
  if (people.length < 2) return;
  const first = pickRandom(people);
  const second = pickRandom(people, { exclude: new Set([first.id]) });
  s.names = { R: first.name, Y: second.name };
}
const what = (p) => (p === 'R' ? t('widgets.connect.red') : p === 'Y' ? t('widgets.connect.yellow') : t('widgets.connect.empty'));
function onKey(e) {
  const n = Number(e.key);
  if (n >= 1 && n <= COLS) { e.preventDefault(); play(n - 1); }
}
</script>

<template>
  <div ref="root" class="c4 w-fill" @keydown="onKey">
    <div class="status" :class="s.turn" aria-live="polite"><span v-if="!winner && !tie" class="dot" :class="s.turn" aria-hidden="true"></span>{{ status }}</div>
    <div class="board" role="group" :aria-label="status">
      <button v-for="c in COLS" :key="c" class="col" :class="['next-' + s.turn]" :disabled="!!winner || tie || full(c - 1)" :aria-label="t('widgets.connect.column', { n: c })" @click="play(c - 1)">
        <span v-for="r in ROWS" :key="r" class="hole" :aria-label="t('widgets.connect.cell', { row: r, col: c, what: what(cell(r - 1, c - 1)) })" role="img">
          <span v-if="cell(r - 1, c - 1)" class="counter" :class="[cell(r - 1, c - 1), { win: line && line.includes((r - 1) * COLS + c - 1), fall: dropped === (r - 1) * COLS + c - 1 }]" :style="{ '--fall': r }"></span>
        </span>
      </button>
    </div>
    <div class="score">
      <span class="R"><input v-model="s.names.R" :aria-label="t('widgets.connect.red')" /> {{ s.score.R }}</span>
      <span class="w-muted">{{ t('widgets.connect.ties') }} {{ s.score.tie }}</span>
      <span class="Y">{{ s.score.Y }} <input v-model="s.names.Y" :aria-label="t('widgets.connect.yellow')" /></span>
    </div>
    <div class="w-row">
      <button class="w-btn primary" @click="newGame">{{ t('widgets.common.newGame') }}</button>
      <button v-if="roster.present.value.length > 1" class="w-btn" @click="pickPlayers">{{ t('widgets.ttt.pick') }}</button>
    </div>
  </div>
</template>

<style scoped>
.c4 { justify-content: space-between; gap: 1.4cqmin; }
.status { display: flex; align-items: center; gap: .4em; font: 800 clamp(12px, 5.4cqmin, 34px)/1.2 var(--font-head); color: var(--ink); }
.dot { width: .8em; height: .8em; border-radius: 50%; }
.dot.R, .counter.R { background: radial-gradient(circle at 35% 35%, #FF6B5E, #D7261B 70%); }
.dot.Y, .counter.Y { background: radial-gradient(circle at 35% 35%, #FFE27A, #F2B705 70%); }
.board { display: grid; grid-template-columns: repeat(7, 1fr); gap: 1cqmin; padding: 1.4cqmin; border-radius: 2cqmin; background: #2B5CE6; box-shadow: inset 0 -1cqmin 0 #1F45B4; width: min(92cqw, 66cqh); aspect-ratio: 7 / 6.4; overflow: hidden; }
.col { display: grid; grid-template-rows: repeat(6, 1fr); gap: 1cqmin; padding: 0; border: none; border-radius: 1.2cqmin; background: transparent; }
.col:hover:not(:disabled) { background: rgba(255, 255, 255, .12); }
.col:disabled { cursor: default; }
.hole { position: relative; border-radius: 50%; background: #EAF0FF; box-shadow: inset 0 .5cqmin .8cqmin rgba(0, 0, 0, .25); aspect-ratio: 1; align-self: center; width: 100%; }
.counter { position: absolute; inset: 0; border-radius: 50%; box-shadow: inset 0 -.5cqmin 0 rgba(0, 0, 0, .18); }
.counter.win { outline: .7cqmin solid #fff; outline-offset: -.9cqmin; }
.counter.fall { animation: fall .32s cubic-bezier(.5, 0, 1, 1); }
@keyframes fall { from { transform: translateY(calc(var(--fall) * -118%)); } to { transform: none; } }
.score { display: flex; align-items: center; justify-content: space-between; gap: 2cqmin; width: 100%; font: 800 clamp(12px, 4.6cqmin, 28px)/1 var(--font-head); }
.score input { width: 7em; border: none; background: none; font: inherit; font-size: .8em; text-align: center; }
.score .R input { color: #B42318; }
.score .Y input { color: #8A6100; text-align: right; }
@media (prefers-reduced-motion: reduce) { .counter.fall { animation: none; } }
</style>
