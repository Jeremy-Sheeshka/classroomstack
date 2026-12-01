<script setup>
// Chords: tap a key to hear the chord built on it, major (happy) or minor (sad); its notes light up.
// Play it all at once, or as an arpeggio (one note at a time, up and back down).
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { piano, midiFreq } from '../../kit/instruments.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const NAMES = tl('widgets.chords.names'); // C C♯ D … or do do♯ ré …
const BLACK = new Set([1, 3, 6, 8, 10]);
const FIRST = 48; // C3
const KEYS = Array.from({ length: 25 }, (_, i) => FIRST + i); // C3 to C5
const whites = KEYS.filter((m) => !BLACK.has(m % 12));
const s = useWidgetState(props, { root: 60, quality: 'major', arpeggio: false });
const chord = computed(() => [s.root, s.root + (s.quality === 'major' ? 4 : 3), s.root + 7]);
const lit = ref(new Set());
const nameOf = (m) => NAMES[m % 12];
const chordName = computed(() => t('widgets.chords.name', { root: nameOf(s.root), quality: t('widgets.chords.' + s.quality + 'Name') }));

function sound(notes) {
  lit.value = new Set(notes);
  if (s.arpeggio) [...notes, ...notes.slice(0, -1).reverse()].forEach((m, i) => piano(midiFreq(m), i * 0.22, 0.9));
  else notes.forEach((m) => piano(midiFreq(m)));
  setTimeout(() => { lit.value = new Set(); }, s.arpeggio ? 1300 : 900);
}
function press(m) { s.root = m; sound(chord.value); }
const whiteIndex = (m) => whites.indexOf(m);
const blackLeft = (m) => ((whiteIndex(m - 1) + 1) / whites.length) * 100;
</script>

<template>
  <div class="ch">
    <div class="bar">
      <button v-for="q in ['major', 'minor']" :key="q" class="w-btn opt" :class="{ on: s.quality === q }" :aria-pressed="s.quality === q" @click="s.quality = q; sound(chord)">{{ t('widgets.chords.' + q) }} {{ q === 'major' ? '🙂' : '🙁' }}</button>
      <label class="field"><input v-model="s.arpeggio" type="checkbox" /> {{ t('widgets.chords.arpeggio') }}</label>
      <button class="w-btn primary" @click="sound(chord)">▶ {{ t('widgets.chords.play') }}</button>
    </div>
    <div class="name" aria-live="polite">{{ chordName }} <small>{{ chord.map(nameOf).join(' · ') }}</small></div>
    <div class="piano" role="group" :aria-label="t('widgets.chords.keys')">
      <button v-for="m in whites" :key="m" class="white" :class="{ in: chord.includes(m), lit: lit.has(m) }" :aria-label="t('widgets.chords.key', { note: nameOf(m) })" @pointerdown.prevent.stop="press(m)" @keydown.enter.prevent="press(m)" @keydown.space.prevent="press(m)">
        <span>{{ nameOf(m) }}</span>
      </button>
      <button v-for="m in KEYS.filter((k) => BLACK.has(k % 12))" :key="m" class="black" :class="{ in: chord.includes(m), lit: lit.has(m) }" :style="{ left: `calc(${blackLeft(m)}% - 2.6%)` }"
        :aria-label="t('widgets.chords.key', { note: nameOf(m) })" @pointerdown.prevent.stop="press(m)" @keydown.enter.prevent="press(m)" @keydown.space.prevent="press(m)"></button>
    </div>
  </div>
</template>

<style scoped>
.ch { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3cqmin, 17px)/1 var(--font); color: var(--muted); }
.name { flex: none; font: 800 clamp(14px, 6cqmin, 40px)/1.1 var(--font-head); color: var(--ink); }
.name small { font-size: .5em; color: var(--muted); }
.piano { position: relative; flex: 1 1 0; min-height: 0; display: flex; touch-action: none; }
.white { flex: 1; display: flex; align-items: flex-end; justify-content: center; padding-bottom: .6em; border: 1px solid #9AA4B6; border-radius: 0 0 .8cqmin .8cqmin; background: #fff; font: 700 clamp(9px, 2.6cqmin, 15px)/1 var(--font); color: #3C424B; }
.white.in { background: #DCE5FB; }
.white.lit { background: #2B5CE6; color: #fff; }
.black { position: absolute; top: 0; width: 5.2%; height: 60%; border: none; border-radius: 0 0 .6cqmin .6cqmin; background: #131722; z-index: 1; }
.black.in { background: #3D5BC4; }
.black.lit { background: #6E8DF5; }
</style>
