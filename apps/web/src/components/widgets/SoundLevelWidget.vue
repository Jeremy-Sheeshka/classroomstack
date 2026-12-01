<script setup>
// Noise meter: listens through the microphone and shows how loud the room is, as a face and a bar or
// in decibels (an estimate: every microphone hears differently, so "This is quiet" calibrates it). A
// graph shows the last five minutes, and the class earns a star for every quiet stretch. The sound is
// only measured, never recorded or sent anywhere. Set a "too loud" line; it alerts when crossed.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { audioContext, playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { limit: 70, sensitivity: 1, alertSound: false, view: 'meter', offset: 100, goalMin: 2, stars: 0, starsDay: null });
const level = ref(0);       // 0-100, smoothed
const dbfs = ref(-100);     // the microphone's level, smoothed (decibels below full scale)
const listening = ref(false);
const error = ref('');
const loudFor = ref(0);
const quietMs = ref(0);     // this session, under the line
const quietRun = ref(0);    // the current quiet stretch
const history = ref([]);    // one reading a second, the last five minutes
let stream = null, analyser = null, raf = 0, buf = null, last = 0, lastAlert = 0, lastSample = 0;

const loud = computed(() => level.value >= s.limit);
const mood = computed(() => (level.value < s.limit * 0.6 ? 'calm' : level.value < s.limit ? 'ok' : 'loud'));
const FACE = { calm: '🙂', ok: '😐', loud: '🙉' };
const word = (m) => t('widgets.noise.' + m);
// the level scale (0-100) is the microphone's -65 to -10 dBFS at sensitivity 1
const levelToDbfs = (lv) => (lv / 100 / Math.max(0.1, s.sensitivity)) * 55 - 65;
const decibels = computed(() => Math.max(20, Math.min(120, Math.round(dbfs.value + s.offset))));
const lineDb = computed(() => Math.round(levelToDbfs(s.limit) + s.offset));
const fmt = (ms) => { const sec = Math.floor(ms / 1000); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const stars = computed(() => (s.starsDay === today() ? s.stars : 0));

async function start() {
  error.value = '';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const ac = audioContext();
    const src = ac.createMediaStreamSource(stream);
    analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    buf = new Float32Array(analyser.fftSize);
    src.connect(analyser);
    listening.value = true;
    last = performance.now();
    lastSample = 0;
    loop();
  } catch (e) {
    error.value = e && e.name === 'NotAllowedError' ? t('widgets.noise.denied') : t('widgets.noise.none');
  }
}
function earnStar() {
  if (s.starsDay !== today()) { s.starsDay = today(); s.stars = 0; }
  s.stars += 1;
  playSound('chime', { volume: 0.4 });
}
function loop() {
  analyser.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  const rms = Math.sqrt(sum / buf.length);
  const db = 20 * Math.log10(Math.max(rms, 1e-5)); // about -100 (silence) to 0 (very loud)
  dbfs.value = dbfs.value * 0.9 + db * 0.1;
  const raw = Math.max(0, Math.min(100, ((db + 65) / 55) * 100 * s.sensitivity));
  level.value = level.value * 0.85 + raw * 0.15;
  const now = performance.now();
  const dt = Math.min(250, now - last);
  loudFor.value = loud.value ? loudFor.value + dt : 0;
  if (!loud.value) {
    quietMs.value += dt;
    quietRun.value += dt;
    if (quietRun.value >= Math.max(0.5, s.goalMin) * 60000) { quietRun.value = 0; earnStar(); }
  } else quietRun.value = 0;
  last = now;
  if (now - lastSample >= 1000) {
    lastSample = now;
    history.value = [...history.value.slice(-299), level.value];
  }
  if (loudFor.value > 1500 && s.alertSound && now - lastAlert > 5000) { lastAlert = now; playSound('beep', { volume: 0.6 }); }
  raf = requestAnimationFrame(loop);
}
function stop() {
  cancelAnimationFrame(raf);
  if (stream) stream.getTracks().forEach((tr) => tr.stop());
  stream = null; analyser = null; listening.value = false; level.value = 0; loudFor.value = 0; quietRun.value = 0;
}
/** "This is quiet": the room right now reads as 40 dB, a quiet classroom. */
function calibrate() { s.offset = Math.round(40 - dbfs.value); }
onUnmounted(stop);

// the graph: the last five minutes, with the line
const GRAPH = { w: 300, h: 60 };
const points = computed(() => history.value.map((v, i) => `${(i / 299) * GRAPH.w},${GRAPH.h - (v / 100) * GRAPH.h}`).join(' '));
</script>

<template>
  <div class="nm w-fill" :class="[mood, { alarm: loudFor > 1500 }]">
    <template v-if="!listening">
      <div class="face" aria-hidden="true">🎙️</div>
      <div class="w-muted">{{ t('widgets.noise.privacy') }}</div>
      <button class="w-btn primary" @click="start">{{ t('widgets.noise.start') }}</button>
      <div v-if="error" class="w-muted err" role="alert">{{ error }}</div>
      <div v-if="stars" class="stars" :aria-label="t('widgets.noise.starsToday', { n: stars })">{{ '⭐'.repeat(Math.min(stars, 10)) }}<span v-if="stars > 10"> ×{{ stars }}</span></div>
    </template>
    <template v-else>
      <div class="top">
        <div v-if="s.view === 'decibels'" class="db" role="meter" :aria-valuenow="decibels" aria-valuemin="20" aria-valuemax="120" :aria-label="t('widgets.noise.dbLabel', { n: decibels })">
          <span class="db-n">{{ t('widgets.noise.about', { n: decibels }) }}</span>
          <span class="db-word" aria-live="polite">{{ word(mood) }}</span>
        </div>
        <template v-else>
          <div class="face" aria-hidden="true">{{ FACE[mood] }}</div>
          <div class="word" aria-live="polite">{{ word(mood) }}</div>
        </template>
      </div>
      <div class="meter" role="meter" :aria-valuenow="Math.round(level)" aria-valuemin="0" aria-valuemax="100" :aria-label="word(mood)">
        <span class="fill" :style="{ width: level + '%' }"></span>
        <span class="limit" :style="{ left: s.limit + '%' }" :title="t('widgets.noise.line')"></span>
      </div>
      <svg v-if="history.length > 2" class="graph" :viewBox="`0 0 ${GRAPH.w} ${GRAPH.h}`" preserveAspectRatio="none" role="img" :aria-label="t('widgets.noise.graph')">
        <line :x1="0" :x2="GRAPH.w" :y1="GRAPH.h - (s.limit / 100) * GRAPH.h" :y2="GRAPH.h - (s.limit / 100) * GRAPH.h" class="g-line" />
        <polyline :points="points" class="g-trace" />
      </svg>
      <div class="w-row stats">
        <span>{{ t('widgets.noise.quietFor', { time: fmt(quietMs) }) }}</span>
        <span class="stars" :aria-label="t('widgets.noise.starsToday', { n: stars })">⭐ {{ stars }}</span>
      </div>
      <div class="w-row">
        <label class="w-muted">{{ t('widgets.noise.at') }} <input v-model.number="s.limit" type="range" min="20" max="95" :aria-label="t('widgets.noise.line')" /></label>
        <span v-if="s.view === 'decibels'" class="w-muted">{{ t('widgets.noise.lineDb', { n: lineDb }) }}</span>
        <button class="w-btn" :aria-pressed="s.view === 'decibels'" @click="s.view = s.view === 'decibels' ? 'meter' : 'decibels'">{{ s.view === 'decibels' ? t('widgets.noise.showFace') : t('widgets.noise.showDb') }}</button>
        <button v-if="s.view === 'decibels'" class="w-btn" :title="t('widgets.noise.calibrateHelp')" @click="calibrate">{{ t('widgets.noise.calibrate') }}</button>
        <button class="w-btn" @click="stop">{{ t('widgets.noise.stop') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.nm { gap: 2cqmin; }
.face { font-size: clamp(24px, 18cqmin, 120px); line-height: 1; }
.top { display: flex; flex-direction: column; align-items: center; gap: 1cqmin; }
.word, .db-word { font: 800 clamp(13px, 7cqmin, 46px)/1.1 var(--font-head); }
.db { display: flex; flex-direction: column; align-items: center; }
.db-n { font: 800 clamp(20px, 15cqmin, 110px)/1 var(--font-head); font-variant-numeric: tabular-nums; }
.meter { position: relative; width: 100%; height: clamp(10px, 7cqmin, 40px); border-radius: 999px; background: var(--cloud); overflow: hidden; border: 1px solid var(--line); }
.fill { position: absolute; inset: 0 auto 0 0; background: var(--green); border-radius: inherit; transition: width .1s linear, background .3s; }
.ok .fill { background: var(--yellow); }
.loud .fill { background: var(--red); }
.limit { position: absolute; top: -2px; bottom: -2px; width: 3px; background: var(--ink); transform: translateX(-1px); }
.alarm { animation: nm-flash 1s ease-in-out infinite; }
@keyframes nm-flash { 50% { background: var(--red-soft); } }
@media (prefers-reduced-motion: reduce) { .alarm { animation: none; background: var(--red-soft); } }
.graph { width: 100%; height: clamp(24px, 14cqmin, 90px); background: var(--cloud); border-radius: 1.5cqmin; }
.g-line { stroke: var(--ink); stroke-width: 1; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }
.g-trace { fill: none; stroke: var(--signal); stroke-width: 2; vector-effect: non-scaling-stroke; }
.stats { font-size: clamp(10px, 4cqmin, 22px); font-weight: 700; gap: 4cqmin; }
.stars { font-size: clamp(11px, 4.4cqmin, 26px); }
.err { color: var(--red-ink); }
</style>
