<script setup>
// A word hunt on a 4 × 4 grid. As the class calls out words, the teacher types them in: each one is checked
// against the grid, its tiles light up in order, and it joins the list beside the grid for everyone to see.
import { computed, onUnmounted, ref, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useCountdown, formatMs } from '../../kit/countdown.js';
import { currentLocale, t } from '../../kit/i18n.js';
import { findOnGrid, gridWord, makeLetterGrid } from '../../kit/data/letterGrid.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { letters: [], found: [], durationMs: 180000, remainingMs: null, endsAt: null, countUp: false, sound: 'chime' });
// A round that ended while the page was closed comes back stopped at zero.
if (s.endsAt !== null && s.endsAt <= Date.now()) { s.endsAt = null; s.remainingMs = 0; }
const clock = useCountdown(s);
const timed = computed(() => clock.running.value || s.remainingMs !== null);
function shuffleBoard() {
  s.letters = makeLetterGrid(currentLocale());
  s.found = [];
  clock.reset();
}
if (s.letters.length !== 16 || !s.letters.every(letter => typeof letter === 'string' && /^([A-Z]|Qu)$/.test(letter))) shuffleBoard();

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

function addWord() {
  const word = gridWord(entry.value);
  if (!word) return;
  if (word.length < 3) { note.value = t('widgets.letterGrid.tooShort'); return; }
  const path = findOnGrid(s.letters, word);
  if (s.found.includes(word)) {
    note.value = t('widgets.letterGrid.already', { word });
    if (path) light(path);
    entry.value = '';
    return;
  }
  if (!path) { note.value = t('widgets.letterGrid.notOnGrid', { word }); return; }
  s.found = [word, ...s.found];
  note.value = '';
  entry.value = '';
  light(path);
}
function removeWord(word) { s.found = s.found.filter((w) => w !== word); }
</script>

<template>
  <div class="letter-hunt">
    <p class="instructions">{{ t('widgets.letterGrid.play') }}</p>
    <div class="play">
      <div class="board-space">
        <ol class="letters" :aria-label="t('widgets.letterGrid.board')">
          <li v-for="(letter, i) in s.letters" :key="i" :class="{ lit: step(i) >= 0 }" :style="step(i) >= 0 ? { '--step': step(i) } : null">{{ letter }}</li>
        </ol>
      </div>
      <section class="words" :aria-label="t('widgets.letterGrid.found')">
        <form class="entry" @submit.prevent="addWord">
          <input v-model="entry" v-keep-typing class="w-input" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" :aria-label="t('widgets.letterGrid.wordLabel')" :placeholder="t('widgets.letterGrid.wordPlaceholder')" />
          <button class="w-btn" :disabled="!entry.trim()">{{ t('widgets.letterGrid.addWord') }}</button>
        </form>
        <p class="note" role="status">{{ note }}</p>
        <h3 class="found-head">{{ t('widgets.letterGrid.found') }} <span class="found-n">{{ t('widgets.letterGrid.foundCount', { n: s.found.length }) }}</span></h3>
        <ol v-if="s.found.length" class="found">
          <li v-for="word in s.found" :key="word" :class="{ fresh: word === s.found[0] && lit.length }">
            <span>{{ word }}</span>
            <button type="button" class="remove" :aria-label="t('widgets.letterGrid.removeWord', { word })" @click="removeWord(word)">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
            </button>
          </li>
        </ol>
        <p v-else class="none">{{ t('widgets.letterGrid.none') }}</p>
      </section>
    </div>
    <div class="controls">
      <button class="w-btn primary" @click="shuffleBoard">{{ t('widgets.letterGrid.shuffle') }}</button>
      <button class="w-btn" @click="clock.toggle">{{ t(clock.running.value ? 'widgets.letterGrid.pause' : timed && !clock.finished.value ? 'widgets.letterGrid.resume' : 'widgets.letterGrid.start') }}</button>
      <span v-if="timed" role="timer" class="time">{{ formatMs(Math.max(0, clock.leftMs.value)) }}</span>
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
.letters { list-style: none; width: min(100cqw,100cqh); aspect-ratio: 1; display: grid; grid-template-columns: repeat(4,1fr); grid-template-rows: repeat(4,1fr); gap: 2%; padding: min(2.5cqw,2.5cqh); background: #745183; border-radius: 4%; }
.letters li { display: grid; place-items: center; background: #fffdf6; border-radius: 13%; font: 800 clamp(16px,13cqmin,110px)/1 var(--font-head); transition: background-color .25s, color .25s; }
.letters li.lit { background: #f6d36b; color: #4a2f00; animation: lit .45s cubic-bezier(.16,1,.3,1) both; animation-delay: calc(var(--step) * 90ms); }
@keyframes lit { from { background: #fffdf6; } }
.words { flex: 0 0 auto; max-height: 42%; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 1.2cqmin; }
@container (min-aspect-ratio: 6/5) { .words { max-height: none; } }
.entry { display: flex; gap: 6px; }
.entry .w-input { flex: 1; min-width: 0; font-size: clamp(12px,3.4cqmin,22px); text-transform: uppercase; }
.entry .w-input::placeholder { text-transform: none; }
.entry .w-btn { font-size: clamp(12px,3.4cqmin,22px); }
.note { min-height: 1.25em; margin: 0; color: #7c3a55; font: 600 clamp(11px,2.9cqmin,18px)/1.25 var(--font); }
.found-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0; font: 800 clamp(13px,4.2cqmin,30px)/1.15 var(--font-head); }
.found-n { font: 600 clamp(11px,3cqmin,20px) var(--font); color: #6d5476; font-variant-numeric: tabular-nums; }
.found { flex: 1; min-height: 0; overflow-y: auto; list-style: none; margin: 0; padding: 0; columns: 6.5em auto; column-gap: 1.6cqmin; font-size: clamp(13px,4.1cqmin,30px); }
.found li { break-inside: avoid; display: flex; align-items: center; justify-content: space-between; gap: .2em; margin-bottom: .3em; padding: .2em .25em .2em .5em; border-radius: .4em; background: #fffdf6; border: 1px solid #e1d4e6; font: 800 1em/1.15 var(--font-head); letter-spacing: .03em; }
.found li.fresh { background: #fbedc0; border-color: #d9b44a; }
.remove { flex: none; display: grid; place-items: center; width: 1.3em; height: 1.3em; padding: 0; border: 0; border-radius: .3em; background: none; color: #8a7392; cursor: pointer; }
.remove:hover { background: #efe5f2; color: #46314e; }
.remove:focus-visible { outline: 2px solid var(--signal); outline-offset: 1px; }
.remove svg { width: .8em; height: .8em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.none { margin: 0; color: #6d5476; font-size: clamp(11px,3cqmin,19px); }
.controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.time { font: 700 clamp(14px,4cqmin,30px) var(--font-head); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .letters li { transition: none; } .letters li.lit { animation: none; } }
</style>
