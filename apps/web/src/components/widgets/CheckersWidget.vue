<script setup>
// Checkers for two teams at the board. Tap a piece to see where it can go, then tap a square. Captures
// are required when there is one (the usual rule; it can be turned off), a capture that can continue
// must, and a piece that reaches the far side is crowned. Undo takes back the last move.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { N, startBoard, legalMoves, play, winnerOf, sideOf, isKing } from '../../kit/data/checkers.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { board: startBoard(), turn: 'r', again: -1, mustJump: true, names: { r: t('widgets.checkers.red'), b: t('widgets.checkers.black') }, score: { r: 0, b: 0 } });
const root = ref(null);
const picked = ref(-1);
const history = ref([]); // earlier positions this session, for Undo

const opts = computed(() => ({ mustJump: s.mustJump, only: s.again }));
const moves = computed(() => legalMoves(s.board, s.turn, opts.value));
const winner = computed(() => winnerOf(s.board, s.turn, opts.value));
const movable = computed(() => new Set(moves.value.map((m) => m.from)));
const targets = computed(() => new Map(moves.value.filter((m) => m.from === picked.value).map((m) => [m.to, m])));
const left = (side) => s.board.filter((p) => sideOf(p) === side).length;
const status = computed(() => {
  if (winner.value) return t('widgets.checkers.wins', { name: s.names[winner.value] });
  if (s.again >= 0) return t('widgets.checkers.jumpAgain', { name: s.names[s.turn] });
  return t('widgets.checkers.turn', { name: s.names[s.turn] }) + (s.mustJump && moves.value.some((m) => m.over >= 0) ? ' · ' + t('widgets.checkers.mustJumpNow') : '');
});

function tap(i) {
  if (winner.value) return;
  const move = targets.value.get(i);
  if (move) {
    history.value = [...history.value.slice(-30), { board: s.board, turn: s.turn, again: s.again }];
    const r = play(s.board, move);
    playSound('pop', { volume: move.over >= 0 ? 0.7 : 0.4 });
    if (r.again >= 0) { Object.assign(s, { board: r.board, again: r.again }); picked.value = r.again; return; }
    Object.assign(s, { board: r.board, again: -1, turn: s.turn === 'r' ? 'b' : 'r' });
    picked.value = -1;
    if (winner.value) { s.score = { ...s.score, [winner.value]: s.score[winner.value] + 1 }; celebrate(root.value); playSound('chime', { volume: 0.6 }); }
    return;
  }
  picked.value = movable.value.has(i) ? i : -1;
}
function undo() {
  const last = history.value[history.value.length - 1];
  if (!last) return;
  history.value = history.value.slice(0, -1);
  Object.assign(s, last);
  picked.value = -1;
}
function newGame() { Object.assign(s, { board: startBoard(), turn: 'r', again: -1 }); picked.value = -1; history.value = []; }
const dark = (i) => (Math.floor(i / N) + (i % N)) % 2 === 1;
const label = (i) => {
  const p = s.board[i], where = t('widgets.checkers.square', { row: Math.floor(i / N) + 1, col: (i % N) + 1 });
  if (!p) return where + (targets.value.has(i) ? ': ' + t('widgets.checkers.moveHere') : '');
  return where + ': ' + t(isKing(p) ? 'widgets.checkers.kingOf' : 'widgets.checkers.pieceOf', { name: s.names[sideOf(p)] });
};
</script>

<template>
  <div ref="root" class="ck w-fill">
    <div class="status" aria-live="polite">{{ status }}</div>
    <div class="board" role="group" :aria-label="status">
      <template v-for="(p, i) in s.board" :key="i">
        <button v-if="dark(i)" class="sq dark" :class="{ picked: picked === i, target: targets.has(i), can: picked < 0 && movable.has(i) }" :aria-pressed="s.board[i] ? picked === i : undefined" :aria-label="label(i)" @click="tap(i)">
          <span v-if="p" class="piece" :class="[sideOf(p), { king: isKing(p) }]" aria-hidden="true">{{ isKing(p) ? '♛' : '' }}</span>
        </button>
        <span v-else class="sq light" aria-hidden="true"></span>
      </template>
    </div>
    <div class="score">
      <span class="r"><input v-model="s.names.r" :aria-label="t('widgets.checkers.red')" /> {{ s.score.r }} <small>({{ left('r') }})</small></span>
      <span class="b"><small>({{ left('b') }})</small> {{ s.score.b }} <input v-model="s.names.b" :aria-label="t('widgets.checkers.black')" /></span>
    </div>
    <div class="w-row">
      <button class="w-btn primary" @click="newGame">{{ t('widgets.common.newGame') }}</button>
      <button class="w-btn" :disabled="!history.length" @click="undo">{{ t('widgets.common.undo') }}</button>
      <label class="w-muted opt"><input v-model="s.mustJump" type="checkbox" /> {{ t('widgets.checkers.mustJump') }}</label>
    </div>
  </div>
</template>

<style scoped>
.ck { justify-content: space-between; gap: 1.2cqmin; }
.status { font: 800 clamp(11px, 4.4cqmin, 28px)/1.2 var(--font-head); color: var(--ink); text-align: center; }
.board { display: grid; grid-template-columns: repeat(8, 1fr); width: min(92cqw, 66cqh); aspect-ratio: 1; border: .8cqmin solid #6B3F1D; border-radius: .6cqmin; }
.sq { aspect-ratio: 1; padding: 0; border: none; border-radius: 0; display: grid; place-items: center; }
.light { background: #F3DDB3; }
.dark { background: #A2673A; }
.dark.picked { background: #D9A441; }
.dark.target { background: #6E9E52; box-shadow: inset 0 0 0 .5cqmin #E9F7DF; }
.dark.can { box-shadow: inset 0 0 0 .4cqmin #FFE58A; }
.piece { width: 78%; height: 78%; border-radius: 50%; display: grid; place-items: center; font-size: 4.6cqmin; line-height: 1; box-shadow: inset 0 -.6cqmin 0 rgba(0, 0, 0, .3), 0 .3cqmin .6cqmin rgba(0, 0, 0, .35); }
.piece.r { background: radial-gradient(circle at 35% 35%, #FF6B5E, #C21F14 70%); color: #FFE58A; }
.piece.b { background: radial-gradient(circle at 35% 35%, #4A4F5C, #131722 70%); color: #FFE58A; }
.score { display: flex; align-items: center; justify-content: space-between; gap: 2cqmin; width: 100%; font: 800 clamp(12px, 4.2cqmin, 26px)/1 var(--font-head); }
.score small { font-size: .6em; color: var(--muted); font-weight: 600; }
.score input { width: 6.5em; border: none; background: none; font: inherit; font-size: .8em; text-align: center; }
.score .r input { color: #B42318; }
.score .b input { color: #131722; text-align: right; }
.opt { display: flex; align-items: center; gap: .4em; font-size: clamp(10px, 3cqmin, 16px); }
</style>
