<script setup>
// The number grid: the letter grid's game with numbers. The board asks for a number ("Make 10") and the class
// finds ways to make it, swiping across neighbouring numbers on the board or with a mouse: 5 and 5, or 2, 1 and 7
// (added), or 2 and 5 (multiplied). Whatever adds, takes away, multiplies or divides along the swipe, in order, to
// the number counts (kit/data/numberGrid.js), and the way goes on the list as its equation. The numbers can also
// be typed in, in order. Rounds of one to five minutes, like the letter grid, with the class's best kept for each
// number and length of round.
import { computed, onUnmounted, ref, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useCountdown, formatMs } from '../../kit/countdown.js';
import { celebrate } from '../../kit/celebrate.js';
import { today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';
import { TARGETS, allWays, findNumbers, makeNumberGrid, makeTarget, typedNumbers } from '../../kit/data/numberGrid.js';
import { useGridSwipe } from '../../kit/gridSwipe.js';

const props = defineProps({ widget: Object });
// found: [{ key, tiles, text }], newest first (key: the way's numbers and steps, kit/data/numberGrid.js wayOf); best: the class's best round for each number and length,
// { '10-3': { ways, day } }; result: how the last round ended
const s = useWidgetState(props, { numbers: [], target: 10, found: [], durationMs: 180000, remainingMs: null, endsAt: null, countUp: false, sound: 'chime', best: {}, result: null });
// A round that ended while the page was closed comes back stopped at zero.
if (s.endsAt !== null && s.endsAt <= Date.now()) { s.endsAt = null; s.remainingMs = 0; }
const clock = useCountdown(s);
const timed = computed(() => clock.running.value || s.remainingMs !== null);
function deal() {
  s.numbers = makeNumberGrid(s.target);
  s.found = [];
  s.result = null;
  clock.reset();
}
function setTarget(e) {
  const n = Number(e.target.value);
  if (!TARGETS.includes(n) || n === s.target) return;
  s.target = n;
  deal();
}
if (s.numbers.length !== 16 || !s.numbers.every((n) => Number.isInteger(n) && n >= 0 && n <= 99) || !TARGETS.includes(s.target)) {
  if (!TARGETS.includes(s.target)) s.target = 10;
  deal();
}

// ---- the round: its length, and the class's best
const ROUNDS = [1, 2, 3, 4, 5];
const minutes = computed(() => Math.max(1, Math.round(s.durationMs / 60000)));
function setRound(e) {
  const m = Number(e.target.value);
  if (!ROUNDS.includes(m)) return;
  s.durationMs = m * 60000;
  s.result = null;
  clock.reset();
}
const bestKey = computed(() => `${s.target}-${minutes.value}`);
const best = computed(() => (s.best && s.best[bestKey.value]) || null);
const root = ref(null);
// at time's up: how many ways the class found, and a new class best if they beat it
watch(() => clock.finished.value, (done) => {
  if (!done || s.remainingMs !== 0) return;
  const ways = s.found.length;
  const newBest = ways > 0 && ways > (best.value ? best.value.ways : 0);
  if (newBest) s.best = { ...(s.best || {}), [bestKey.value]: { ways, day: today() } };
  s.result = { ways, target: s.target, minutes: minutes.value, newBest };
  if (newBest) celebrate(root.value);
});
function toggleClock() {
  if (!clock.running.value && (clock.finished.value || s.remainingMs === null)) s.result = null; // a new round
  clock.toggle();
}
const showResult = computed(() => !!s.result && clock.finished.value);

// ---- ways the class finds
const note = ref('');
const lit = ref([]); // the tiles of the way just added, lit in order for a moment
let unlight = null;
function light(tiles) {
  lit.value = tiles;
  clearTimeout(unlight);
  unlight = setTimeout(() => { lit.value = []; }, 2200);
}
onUnmounted(() => clearTimeout(unlight));
const step = (i) => lit.value.indexOf(i);
function accept(tiles) {
  const made = makeTarget(tiles.map((i) => s.numbers[i]), s.target);
  if (!made) { note.value = t('widgets.numberGrid.notTarget', { numbers: tiles.map((i) => s.numbers[i]).join(', '), n: s.target }); return; }
  // the same numbers and steps are the same way, whichever tiles they came from (2 + 8 and 8 + 2 too)
  const already = s.found.find((w) => w.key === made.key);
  if (already) note.value = t('widgets.numberGrid.already', { way: already.text });
  else {
    s.found = [{ key: made.key, tiles, text: made.text }, ...s.found];
    note.value = '';
  }
  light(tiles);
}
function removeWay(key) { s.found = s.found.filter((w) => w.key !== key); }

// ---- how many ways are left: every way on this grid with two or three numbers (longer ways go on the list too,
// but there are hundreds of them, too many to count down)
const ways = computed(() => allWays(s.numbers, s.target, 3));
const left = computed(() => {
  const found = new Set(s.found.map((w) => w.key));
  return ways.value.filter((w) => !found.has(w.key)).length;
});
const done = computed(() => (ways.value.length ? 100 * (1 - left.value / ways.value.length) : 100));
watch(left, (now, before) => { if (now === 0 && before > 0) celebrate(root.value); });

// ---- typing the numbers in, in order (for a keyboard, or to check a way someone calls out)
const entry = ref('');
watch(entry, (typed) => { if (typed) note.value = ''; });
function addTyped() {
  const numbers = typedNumbers(entry.value);
  if (!numbers.length) return;
  if (numbers.length < 2) { note.value = t('widgets.numberGrid.tooShort'); return; }
  const tiles = findNumbers(s.numbers, numbers);
  if (!tiles) { note.value = t('widgets.numberGrid.notOnGrid', { numbers: numbers.join(', ') }); return; }
  accept(tiles);
  entry.value = '';
}

// ---- swiping: press on a number, slide through its neighbours, let go to check the way (kit/gridSwipe.js)
const gridEl = ref(null);
const swipe = useGridSwipe(gridEl, accept);
const { path, move: swipeMove, end: swipeEnd, cancel: swipeCancel, swiped, trail } = swipe;
function swipeStart(e) { if (swipe.start(e)) note.value = ''; }
// while a swipe goes: its numbers, and its equation as soon as they make the number
const swipeNumbers = computed(() => path.value.map((i) => s.numbers[i]));
const swipeMade = computed(() => (swipeNumbers.value.length > 1 ? makeTarget(swipeNumbers.value, s.target) : null));
</script>

<template>
  <div ref="root" class="number-hunt">
    <header class="ask">
      <label class="target">
        <span class="make">{{ t('widgets.numberGrid.make') }}</span>
        <span class="pick">
          <select class="target-pick" :value="s.target" :aria-label="t('widgets.numberGrid.targetLabel')" @change="setTarget">
            <option v-for="n in TARGETS" :key="n" :value="n">{{ n }}</option>
          </select>
          <!-- the arrow says the number is a choice: without it the board looked stuck on 10 -->
          <svg class="caret" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5l4.5 4.5 4.5-4.5" /></svg>
        </span>
      </label>
      <p class="instructions">{{ t('widgets.numberGrid.play') }}</p>
    </header>
    <div class="play">
      <div class="board-space">
        <div ref="gridEl" class="grid" data-no-drag @pointerdown="swipeStart" @pointermove="swipeMove" @pointerup="swipeEnd" @pointercancel="swipeCancel">
          <ol class="numbers" :aria-label="t('widgets.numberGrid.board', { n: s.target })">
            <li v-for="(n, i) in s.numbers" :key="i" :class="{ lit: step(i) >= 0, swiped: swiped(i) }" :style="step(i) >= 0 ? { '--step': step(i) } : null">{{ n }}</li>
          </ol>
          <svg v-if="trail" class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline :points="trail" /></svg>
        </div>
      </div>
      <section class="ways" :aria-label="t('widgets.numberGrid.found', { n: s.target })">
        <div v-if="showResult" class="result" :class="{ best: s.result.newBest }" role="status">
          <strong>{{ t('widgets.numberGrid.timesUp', { n: s.result.ways, target: s.result.target }) }}</strong>
          <span v-if="s.result.newBest">{{ t('widgets.numberGrid.newBest') }}</span>
          <span v-else-if="best">{{ t('widgets.numberGrid.best', { n: best.ways, target: s.target, m: minutes }) }}</span>
        </div>
        <p v-if="path.length" class="swiping" :class="{ made: swipeMade }" aria-hidden="true">{{ swipeMade ? swipeMade.text : swipeNumbers.join(' · ') }}</p>
        <p v-else-if="!showResult || note" class="note" role="status">{{ note }}</p>
        <h3 class="found-head">{{ t('widgets.numberGrid.found', { n: s.target }) }} <span class="found-n">{{ t('widgets.numberGrid.foundCount', { n: s.found.length }) }}</span></h3>
        <p v-if="ways.length" class="left">
          <span class="left-n">{{ left ? t('widgets.numberGrid.left', { n: left }) : t('widgets.numberGrid.allFound') }}</span>
          <span class="bar" aria-hidden="true"><span :style="{ width: done + '%' }" /></span>
        </p>
        <ol v-if="s.found.length" class="found">
          <li v-for="way in s.found" :key="way.key" :class="{ fresh: way.key === s.found[0].key && lit.length }">
            <span>{{ way.text }}</span>
            <button type="button" class="remove" :aria-label="t('widgets.numberGrid.removeWay', { way: way.text })" @click="removeWay(way.key)">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
            </button>
          </li>
        </ol>
        <p v-else class="none">{{ t('widgets.numberGrid.none', { n: s.target }) }}</p>
        <form class="entry" @submit.prevent="addTyped">
          <input v-model="entry" v-keep-typing class="w-input" maxlength="24" inputmode="numeric" autocomplete="off" spellcheck="false" :aria-label="t('widgets.numberGrid.typeLabel')" :placeholder="t('widgets.numberGrid.typePlaceholder')" />
          <button class="w-btn" :disabled="!entry.trim()">{{ t('widgets.numberGrid.add') }}</button>
        </form>
      </section>
    </div>
    <div class="controls">
      <button class="w-btn primary" @click="deal">{{ t('widgets.numberGrid.deal') }}</button>
      <button class="w-btn" @click="toggleClock">{{ t(clock.running.value ? 'widgets.letterGrid.pause' : timed && !clock.finished.value ? 'widgets.letterGrid.resume' : 'widgets.letterGrid.start', { m: minutes }) }}</button>
      <label v-if="!timed || clock.finished.value" class="round">{{ t('widgets.letterGrid.round') }}
        <select class="w-input" :value="minutes" @change="setRound">
          <option v-for="m in ROUNDS" :key="m" :value="m">{{ t('widgets.letterGrid.minutes', { m }) }}</option>
        </select>
      </label>
      <span v-if="timed" role="timer" class="time">{{ formatMs(Math.max(0, clock.leftMs.value)) }}</span>
      <span v-if="best && !showResult" class="best-line">{{ t('widgets.numberGrid.best', { n: best.ways, target: s.target, m: minutes }) }}</span>
    </div>
  </div>
</template>

<style scoped>
.number-hunt { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 1.8cqmin; padding: 3cqmin; background: #eef6f4; color: #1d3d3a; }
/* the number to make, big enough to read from the back of the room */
.ask { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: .4em 1.2em; }
.target { display: inline-flex; align-items: center; gap: .35em; padding: .15em .25em .15em .6em; border-radius: 999px; background: #1e6b68; color: #fff; font: 800 clamp(16px, 6cqmin, 52px)/1.1 var(--font-head); }
.pick { position: relative; display: inline-grid; align-items: center; }
.target-pick { appearance: none; -webkit-appearance: none; border: 0; border-radius: 999px; padding: .05em 1.15em .05em .55em; background: #fffdf6; color: #1d3d3a; font: inherit; cursor: pointer; text-align: center; }
.target-pick:focus-visible { outline: 3px solid #f6d36b; outline-offset: 2px; }
.caret { position: absolute; right: .42em; width: .42em; height: .42em; pointer-events: none; fill: none; stroke: #1e6b68; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.instructions { max-width: 40em; text-align: center; font-size: clamp(11px, 2.9cqmin, 20px); }
/* the grid and the ways found: side by side in a wide tool, the ways underneath in a tall one */
.play { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; gap: 2.4cqmin; }
@container (min-aspect-ratio: 6/5) { .play { flex-direction: row; } .ways { flex: 0 0 40%; } }
.board-space { flex: 1; width: 100%; min-height: 0; min-width: 0; container-type: size; display: grid; place-items: center; }
/* swiping happens here: no scrolling, zooming or text selection while a finger or pen moves across it */
.grid { position: relative; width: min(100cqw,100cqh); aspect-ratio: 1; touch-action: none; user-select: none; -webkit-user-select: none; cursor: pointer; }
.numbers { list-style: none; width: 100%; height: 100%; display: grid; grid-template-columns: repeat(4,1fr); grid-template-rows: repeat(4,1fr); gap: 2%; padding: min(2.5cqw,2.5cqh); background: #1e6b68; border-radius: 4%; }
.numbers li { display: grid; place-items: center; background: #fffdf6; border-radius: 13%; font: 800 clamp(16px,13cqmin,110px)/1 var(--font-head); font-variant-numeric: tabular-nums; transition: background-color .25s, color .25s, scale .15s ease-out; }
.numbers li.swiped { background: #f6d36b; color: #4a2f00; scale: 1.04; }
.numbers li.lit { background: #f6d36b; color: #4a2f00; animation: lit .45s cubic-bezier(.16,1,.3,1) both; animation-delay: calc(var(--step) * 90ms); }
@keyframes lit { from { background: #fffdf6; } }
.trail { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.trail polyline { fill: none; stroke: rgba(176, 116, 0, .55); stroke-width: clamp(6px, 2.4cqmin, 18px); stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.ways { flex: 0 0 auto; max-height: 42%; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 1.2cqmin; }
@container (min-aspect-ratio: 6/5) { .ways { max-height: none; } }
.swiping { min-height: 1.25em; margin: 0; font: 800 clamp(14px,4.4cqmin,32px)/1.15 var(--font-head); letter-spacing: .02em; color: #6a5a2c; font-variant-numeric: tabular-nums; }
.swiping.made { color: #12735c; }
.note { min-height: 1.25em; margin: 0; color: #8a3a3a; font: 600 clamp(11px,2.9cqmin,18px)/1.25 var(--font); }
.found-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0; font: 800 clamp(13px,4cqmin,28px)/1.15 var(--font-head); }
.found-n { font: 600 clamp(11px,3cqmin,20px) var(--font); color: #48615e; font-variant-numeric: tabular-nums; }
/* how many are left, and under it a bar that fills as the class finds them */
.left { display: grid; gap: .3em; margin: 0; font: 700 clamp(11px,3.1cqmin,21px)/1.2 var(--font); color: #1e6b68; font-variant-numeric: tabular-nums; }
.bar { height: .45em; border-radius: 999px; background: #cfe2de; overflow: hidden; }
.bar span { display: block; height: 100%; border-radius: inherit; background: #1e6b68; transition: width .4s ease-out; }
.found { flex: 1; min-height: 0; overflow-y: auto; list-style: none; margin: 0; padding: 0; font-size: clamp(13px,3.9cqmin,28px); }
.found li { display: flex; align-items: center; justify-content: space-between; gap: .2em; margin-bottom: .3em; padding: .2em .25em .2em .5em; border-radius: .4em; background: #fffdf6; border: 1px solid #cfe2de; font: 800 1em/1.15 var(--font-head); font-variant-numeric: tabular-nums; }
.found li span { min-width: 0; }
.found li.fresh { background: #fbedc0; border-color: #d9b44a; }
.remove { flex: none; display: grid; place-items: center; width: 1.3em; height: 1.3em; padding: 0; border: 0; border-radius: .3em; background: none; color: #5d7a76; cursor: pointer; }
.remove:hover { background: #dcecea; color: #1d3d3a; }
.remove:focus-visible { outline: 2px solid var(--signal); outline-offset: 1px; }
.remove svg { width: .8em; height: .8em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.none { margin: 0; color: #48615e; font-size: clamp(11px,3cqmin,19px); }
/* typing the numbers is the quieter way in, under the list */
.entry { display: flex; gap: 6px; margin-top: auto; }
.entry .w-input { flex: 1; min-width: 0; font-size: clamp(11px,3cqmin,18px); }
.entry .w-btn { font-size: clamp(11px,3cqmin,18px); }
.controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.time { font: 700 clamp(14px,4cqmin,30px) var(--font-head); font-variant-numeric: tabular-nums; }
.round { display: flex; align-items: center; gap: 6px; font-size: clamp(11px,2.8cqmin,17px); color: #48615e; }
.round .w-input { width: auto; font-size: inherit; padding-block: .25em; }
.best-line { font-size: clamp(11px,2.8cqmin,17px); color: #48615e; }
/* time's up: the count, and the class's best (a new best is gold) */
.result { display: grid; gap: .2em; padding: .5em .7em; border-radius: .6em; background: #dcecea; border: 1px solid #b9d6d1; font-size: clamp(12px,3.4cqmin,24px); }
.result strong { font: 800 1em/1.2 var(--font-head); }
.result span { font-weight: 600; color: #48615e; }
.result.best { background: #fbedc0; border-color: #d9b44a; }
.result.best span { color: #7a5a00; }
@media (prefers-reduced-motion: reduce) { .numbers li { transition: none; scale: none; } .numbers li.lit { animation: none; } .bar span { transition: none; } }
</style>
