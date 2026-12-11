<script setup>
// A word hunt on a 4 × 4 grid. A student (or the teacher) swipes a word across the grid, from letter to
// neighbouring letter, on the board or with a mouse; when they let go, the word joins the list beside the grid
// for everyone to see. A word can also be typed in, and is then checked against the grid the same way.
// A round lasts one to five minutes (the teacher chooses); at time's up the tool says how many words the class
// found, and keeps the class's best for each length of round.
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useCountdown, formatMs } from '../../kit/countdown.js';
import { celebrate } from '../../kit/celebrate.js';
import { today } from '../../kit/day.js';
import { currentLocale, t } from '../../kit/i18n.js';
import { findOnGrid, gridWord, loadGridWords, makeLetterGrid, wordsOnGrid } from '../../kit/data/letterGrid.js';
import { useGridSwipe } from '../../kit/gridSwipe.js';

const props = defineProps({ widget: Object });
// best: the class's best round for each length, { '3': { words, day } }; result: how the last round ended;
// lang: the language the letters were dealt in, so the words left are counted in it (null: grids from before)
const s = useWidgetState(props, { letters: [], found: [], durationMs: 180000, remainingMs: null, endsAt: null, countUp: false, sound: 'chime', best: {}, result: null, lang: null });
// A round that ended while the page was closed comes back stopped at zero.
if (s.endsAt !== null && s.endsAt <= Date.now()) { s.endsAt = null; s.remainingMs = 0; }
const clock = useCountdown(s);
const timed = computed(() => clock.running.value || s.remainingMs !== null);
function shuffleBoard() {
  s.letters = makeLetterGrid(currentLocale());
  s.lang = currentLocale();
  s.found = [];
  s.result = null;
  clock.reset();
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
const best = computed(() => (s.best && s.best[minutes.value]) || null);
const root = ref(null);
// at time's up: how many words the class found, and a new class best if they beat it
watch(() => clock.finished.value, (done) => {
  if (!done || s.remainingMs !== 0) return;
  const words = s.found.length;
  const newBest = words > 0 && words > (best.value ? best.value.words : 0);
  if (newBest) s.best = { ...(s.best || {}), [minutes.value]: { words, day: today() } };
  s.result = { words, minutes: minutes.value, newBest };
  if (newBest) celebrate(root.value);
});
function toggleClock() {
  if (!clock.running.value && (clock.finished.value || s.remainingMs === null)) s.result = null; // a new round
  clock.toggle();
}
const showResult = computed(() => !!s.result && clock.finished.value);
if (s.letters.length !== 16 || !s.letters.every(letter => typeof letter === 'string' && /^([A-Z]|Qu)$/.test(letter))) shuffleBoard();

// ---- how many words are left: the words of the tool's own list (kit/data/letterGridWords) that are on this grid
const words = shallowRef(null);
const lang = () => s.lang || currentLocale();
watch(lang, (want) => {
  // a list that can't load (offline before the app was saved for offline use) leaves the game without its count
  loadGridWords(want).then((list) => { if (lang() === want) words.value = list; }).catch(() => {});
}, { immediate: true });
const onGrid = computed(() => (words.value ? new Set(wordsOnGrid(s.letters, words.value)) : null));
const left = computed(() => (onGrid.value ? [...onGrid.value].filter((word) => !s.found.includes(word)).length : null));
const done = computed(() => (onGrid.value && onGrid.value.size ? 100 * (1 - left.value / onGrid.value.size) : 100));
watch(left, (now, before) => { if (now === 0 && before > 0) celebrate(root.value); });
// a word the class found that isn't on the list: it stays (the class decides), it just doesn't count down
const unlisted = (word) => !!onGrid.value && !onGrid.value.has(word);

const entry = ref('');
const note = ref('');
watch(entry, (typed) => { if (typed) note.value = ''; }); // a new word clears the last one's message
const lit = ref([]); // the tiles of the word just added, lit in order for a moment
let unlight = null;
function light(path) {
  lit.value = path;
  clearTimeout(unlight);
  unlight = setTimeout(() => { lit.value = []; }, 2200);
}
onUnmounted(() => clearTimeout(unlight));
const step = (i) => lit.value.indexOf(i);

// A word found by a swipe or by typing: on the list once, with its tiles lit in turn.
function accept(word, path) {
  if (word.length < 3) { note.value = t('widgets.letterGrid.tooShort'); return; }
  if (s.found.includes(word)) note.value = t('widgets.letterGrid.already', { word });
  else {
    s.found = [word, ...s.found];
    note.value = unlisted(word) ? t('widgets.letterGrid.notListed', { word }) : '';
  }
  light(path);
}
function addWord() {
  const word = gridWord(entry.value);
  if (!word) return;
  if (word.length < 3) { note.value = t('widgets.letterGrid.tooShort'); return; }
  const path = findOnGrid(s.letters, word);
  if (!path) { note.value = t('widgets.letterGrid.notOnGrid', { word }); return; }
  accept(word, path);
  entry.value = '';
}
function removeWord(word) { s.found = s.found.filter((w) => w !== word); }

// ---- swiping: press on a letter, slide through its neighbours, let go to add the word (kit/gridSwipe.js)
const gridEl = ref(null);
const swipe = useGridSwipe(gridEl, (tiles) => accept(gridWord(tiles.map((i) => s.letters[i]).join('')), tiles));
const { path, move: swipeMove, end: swipeEnd, cancel: swipeCancel, swiped, trail } = swipe;
const swipeWord = computed(() => path.value.map((i) => s.letters[i]).join('').toUpperCase());
function swipeStart(e) { if (swipe.start(e)) note.value = ''; }
</script>

<template>
  <div ref="root" class="letter-hunt">
    <p class="instructions">{{ t('widgets.letterGrid.play') }}</p>
    <div class="play">
      <div class="board-space">
        <div ref="gridEl" class="grid" data-no-drag @pointerdown="swipeStart" @pointermove="swipeMove" @pointerup="swipeEnd" @pointercancel="swipeCancel">
          <ol class="letters" :aria-label="t('widgets.letterGrid.board')">
            <li v-for="(letter, i) in s.letters" :key="i" :class="{ lit: step(i) >= 0, swiped: swiped(i) }" :style="step(i) >= 0 ? { '--step': step(i) } : null">{{ letter }}</li>
          </ol>
          <svg v-if="trail" class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline :points="trail" /></svg>
        </div>
      </div>
      <section class="words" :aria-label="t('widgets.letterGrid.found')">
        <div v-if="showResult" class="result" :class="{ best: s.result.newBest }" role="status">
          <strong>{{ t('widgets.letterGrid.timesUp', { n: s.result.words }) }}</strong>
          <span v-if="s.result.newBest">{{ t('widgets.letterGrid.newBest') }}</span>
          <span v-else-if="best">{{ t('widgets.letterGrid.best', { n: best.words, m: minutes }) }}</span>
        </div>
        <p v-if="path.length" class="swiping" aria-hidden="true">{{ swipeWord }}</p>
        <p v-else-if="!showResult || note" class="note" role="status">{{ note }}</p>
        <h3 class="found-head">{{ t('widgets.letterGrid.found') }} <span class="found-n">{{ t('widgets.letterGrid.foundCount', { n: s.found.length }) }}</span></h3>
        <p v-if="onGrid && onGrid.size" class="left">
          <span class="left-n">{{ left ? t('widgets.letterGrid.left', { n: left }) : t('widgets.letterGrid.allFound') }}</span>
          <span class="bar" aria-hidden="true"><span :style="{ width: done + '%' }" /></span>
        </p>
        <ol v-if="s.found.length" class="found">
          <li v-for="word in s.found" :key="word" :class="{ fresh: word === s.found[0] && lit.length, extra: unlisted(word) }">
            <span>{{ word }}</span>
            <button type="button" class="remove" :aria-label="t('widgets.letterGrid.removeWord', { word })" @click="removeWord(word)">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
            </button>
          </li>
        </ol>
        <p v-else class="none">{{ t('widgets.letterGrid.none') }}</p>
        <form class="entry" @submit.prevent="addWord">
          <input v-model="entry" v-keep-typing class="w-input" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" :aria-label="t('widgets.letterGrid.wordLabel')" :placeholder="t('widgets.letterGrid.wordPlaceholder')" />
          <button class="w-btn" :disabled="!entry.trim()">{{ t('widgets.letterGrid.addWord') }}</button>
        </form>
      </section>
    </div>
    <div class="controls">
      <button class="w-btn primary" @click="shuffleBoard">{{ t('widgets.letterGrid.shuffle') }}</button>
      <button class="w-btn" @click="toggleClock">{{ t(clock.running.value ? 'widgets.letterGrid.pause' : timed && !clock.finished.value ? 'widgets.letterGrid.resume' : 'widgets.letterGrid.start', { m: minutes }) }}</button>
      <label v-if="!timed || clock.finished.value" class="round">{{ t('widgets.letterGrid.round') }}
        <select class="w-input" :value="minutes" @change="setRound">
          <option v-for="m in ROUNDS" :key="m" :value="m">{{ t('widgets.letterGrid.minutes', { m }) }}</option>
        </select>
      </label>
      <span v-if="timed" role="timer" class="time">{{ formatMs(Math.max(0, clock.leftMs.value)) }}</span>
      <span v-if="best && !showResult" class="best-line">{{ t('widgets.letterGrid.best', { n: best.words, m: minutes }) }}</span>
    </div>
  </div>
</template>

<style scoped>
.letter-hunt { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 2cqmin; padding: 3cqmin; background: #f8f3fa; color: #46314e; }
.instructions { text-align: center; font-size: clamp(12px,3.1cqmin,21px); }
/* the grid and the words found: side by side in a wide tool, the words underneath in a tall one */
.play { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; gap: 2.4cqmin; }
@container (min-aspect-ratio: 6/5) { .play { flex-direction: row; } .words { flex: 0 0 38%; } }
.board-space { flex: 1; width: 100%; min-height: 0; min-width: 0; container-type: size; display: grid; place-items: center; }
/* swiping happens here: no scrolling, zooming or text selection while a finger or pen moves across it */
.grid { position: relative; width: min(100cqw,100cqh); aspect-ratio: 1; touch-action: none; user-select: none; -webkit-user-select: none; cursor: pointer; }
.letters { list-style: none; width: 100%; height: 100%; display: grid; grid-template-columns: repeat(4,1fr); grid-template-rows: repeat(4,1fr); gap: 2%; padding: min(2.5cqw,2.5cqh); background: #745183; border-radius: 4%; }
.letters li { display: grid; place-items: center; background: #fffdf6; border-radius: 13%; font: 800 clamp(16px,13cqmin,110px)/1 var(--font-head); transition: background-color .25s, color .25s, scale .15s ease-out; }
.letters li.swiped { background: #f6d36b; color: #4a2f00; scale: 1.04; }
.letters li.lit { background: #f6d36b; color: #4a2f00; animation: lit .45s cubic-bezier(.16,1,.3,1) both; animation-delay: calc(var(--step) * 90ms); }
@keyframes lit { from { background: #fffdf6; } }
.trail { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.trail polyline { fill: none; stroke: rgba(176, 116, 0, .55); stroke-width: clamp(6px, 2.4cqmin, 18px); stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.words { flex: 0 0 auto; max-height: 42%; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 1.2cqmin; }
@container (min-aspect-ratio: 6/5) { .words { max-height: none; } }
.swiping { min-height: 1.25em; margin: 0; font: 800 clamp(14px,4.6cqmin,34px)/1.15 var(--font-head); letter-spacing: .04em; color: #8a5a00; }
.note { min-height: 1.25em; margin: 0; color: #7c3a55; font: 600 clamp(11px,2.9cqmin,18px)/1.25 var(--font); }
.found-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0; font: 800 clamp(13px,4.2cqmin,30px)/1.15 var(--font-head); }
.found-n { font: 600 clamp(11px,3cqmin,20px) var(--font); color: #6d5476; font-variant-numeric: tabular-nums; }
.found { flex: 1; min-height: 0; overflow-y: auto; list-style: none; margin: 0; padding: 0; columns: 6.5em auto; column-gap: 1.6cqmin; font-size: clamp(13px,4.1cqmin,30px); }
.found li { break-inside: avoid; display: flex; align-items: center; justify-content: space-between; gap: .2em; margin-bottom: .3em; padding: .2em .25em .2em .5em; border-radius: .4em; background: #fffdf6; border: 1px solid #e1d4e6; font: 800 1em/1.15 var(--font-head); letter-spacing: .03em; }
.found li.fresh { background: #fbedc0; border-color: #d9b44a; }
.found li.extra { border-style: dashed; border-color: #a58cae; }
/* how many are left, and under it a bar that fills as the class finds them */
.left { display: grid; gap: .3em; margin: 0; font: 700 clamp(11px,3.1cqmin,21px)/1.2 var(--font); color: #5e3f6b; font-variant-numeric: tabular-nums; }
.bar { height: .45em; border-radius: 999px; background: #e1d4e6; overflow: hidden; }
.bar span { display: block; height: 100%; border-radius: inherit; background: #745183; transition: width .4s ease-out; }
.remove { flex: none; display: grid; place-items: center; width: 1.3em; height: 1.3em; padding: 0; border: 0; border-radius: .3em; background: none; color: #8a7392; cursor: pointer; }
.remove:hover { background: #efe5f2; color: #46314e; }
.remove:focus-visible { outline: 2px solid var(--signal); outline-offset: 1px; }
.remove svg { width: .8em; height: .8em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.none { margin: 0; color: #6d5476; font-size: clamp(11px,3cqmin,19px); }
/* typing a word is the quieter way in, under the list */
.entry { display: flex; gap: 6px; margin-top: auto; }
.entry .w-input { flex: 1; min-width: 0; font-size: clamp(11px,3cqmin,18px); text-transform: uppercase; }
.entry .w-input::placeholder { text-transform: none; }
.entry .w-btn { font-size: clamp(11px,3cqmin,18px); }
.controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.time { font: 700 clamp(14px,4cqmin,30px) var(--font-head); font-variant-numeric: tabular-nums; }
.round { display: flex; align-items: center; gap: 6px; font-size: clamp(11px,2.8cqmin,17px); color: #6d5476; }
.round .w-input { width: auto; font-size: inherit; padding-block: .25em; }
.best-line { font-size: clamp(11px,2.8cqmin,17px); color: #6d5476; }
/* time's up: the count, and the class's best (a new best is gold) */
.result { display: grid; gap: .2em; padding: .5em .7em; border-radius: .6em; background: #efe5f2; border: 1px solid #d9c6df; font-size: clamp(12px,3.4cqmin,24px); }
.result strong { font: 800 1em/1.2 var(--font-head); }
.result span { font-weight: 600; color: #6d5476; }
.result.best { background: #fbedc0; border-color: #d9b44a; }
.result.best span { color: #7a5a00; }
@media (prefers-reduced-motion: reduce) { .letters li { transition: none; scale: none; } .letters li.lit { animation: none; } .bar span { transition: none; } }
</style>
