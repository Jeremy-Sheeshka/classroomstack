<script setup>
// Melody maker: tap squares to write a tune (one note per beat; high notes at the top), then play it
// on a loop. Notes are the xylophone's eight, in the same boomwhacker colours.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { audioContext } from '../../kit/audio.js';
import { mallet } from '../../kit/instruments.js';
import { BARS } from '../../kit/data/songs.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const ROWS = [...BARS.keys()].reverse(); // high C at the top
const START = [2, 1, 0, -1, 2, 1, 0, -1, 0, 0, 0, 0, 1, 1, 1, 1]; // Hot Cross Buns, to start from
const s = useWidgetState(props, { steps: 16, tempo: 110, notes: START.concat(Array(16).fill(-1)).slice(0, 32) });
const steps = computed(() => (s.steps === 8 || s.steps === 32 ? s.steps : 16));
const playing = ref(false);
const current = ref(-1);
let timer = null, raf = 0, nextAt = 0, nextStep = 0, queue = [];
const stepSec = computed(() => 60 / Math.max(50, Math.min(220, s.tempo)) / 2); // eighth notes

function tap(row, k) {
  const notes = s.notes.slice();
  notes[k] = notes[k] === row ? -1 : row;
  s.notes = notes;
  if (notes[k] >= 0 && !playing.value) mallet(BARS[row].freq);
}
function schedule() {
  const ac = audioContext();
  while (nextAt < ac.currentTime + 0.12) {
    const k = nextStep % steps.value;
    if (s.notes[k] >= 0) mallet(BARS[s.notes[k]].freq, nextAt - ac.currentTime);
    queue.push({ k, at: nextAt });
    nextAt += stepSec.value;
    nextStep += 1;
  }
  timer = setTimeout(schedule, 25);
}
function draw() { const ac = audioContext(); while (queue.length && queue[0].at <= ac.currentTime) current.value = queue.shift().k; raf = requestAnimationFrame(draw); }
function play() { const ac = audioContext(); if (!ac) return; stop(); playing.value = true; nextStep = 0; nextAt = ac.currentTime + 0.06; schedule(); draw(); }
function stop() { clearTimeout(timer); cancelAnimationFrame(raf); queue = []; playing.value = false; current.value = -1; }
onUnmounted(stop);
const clear = () => { s.notes = Array(32).fill(-1); };
const label = (row, k) => t('widgets.melody.cell', { note: BARS[row].note.replace("'", '') + (BARS[row].note.includes("'") ? ' ↑' : ''), n: k + 1, state: s.notes[k] === row ? t('widgets.rhythm.on') : t('widgets.rhythm.off') });
</script>

<template>
  <div class="mm">
    <div class="bar">
      <button v-if="!playing" class="w-btn primary" @click="play">▶ {{ t('widgets.rhythm.play') }}</button>
      <button v-else class="w-btn primary" @click="stop">■ {{ t('widgets.rhythm.stop') }}</button>
      <label class="field">{{ t('widgets.rhythm.tempo') }} <input v-model.number="s.tempo" type="range" min="60" max="200" step="5" :aria-label="t('widgets.rhythm.bpm', { n: s.tempo })" /></label>
      <label class="field">{{ t('widgets.rhythm.steps') }} <select v-model.number="s.steps" class="w-input" :aria-label="t('widgets.rhythm.steps')"><option v-for="n in [8, 16, 32]" :key="n" :value="n">{{ n }}</option></select></label>
      <button class="w-btn" @click="clear">{{ t('widgets.common.clear') }}</button>
    </div>
    <div class="grid" :style="{ gridTemplateColumns: `repeat(${steps}, 1fr)`, gridTemplateRows: `repeat(${ROWS.length}, 1fr)` }">
      <template v-for="row in ROWS" :key="row">
        <button v-for="k in steps" :key="k" class="cell" :class="{ on: s.notes[k - 1] === row, now: current === k - 1, beat: (k - 1) % 4 === 0 }"
          :style="{ '--c': BARS[row].colour }" :aria-pressed="s.notes[k - 1] === row" :aria-label="label(row, k - 1)" @click="tap(row, k - 1)"></button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.mm { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.9cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.9cqmin, 17px)/1 var(--font); color: var(--muted); }
.field input[type="range"] { width: 14cqw; }
.grid { flex: 1 1 0; min-height: 0; display: grid; gap: .5cqmin; }
.cell { min-width: 0; min-height: 0; padding: 0; border: 1px solid var(--line); border-radius: .7cqmin; background: var(--surface); }
.cell.beat { border-left: 2px solid #C4CAD6; }
.cell.on { background: var(--c); border-color: color-mix(in srgb, var(--c) 70%, #000); }
.cell.now { box-shadow: 0 0 0 2px var(--ink); }
</style>
