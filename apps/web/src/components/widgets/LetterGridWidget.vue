<script setup>
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useCountdown, formatMs } from '../../kit/countdown.js';
import { currentLocale, t } from '../../kit/i18n.js';
import { makeLetterGrid } from '../../kit/data/letterGrid.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { letters: [], durationMs: 180000, remainingMs: null, endsAt: null, countUp: false, sound: 'chime' });
// A round that ended while the page was closed comes back stopped at zero.
if (s.endsAt !== null && s.endsAt <= Date.now()) { s.endsAt = null; s.remainingMs = 0; }
const clock = useCountdown(s);
const timed = computed(() => clock.running.value || s.remainingMs !== null);
function shuffleBoard() {
  s.letters = makeLetterGrid(currentLocale());
  clock.reset();
}
if (s.letters.length !== 16 || !s.letters.every(letter => typeof letter === 'string' && /^([A-Z]|Qu)$/.test(letter))) shuffleBoard();
</script>

<template>
  <div class="letter-hunt">
    <p class="instructions">{{ t('widgets.letterGrid.play') }}</p>
    <div class="board-space">
      <ol class="letters" :aria-label="t('widgets.letterGrid.board')">
        <li v-for="(letter, i) in s.letters" :key="i">{{ letter }}</li>
      </ol>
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
.board-space { flex: 1; width: 100%; min-height: 0; container-type: size; display: grid; place-items: center; }
.letters { list-style: none; width: min(100cqw,100cqh); aspect-ratio: 1; display: grid; grid-template-columns: repeat(4,1fr); grid-template-rows: repeat(4,1fr); gap: 2%; padding: min(2.5cqw,2.5cqh); background: #745183; border-radius: 4%; }
.letters li { display: grid; place-items: center; background: #fffdf6; border-radius: 13%; font: 800 clamp(16px,13cqmin,110px)/1 var(--font-head); }
.controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.time { font: 700 clamp(14px,4cqmin,30px) var(--font-head); font-variant-numeric: tabular-nums; }
</style>
