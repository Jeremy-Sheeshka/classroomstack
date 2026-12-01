<script setup>
// Spectrogram: a picture of sound from the microphone, scrolling left to right; low sounds at the
// bottom, high ones at the top, louder is brighter. Sing, whistle or play an instrument and watch.
// Nothing is recorded or sent anywhere: the sound is only drawn on this screen.
import { ref, onUnmounted } from 'vue';
import { audioContext } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

defineProps({ widget: Object });
const canvas = ref(null);
const state = ref('off'); // off | on | denied | none
let stream = null, analyser = null, raf = 0, bins = null;

// Colours from quiet (dark blue) through green and yellow to loud (white).
function colour(v) {
  const stops = [[0, [10, 14, 40]], [0.35, [43, 92, 230]], [0.6, [18, 160, 90]], [0.8, [242, 194, 48]], [1, [255, 255, 255]]];
  let i = 1;
  while (i < stops.length - 1 && v > stops[i][0]) i++;
  const [a, ca] = stops[i - 1], [b, cb] = stops[i];
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * k)).join(',')})`;
}
async function start() {
  const ac = audioContext();
  if (!ac || !navigator.mediaDevices) { state.value = 'none'; return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch { state.value = 'denied'; return; }
  analyser = ac.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.2;
  bins = new Uint8Array(analyser.frequencyBinCount);
  ac.createMediaStreamSource(stream).connect(analyser);
  state.value = 'on';
  draw();
}
function draw() {
  const c = canvas.value;
  if (!c || !analyser) return;
  const w = c.width, h = c.height, ctx = c.getContext('2d');
  analyser.getByteFrequencyData(bins);
  ctx.drawImage(c, -2, 0); // scroll left
  // frequencies on a log scale from about 60 Hz to 8 kHz
  const nyquist = analyser.context.sampleRate / 2;
  for (let y = 0; y < h; y++) {
    const f = 60 * Math.pow(8000 / 60, 1 - y / h);
    const v = bins[Math.min(bins.length - 1, Math.round((f / nyquist) * bins.length))] / 255;
    ctx.fillStyle = colour(v);
    ctx.fillRect(w - 2, y, 2, 1);
  }
  raf = requestAnimationFrame(draw);
}
function stop() {
  cancelAnimationFrame(raf);
  if (stream) stream.getTracks().forEach((tr) => tr.stop());
  stream = null; analyser = null;
  if (state.value === 'on') state.value = 'off';
}
function clear() { const c = canvas.value; if (c) { const ctx = c.getContext('2d'); ctx.fillStyle = colour(0); ctx.fillRect(0, 0, c.width, c.height); } }
onUnmounted(stop);
</script>

<template>
  <div class="sp">
    <div class="bar">
      <button v-if="state !== 'on'" class="w-btn primary" @click="start">🎤 {{ t('widgets.spectrogram.start') }}</button>
      <button v-else class="w-btn" @click="stop">■ {{ t('widgets.spectrogram.stop') }}</button>
      <button class="w-btn" @click="clear">{{ t('widgets.common.clear') }}</button>
      <span class="w-muted msg" aria-live="polite">{{ state === 'denied' ? t('widgets.spectrogram.denied') : state === 'none' ? t('widgets.spectrogram.none') : state === 'on' ? t('widgets.spectrogram.listening') : t('widgets.spectrogram.help') }}</span>
    </div>
    <div class="view">
      <span class="axis hi" aria-hidden="true">{{ t('widgets.spectrogram.high') }}</span>
      <canvas ref="canvas" width="600" height="300" class="canvas" role="img" :aria-label="t('widgets.spectrogram.label')"></canvas>
      <span class="axis lo" aria-hidden="true">{{ t('widgets.spectrogram.low') }}</span>
    </div>
  </div>
</template>

<style scoped>
.sp { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.msg { font-size: clamp(10px, 2.8cqmin, 16px); }
.view { position: relative; flex: 1 1 0; min-height: 0; border-radius: 1.2cqmin; overflow: hidden; background: #0A0E28; }
.canvas { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.axis { position: absolute; left: .6em; padding: .1em .4em; border-radius: .3em; background: rgba(0, 0, 0, .55); color: #fff; font: 700 clamp(9px, 2.6cqmin, 14px)/1.2 var(--font); }
.hi { top: .5em; }
.lo { bottom: .5em; }
</style>
