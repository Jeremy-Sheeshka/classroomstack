<script setup>
// Tic-tac-toe for two teams at the board, with a running score. "Pick players" draws two names from
// the class list.
import { ref, computed } from 'vue';
import { pickRandom } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList } from '../../kit/classList.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const s = useWidgetState(props, { board: ['', '', '', '', '', '', '', '', ''], turn: 'X', starter: 'X', names: { X: t('widgets.ttt.x'), O: t('widgets.ttt.o') }, score: { X: 0, O: 0, tie: 0 } });
const roster = useClassList(props);
const root = ref(null);

const winLine = computed(() => LINES.find(([a, b, c]) => s.board[a] && s.board[a] === s.board[b] && s.board[a] === s.board[c]) || null);
const winner = computed(() => (winLine.value ? s.board[winLine.value[0]] : null));
const tie = computed(() => !winner.value && s.board.every(Boolean));
const status = computed(() => (winner.value ? t('widgets.ttt.wins', { name: s.names[winner.value] }) : tie.value ? t('widgets.ttt.tie') : t('widgets.ttt.turn', { name: s.names[s.turn] })));

function play(i) {
  if (s.board[i] || winner.value) return;
  const board = [...s.board];
  board[i] = s.turn;
  s.board = board;
  playSound('pop', { volume: 0.5 });
  if (winner.value) { s.score = { ...s.score, [winner.value]: s.score[winner.value] + 1 }; celebrate(root.value); playSound('chime', { volume: 0.6 }); }
  else if (tie.value) s.score = { ...s.score, tie: s.score.tie + 1 };
  else s.turn = s.turn === 'X' ? 'O' : 'X';
}
function newGame() {
  const starter = s.starter === 'X' ? 'O' : 'X'; // take turns going first
  Object.assign(s, { board: ['', '', '', '', '', '', '', '', ''], turn: starter, starter });
}
function pickPlayers() {
  const people = roster.present.value;
  if (people.length < 2) return;
  const first = pickRandom(people);
  const second = pickRandom(people, { exclude: new Set([first.id]) });
  s.names = { X: first.name, O: second.name };
}
const cellLabel = (i) => t('widgets.ttt.cell', { row: Math.floor(i / 3) + 1, col: (i % 3) + 1, mark: s.board[i] || t('widgets.ttt.empty') });
</script>

<template>
  <div ref="root" class="ttt w-fill">
    <div class="status" aria-live="polite">{{ status }}</div>
    <div class="ttt-grid" role="group" :aria-label="status">
      <button v-for="(m, i) in s.board" :key="i" class="cell" :class="[m, { win: winLine && winLine.includes(i) }]" :aria-label="cellLabel(i)" @click="play(i)">{{ m }}</button>
    </div>
    <div class="score">
      <span class="X"><input v-model="s.names.X" :aria-label="t('widgets.ttt.x')" /> {{ s.score.X }}</span>
      <span class="w-muted">{{ t('widgets.ttt.ties') }} {{ s.score.tie }}</span>
      <span class="O">{{ s.score.O }} <input v-model="s.names.O" :aria-label="t('widgets.ttt.o')" /></span>
    </div>
    <div class="w-row">
      <button class="w-btn primary" @click="newGame">{{ t('widgets.common.newGame') }}</button>
      <button v-if="roster.present.value.length > 1" class="w-btn" @click="pickPlayers">{{ t('widgets.ttt.pick') }}</button>
    </div>
  </div>
</template>

<style scoped>
.ttt { justify-content: space-between; }
.status { font: 800 clamp(12px, 6cqmin, 36px)/1.2 var(--font-head); color: var(--ink); }
.ttt-grid { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); gap: 1.6cqmin; width: min(64cqh, 92cqw); aspect-ratio: 1; }
.cell { border-radius: 1.4cqmin; border: 2px solid var(--line-strong); background: var(--surface); font: 800 clamp(20px, 14cqmin, 120px)/1 var(--font-head); display: grid; place-items: center; padding: 0; }
.cell.X, .X input { color: var(--signal-ink); }
.cell.O, .O input { color: var(--pink-ink, #B0246A); }
.cell.win { background: var(--green-soft); border-color: var(--green); }
.score { display: flex; align-items: center; justify-content: space-between; gap: 2cqmin; width: 100%; font: 800 clamp(12px, 5cqmin, 30px)/1 var(--font-head); }
.score input { width: 7em; border: none; background: none; font: inherit; font-size: .8em; text-align: center; }
.score .O input { text-align: right; }
.score .X input { text-align: left; }
</style>
