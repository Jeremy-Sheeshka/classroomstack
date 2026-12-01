<script setup>
import { ref, onUnmounted } from 'vue';
import { t } from '../../kit/i18n.js';
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const note = ref('--');
const cents = ref(0);
const running = ref(false);
const error = ref('');
let audioCtx = null;
let analyser = null;
let stream = null;
let raf = null;

function detectPitch(buf, sampleRate) {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.008) return null;
  const minS = Math.floor(sampleRate / 1000);
  const maxS = Math.floor(sampleRate / 60);
  let bestOff = -1;
  let bestCorr = 0;
  for (let off = minS; off < maxS; off++) {
    let corr = 0;
    for (let i = 0; i < n - off; i++) corr += buf[i] * buf[i + off];
    corr /= (n - off);
    if (corr > bestCorr) { bestCorr = corr; bestOff = off; }
  }
  if (bestOff < 0) return null;
  return sampleRate / bestOff;
}
function freqToNote(freq) {
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  const exact = 440 * Math.pow(2, (midi - 69) / 12);
  const c = Math.round(1200 * Math.log2(freq / exact));
  return { name: NOTE_NAMES[((midi % 12) + 12) % 12], octave: Math.floor(midi / 12) - 1, cents: c };
}
function loop() {
  if (!running.value) return;
  const buf = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buf);
  const f = detectPitch(buf, audioCtx.sampleRate);
  if (f && f > 50 && f < 1500) {
    const m = freqToNote(f);
    note.value = m.name + m.octave;
    cents.value = Math.max(-50, Math.min(50, m.cents));
  }
  raf = requestAnimationFrame(loop);
}
async function start() {
  error.value = '';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    running.value = true;
    loop();
  } catch {
    error.value = t('widgets.tuner.noMic');
  }
}
function stop() {
  running.value = false;
  if (raf) cancelAnimationFrame(raf);
  if (stream) stream.getTracks().forEach((track) => track.stop());
  if (audioCtx) audioCtx.close();
  stream = null; audioCtx = null;
  note.value = '--'; cents.value = 0;
}
onUnmounted(stop);
</script>
<template>
  <div class="tuner w-fill">
    <div class="note" aria-live="polite">{{ note }}</div>
    <div class="meter" role="img" :aria-label="running ? note + ': ' + (cents > 0 ? t('widgets.tuner.centsSharp', { n: cents }) : cents < 0 ? t('widgets.tuner.centsFlat', { n: -cents }) : t('widgets.tuner.inTuneLower')) : t('widgets.tuner.off')">
      <span class="centre"></span>
      <span class="needle" :class="{ good: running && Math.abs(cents) <= 5 }" :style="{ left: `calc(50% + ${(cents / 50) * 46}%)` }"></span>
    </div>
    <div class="scale" aria-hidden="true"><span>{{ t('widgets.tuner.flat') }}</span><span>{{ t('widgets.tuner.inTune') }}</span><span>{{ t('widgets.tuner.sharp') }}</span></div>
    <div v-if="error" class="err">{{ error }}</div>
    <button class="w-btn primary" @click="running ? stop() : start()">{{ running ? t('widgets.metronome.stop') : t('widgets.tuner.start') }}</button>
  </div>
</template>

<style scoped>
.note { font: 800 clamp(24px, 24cqmin, 200px)/1 var(--font-head); color: var(--ink); font-variant-numeric: tabular-nums; }
.meter { position: relative; width: min(100%, 88cqw); height: clamp(14px, 8cqmin, 48px); background: var(--cloud); border-radius: 999px; }
.centre { position: absolute; left: 50%; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: var(--green); }
.needle { position: absolute; top: 12%; bottom: 12%; width: clamp(4px, 1.8cqmin, 10px); transform: translateX(-50%); background: var(--signal); border-radius: 99px; transition: left .1s; }
.needle.good { background: var(--green); }
.scale { display: flex; justify-content: space-between; width: min(100%, 88cqw); font: 600 clamp(10px, 4.4cqmin, 20px)/1 var(--font); color: var(--muted); }
.err { color: var(--red-ink); font-size: clamp(10px, 4.2cqmin, 18px); }
@media (prefers-reduced-motion: reduce) { .needle { transition: none; } }
</style>
