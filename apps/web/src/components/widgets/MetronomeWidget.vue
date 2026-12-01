<script setup>
// Metronome with an accurate beat: clicks are scheduled on the audio clock, not a JS timer.
import { ref, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { audioContext, tone } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { bpm: 90, beats: 4 });
const beat = ref(-1);
const running = ref(false);
let nextTime = 0, count = 0, timer = null;

function schedule() {
  const ac = audioContext();
  while (nextTime < ac.currentTime + 0.12) {
    const at = nextTime - ac.currentTime;
    const first = count % s.beats === 0;
    tone(first ? 1500 : 1000, { at: Math.max(0, at), dur: 0.05, type: 'square', gain: first ? 0.12 : 0.08 });
    const n = count % s.beats;
    setTimeout(() => { beat.value = n; }, Math.max(0, at * 1000));
    count++;
    nextTime += 60 / s.bpm;
  }
}
function start() {
  const ac = audioContext();
  if (!ac) return;
  running.value = true; count = 0; nextTime = ac.currentTime + 0.05;
  schedule();
  timer = setInterval(schedule, 25);
}
function stop() { running.value = false; clearInterval(timer); beat.value = -1; }
function bump(d) { s.bpm = Math.max(30, Math.min(240, s.bpm + d)); }
onUnmounted(stop);
</script>

<template>
  <div class="w-fill met">
    <div class="bpm"><span>{{ s.bpm }}</span><small>{{ t('widgets.metronome.bpm') }}</small></div>
    <div class="dots" aria-hidden="true"><span v-for="i in s.beats" :key="i" :class="{ on: beat === i - 1, first: i === 1 }"></span></div>
    <input v-model.number="s.bpm" type="range" min="30" max="240" class="slider" :aria-label="t('widgets.metronome.bpmLabel')" />
    <div class="w-row">
      <button class="w-btn round" :aria-label="t('widgets.metronome.slower')" @click="bump(-5)">−</button>
      <button class="w-btn primary" @click="running ? stop() : start()">{{ running ? t('widgets.metronome.stop') : t('widgets.metronome.start') }}</button>
      <button class="w-btn round" :aria-label="t('widgets.metronome.faster')" @click="bump(5)">+</button>
      <select v-model.number="s.beats" class="w-input" :aria-label="t('widgets.metronome.beats')"><option v-for="b in [2, 3, 4, 6]" :key="b" :value="b">{{ b }}/4</option></select>
    </div>
  </div>
</template>

<style scoped>
.bpm { display: flex; flex-direction: column; align-items: center; }
.bpm span { font: 800 min(22cqw, 26cqh)/1 var(--font-head); font-variant-numeric: tabular-nums; }
.bpm small { font-size: clamp(9px, 3.6cqmin, 20px); color: var(--muted); font-weight: 600; }
.dots { display: flex; gap: 2.5cqmin; }
.dots span { width: max(10px, 6cqmin); aspect-ratio: 1; border-radius: 50%; background: var(--cloud); border: 1px solid var(--line-strong); }
.dots span.on { background: var(--signal); }
.dots span.on.first { background: var(--orange); }
.slider { width: 86%; accent-color: var(--signal); }
</style>
