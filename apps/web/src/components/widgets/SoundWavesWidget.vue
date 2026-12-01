<script setup>
// Sound waves: tap a note and watch the air. Each dot is a bit of air that only rocks back and forth;
// the squeezed-together bands are what travel along. Higher notes make shorter, quicker waves that
// move at the same speed, as real sound does. Reduced motion shows one still moment of the wave.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { tone } from '../../kit/audio.js';
import { midiFreq } from '../../kit/instruments.js';
import { reducedMotion } from '../../data/prefs.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const MIDI = [60, 62, 64, 65, 67, 69, 71, 72]; // C4 to C5
const NOTES = tl('widgets.soundWaves.notes'); // C D E … or do ré mi …
const COLS = 30, ROWS = 9, GAP_X = 20, GAP_Y = 22, LEFT = 10, TOP = 14;
const MARK = { c: 15, r: 4 }; // the red dot: one bit of air to follow
const s = useWidgetState(props, { note: 0, line: true });

// Wavelength in columns and frequency in beats per second, scaled from the real pitch: one octave up
// halves the wavelength and doubles the frequency, so the wave's speed stays the same.
const ratio = computed(() => midiFreq(MIDI[s.note] ?? 60) / midiFreq(60));
const wavelength = computed(() => 14 / ratio.value);
const speed = computed(() => 0.6 * ratio.value);
const now = ref(0);
const phase = (c) => 2 * Math.PI * (speed.value * now.value - c / wavelength.value);
const dots = computed(() => {
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) out.push({ c, r, x: LEFT + c * GAP_X + 7 * Math.sin(phase(c)), y: TOP + r * GAP_Y });
  return out;
});
// The wave line: high where the air is squeezed together, low where it's spread out.
const BASE = TOP + ROWS * GAP_Y + 26;
const line = computed(() => Array.from({ length: (COLS - 1) * 4 + 1 }, (_, i) => { // first column to last
  const c = i / 4;
  return `${(LEFT + c * GAP_X).toFixed(1)},${(BASE - 16 * Math.cos(phase(c))).toFixed(1)}`;
}).join(' '));

let raf = 0, start = 0;
function frame(ts) {
  if (!start) start = ts;
  now.value = (ts - start) / 1000;
  raf = requestAnimationFrame(frame);
}
onMounted(() => { if (!reducedMotion()) raf = requestAnimationFrame(frame); });
onUnmounted(() => cancelAnimationFrame(raf));

function play(i) {
  s.note = i;
  tone(midiFreq(MIDI[i]), { dur: 1.2, type: 'sine', gain: 0.18, attack: 0.03 });
}
</script>

<template>
  <div class="sw">
    <div class="bar">
      <div class="keys" role="group" :aria-label="t('widgets.soundWaves.keys')">
        <button v-for="(n, i) in NOTES" :key="i" class="key" :class="{ on: s.note === i }" :aria-pressed="s.note === i" :aria-label="t('widgets.piano.play', { note: n })" @click="play(i)">{{ n }}</button>
      </div>
      <label class="field"><input v-model="s.line" type="checkbox" /> {{ t('widgets.soundWaves.line') }}</label>
    </div>
    <svg class="air" :viewBox="`0 0 ${LEFT * 2 + (COLS - 1) * GAP_X} ${BASE + 24}`" role="img" :aria-label="t('widgets.soundWaves.air', { note: NOTES[s.note] })">
      <circle v-for="d in dots" :key="d.c + '-' + d.r" :cx="d.x" :cy="d.y" :r="d.c === MARK.c && d.r === MARK.r ? 6 : 4" :class="{ mark: d.c === MARK.c && d.r === MARK.r }" />
      <polyline v-if="s.line" class="wave" :points="line" />
    </svg>
    <p class="w-muted help">{{ t('widgets.soundWaves.help') }}</p>
  </div>
</template>

<style scoped>
.sw { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.6cqmin; flex: none; }
.keys { display: flex; gap: .8cqmin; flex-wrap: wrap; }
.key { min-width: 2.4em; min-height: 2.2em; padding: .2em .5em; border-radius: .5em; border: 1px solid var(--line-strong); background: var(--surface); font: 700 clamp(11px, 3.2cqmin, 18px)/1 var(--font); color: var(--ink); }
.key.on { background: var(--signal); border-color: var(--signal); color: #fff; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3cqmin, 17px)/1 var(--font); color: var(--muted); }
.air { flex: 1 1 0; min-height: 0; width: 100%; }
.air circle { fill: #8A94A6; }
.air circle.mark { fill: var(--red); }
.wave { fill: none; stroke: var(--signal); stroke-width: 2.5; stroke-linejoin: round; }
.help { flex: none; font-size: clamp(10px, 2.8cqmin, 16px); text-align: center; }
</style>
