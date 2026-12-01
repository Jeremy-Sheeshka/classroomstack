<script setup>
// Rhythm maker: tap boxes to build a drum pattern, then play it on a loop. Rows are drums, columns are
// steps through one bar (grouped by beat); start from a preset or from nothing.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { audioContext } from '../../kit/audio.js';
import { DRUM_PADS } from '../../kit/drumVoices.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const VOICES = ['kick', 'snare', 'hihat', 'clap', 'tomHigh', 'cowbell'];
const PAD = Object.fromEntries(DRUM_PADS.map((p) => [p.id, p]));
// Presets as positions out of 16 in one bar; a 12- or 8-step bar keeps the ones that land on a step.
const PRESETS = {
  rock: { kick: [0, 8, 10], snare: [4, 12], hihat: [0, 2, 4, 6, 8, 10, 12, 14] },
  clap: { kick: [0, 8], clap: [4, 12], hihat: [0, 4, 8, 12] },
  march: { kick: [0, 8], snare: [4, 12, 14, 15], cowbell: [0, 4, 8, 12] },
  empty: {},
};
function pattern(name, steps) {
  const p = PRESETS[name] || {};
  return Object.fromEntries(VOICES.map((v) => [v, Array.from({ length: 16 }, (_, k) => k < steps && (p[v] || []).includes((k * 16) / steps))]));
}
const s = useWidgetState(props, { tempo: 96, steps: 16, grid: pattern('rock', 16) });
const steps = computed(() => [8, 12, 16].includes(s.steps) ? s.steps : 16);
const perBeat = computed(() => steps.value / 4);
const stepSec = computed(() => 60 / Math.max(40, Math.min(200, s.tempo)) / perBeat.value);
const playing = ref(false);
const current = ref(-1);
let timer = null, raf = 0, nextAt = 0, nextStep = 0, queue = [];

function sound(v, at) { const ac = audioContext(); if (ac) PAD[v].play(ac, at ?? ac.currentTime); }
function toggle(v, k) {
  const row = s.grid[v].slice();
  row[k] = !row[k];
  s.grid = { ...s.grid, [v]: row };
  if (row[k] && !playing.value) sound(v);
}
function schedule() {
  const ac = audioContext();
  while (nextAt < ac.currentTime + 0.12) {
    const k = nextStep % steps.value;
    for (const v of VOICES) if (s.grid[v][k]) sound(v, nextAt);
    queue.push({ k, at: nextAt });
    nextAt += stepSec.value;
    nextStep += 1;
  }
  timer = setTimeout(schedule, 25);
}
function draw() {
  const ac = audioContext();
  while (queue.length && queue[0].at <= ac.currentTime) current.value = queue.shift().k;
  raf = requestAnimationFrame(draw);
}
function play() {
  const ac = audioContext();
  if (!ac) return;
  stop();
  playing.value = true;
  nextStep = 0;
  nextAt = ac.currentTime + 0.06;
  schedule();
  draw();
}
function stop() { clearTimeout(timer); cancelAnimationFrame(raf); timer = null; queue = []; playing.value = false; current.value = -1; }
onUnmounted(stop);
function preset(name) { if (name) s.grid = pattern(name, steps.value); }
function setSteps(n) { const was = steps.value; s.steps = Number(n); if (was !== s.steps) s.grid = Object.fromEntries(VOICES.map((v) => [v, Array.from({ length: 16 }, (_, k) => k < s.steps && s.grid[v][Math.round((k * was) / s.steps)] && Number.isInteger((k * was) / s.steps))])); }
const label = (v, k) => t('widgets.rhythm.step', { voice: t('widgets.drums.pads.' + v), n: k + 1, state: s.grid[v][k] ? t('widgets.rhythm.on') : t('widgets.rhythm.off') });
</script>

<template>
  <div class="rm">
    <div class="bar">
      <button v-if="!playing" class="w-btn primary" @click="play">▶ {{ t('widgets.rhythm.play') }}</button>
      <button v-else class="w-btn primary" @click="stop">■ {{ t('widgets.rhythm.stop') }}</button>
      <label class="field">{{ t('widgets.rhythm.tempo') }}
        <input v-model.number="s.tempo" type="range" min="60" max="160" step="2" :aria-label="t('widgets.rhythm.bpm', { n: s.tempo })" />
        <span class="num">{{ s.tempo }}</span>
      </label>
      <label class="field">{{ t('widgets.rhythm.steps') }}
        <select :value="steps" class="w-input" :aria-label="t('widgets.rhythm.steps')" @change="setSteps($event.target.value)"><option v-for="n in [8, 12, 16]" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <label class="field">{{ t('widgets.rhythm.startFrom') }}
        <select class="w-input" :aria-label="t('widgets.rhythm.startFrom')" @change="preset($event.target.value); $event.target.value = ''">
          <option value="">…</option>
          <option v-for="p in Object.keys(PRESETS)" :key="p" :value="p">{{ t('widgets.rhythm.presets.' + p) }}</option>
        </select>
      </label>
    </div>
    <div class="grid" :style="{ gridTemplateColumns: `auto repeat(${steps}, 1fr)` }">
      <template v-for="v in VOICES" :key="v">
        <button class="voice" :style="{ '--c': PAD[v].colour }" @pointerdown.prevent="sound(v)" @keydown.enter.prevent="sound(v)">{{ t('widgets.drums.pads.' + v) }}</button>
        <button v-for="k in steps" :key="k" class="step" :class="{ on: s.grid[v][k - 1], now: current === k - 1, beat: (k - 1) % perBeat === 0, alt: Math.floor((k - 1) / perBeat) % 2 === 1 }"
          :style="{ '--c': PAD[v].colour }" :aria-pressed="s.grid[v][k - 1]" :aria-label="label(v, k - 1)" @click="toggle(v, k - 1)"></button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.rm { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.4cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.9cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.9cqmin, 17px)/1 var(--font); color: var(--muted); }
.field input[type="range"] { width: 16cqw; }
.num { min-width: 2em; font-weight: 800; color: var(--ink); }
.grid { flex: 1; min-height: 0; display: grid; grid-auto-rows: 1fr; gap: .6cqmin; }
.voice { padding: 0 .7em; border: none; border-radius: .8cqmin; background: color-mix(in srgb, var(--c) 18%, var(--surface)); color: var(--ink); font: 700 clamp(9px, 2.6cqmin, 16px)/1 var(--font); text-align: left; white-space: nowrap; }
.step { min-width: 0; min-height: 0; padding: 0; border: 1px solid var(--line-strong); border-radius: .8cqmin; background: var(--surface); }
.step.alt { background: var(--cloud); }
.step.beat { border-left: 2px solid #8592AD; }
.step.on { background: var(--c); border-color: color-mix(in srgb, var(--c) 70%, #000); }
.step.now { box-shadow: 0 0 0 2px var(--ink); }
.step.now:not(.on) { background: #FFF3C4; }
</style>
