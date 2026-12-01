<script setup>
// Drum pad: eight synthesised drums to tap (or keys 1-8). Record a one- or two-bar loop: taps snap to
// the nearest sixteenth note, then the loop plays until you stop it.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { audioContext, tone } from '../../kit/audio.js';
import { DRUM_PADS } from '../../kit/drumVoices.js';
import { prefs } from '../../data/prefs.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { tempo: 96, bars: 1, loop: [] }); // loop: [{ step, pad }]
const lit = ref(new Set());
const mode = ref('idle'); // idle | recording | playing
const steps = computed(() => s.bars * 16);
const stepSec = computed(() => 60 / Math.max(40, Math.min(220, s.tempo)) / 4);
let startedAt = 0;
let timer = null;

function hit(id, at = 0) {
  if (prefs.sounds === false) return;
  const ac = audioContext();
  if (!ac) return;
  DRUM_PADS.find((p) => p.id === id).play(ac, ac.currentTime + at);
}
function flash(id) {
  lit.value = new Set([...lit.value, id]);
  setTimeout(() => { const n = new Set(lit.value); n.delete(id); lit.value = n; }, 120);
}
function tap(id) {
  hit(id);
  flash(id);
  if (mode.value !== 'recording') return;
  const ac = audioContext();
  const step = Math.round((ac.currentTime - startedAt) / stepSec.value) % steps.value;
  if (!s.loop.some((h) => h.step === step && h.pad === id)) s.loop = [...s.loop, { step, pad: id }];
}

// Schedule a whole loop at a time, a little ahead, with the audio clock (steady under load).
function scheduleFrom(t0) {
  const now = audioContext().currentTime;
  for (const h of s.loop) hit(h.pad, t0 + h.step * stepSec.value - now);
  // While recording, a soft click on every beat helps keep time.
  if (mode.value === 'recording' && prefs.sounds !== false) {
    for (let beat = 0; beat < s.bars * 4; beat++) tone(beat % 4 ? 1200 : 1600, { at: t0 + beat * 4 * stepSec.value - now, dur: 0.04, type: 'square', gain: 0.04 });
  }
}
function run() {
  const ac = audioContext();
  if (!ac) return;
  startedAt = ac.currentTime + 0.05;
  let next = startedAt;
  const tick = () => {
    const loopSec = steps.value * stepSec.value;
    while (next < ac.currentTime + 0.2) { if (mode.value === 'playing' || mode.value === 'recording') scheduleFrom(next); next += loopSec; }
    timer = setTimeout(tick, 50);
  };
  tick();
}
function stop() { clearTimeout(timer); timer = null; mode.value = 'idle'; }
function record() { stop(); mode.value = 'recording'; run(); }
function play() { stop(); if (!s.loop.length) return; mode.value = 'playing'; run(); }
onUnmounted(stop);

function onKey(e) {
  const pad = DRUM_PADS.find((p) => p.key === e.key);
  if (pad) { e.preventDefault(); tap(pad.id); }
}
</script>

<template>
  <div class="dp" tabindex="0" @keydown="onKey">
    <div class="pads">
      <button v-for="p in DRUM_PADS" :key="p.id" class="pad" :class="{ lit: lit.has(p.id) }" :style="{ '--c': p.colour }" @pointerdown.prevent.stop="tap(p.id)" @keydown.enter.prevent="tap(p.id)">
        <span class="name">{{ t('widgets.drums.pads.' + p.id) }}</span><span class="key" aria-hidden="true">{{ p.key }}</span>
      </button>
    </div>
    <div class="w-row bar">
      <button v-if="mode === 'idle'" class="w-btn" :class="{ rec: true }" @click="record">● {{ t('widgets.drums.record') }}</button>
      <button v-if="mode === 'idle'" class="w-btn primary" :disabled="!s.loop.length" @click="play">▶ {{ t('widgets.drums.play') }}</button>
      <button v-if="mode !== 'idle'" class="w-btn primary" @click="stop">■ {{ t('widgets.drums.stop') }}</button>
      <button v-if="mode === 'idle' && s.loop.length" class="w-btn" @click="s.loop = []">{{ t('widgets.drums.clearLoop') }}</button>
      <label class="tempo">{{ t('widgets.drums.tempo') }}
        <input v-model.number="s.tempo" type="range" min="60" max="160" step="2" :aria-label="t('widgets.drums.bpm', { n: s.tempo })" />
        <span>{{ s.tempo }}</span>
      </label>
    </div>
    <div class="w-muted status" aria-live="polite">{{ mode === 'recording' ? t('widgets.drums.recording') : t('widgets.drums.hits', { n: s.loop.length }) }}</div>
  </div>
</template>

<style scoped>
.dp { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 2.5cqmin; outline: none; }
.dp:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); border-radius: 12px; } /* inside the widget, which clips an outline */
.pads { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(2, 1fr); gap: 2cqmin; touch-action: none; }
.pad { position: relative; border-radius: 1.6cqmin; border: none; background: color-mix(in srgb, var(--c) 22%, var(--surface)); box-shadow: inset 0 -.8cqmin 0 color-mix(in srgb, var(--c) 45%, transparent); display: grid; place-items: center; font: 800 clamp(11px, 4.4cqmin, 26px)/1.1 var(--font-head); color: var(--ink); }
.pad.lit { background: var(--c); color: #fff; transform: translateY(.4cqmin); box-shadow: none; }
.key { position: absolute; top: .5em; right: .6em; font-size: .7em; opacity: .7; }
.bar { flex: none; }
.bar .w-btn { font-size: clamp(10px, 3.8cqmin, 22px); }
.rec { color: var(--red-ink, #B42318); }
.tempo { display: flex; align-items: center; gap: .5em; font: 600 clamp(10px, 3.6cqmin, 20px)/1 var(--font); color: var(--muted); }
.tempo input { width: 18cqw; }
.status { flex: none; text-align: center; }
@media (prefers-reduced-motion: reduce) { .pad.lit { transform: none; } }
</style>
