<script setup>
// Birthday cake: a name and the candles for their age. Tap a flame to blow it out, or press Blow and
// blow at the microphone (the sound is only measured here, never recorded or sent); when the last one
// goes out, confetti and a cheer. Sing along plays the birthday tune (from 1893, free for anyone) from
// notes. A student whose birthday is today (in My class) is one tap away.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList } from '../../kit/classList.js';
import { audioContext, tone } from '../../kit/audio.js';
import { playEffect } from '../../kit/soundboard.js';
import { today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { name: '', candles: 10, out: [] });
const roster = useClassList(props);
const todayMD = today().slice(5); // MM-DD
const birthdayKids = computed(() => roster.present.value.filter((p) => p.birthday === todayMD));

const count = computed(() => Math.max(1, Math.min(15, s.candles | 0)));
const allOut = computed(() => s.out.filter((i) => i < count.value).length >= count.value);
const x = (i) => 140 + (count.value === 1 ? 260 : (i * 520) / (count.value - 1));
function blowOut(i) {
  if (s.out.includes(i)) return;
  s.out = [...s.out, i];
  if (s.out.filter((k) => k < count.value).length >= count.value) celebrate();
}
function relight() { s.out = []; }
function celebrate() { stopMic(); playEffect('tada', 0.7); setTimeout(() => playEffect('applause', 0.6), 700); }

// the tune, note by note (frequency, beats), in C
const SONG = [[392, 0.75], [392, 0.25], [440, 1], [392, 1], [523.25, 1], [493.88, 2],
  [392, 0.75], [392, 0.25], [440, 1], [392, 1], [587.33, 1], [523.25, 2],
  [392, 0.75], [392, 0.25], [783.99, 1], [659.25, 1], [523.25, 1], [493.88, 1], [440, 2],
  [698.46, 0.75], [698.46, 0.25], [659.25, 1], [523.25, 1], [587.33, 1], [523.25, 2.5]];
const singing = ref(false);
let songTimer = null;
function sing() {
  stopMic(); // or the song would blow the candles out
  singing.value = true;
  let at = 0.05;
  for (const [freq, beats] of SONG) { tone(freq, { at, dur: beats * 0.45 * 0.95, type: 'triangle', gain: 0.18 }); at += beats * 0.45; }
  clearTimeout(songTimer);
  songTimer = setTimeout(() => { singing.value = false; }, at * 1000);
}
onUnmounted(() => clearTimeout(songTimer));

// the microphone: while it's loud, the candles go out one by one
const listening = ref(false);
const problem = ref('');
let stream = null, analyser = null, buf = null, raf = 0, loudSince = 0;
async function blow() {
  problem.value = '';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const src = audioContext().createMediaStreamSource(stream);
    analyser = audioContext().createAnalyser();
    analyser.fftSize = 1024;
    buf = new Float32Array(analyser.fftSize);
    src.connect(analyser);
    listening.value = true;
    listen();
  } catch (e) { problem.value = e && e.name === 'NotAllowedError' ? t('widgets.birthdayCake.denied') : t('widgets.birthdayCake.noMic'); }
}
function listen() {
  analyser.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  const db = 20 * Math.log10(Math.max(Math.sqrt(sum / buf.length), 1e-5));
  const now = performance.now();
  if (db > -28) {
    if (!loudSince) loudSince = now;
    if (now - loudSince > 140) { const next = [...Array(count.value).keys()].find((i) => !s.out.includes(i)); if (next !== undefined) blowOut(next); loudSince = now; }
  } else loudSince = 0;
  if (listening.value) raf = requestAnimationFrame(listen);
}
function stopMic() { listening.value = false; cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach((tr) => tr.stop()); stream = null; }
onUnmounted(stopMic);
</script>

<template>
  <div class="bc">
    <div class="bar">
      <input v-model="s.name" v-keep-typing class="w-input" maxlength="30" :placeholder="t('widgets.birthdayCake.name')" :aria-label="t('widgets.birthdayCake.name')" />
      <label class="w-muted">{{ t('widgets.birthdayCake.candles') }}
        <select v-model.number="s.candles" class="w-input" :aria-label="t('widgets.birthdayCake.candles')" @change="relight"><option v-for="n in 15" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <button v-for="p in birthdayKids" :key="p.id" class="w-btn" @click="s.name = p.name; relight()">🎂 {{ p.name }}</button>
    </div>
    <svg class="cake" viewBox="0 0 800 520" role="group" :aria-label="t('widgets.birthdayCake.cake', { n: count - s.out.filter((i) => i < count).length })">
      <ellipse cx="400" cy="470" rx="330" ry="34" fill="#E3E6EC" />
      <rect x="110" y="300" width="580" height="170" rx="24" fill="#F7B6C9" />
      <rect x="110" y="300" width="580" height="44" rx="22" fill="#FDE3EB" />
      <path d="M110,344 Q170,384 230,344 T350,344 T470,344 T590,344 T690,344" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" />
      <rect x="150" y="200" width="500" height="110" rx="20" fill="#B9E3C6" />
      <rect x="150" y="200" width="500" height="34" rx="17" fill="#E2F5E8" />
      <g v-for="i in count" :key="i">
        <rect :x="x(i - 1) - 9" y="118" width="18" height="86" rx="6" :fill="['#2B5CE6', '#E8611B', '#8A3FE0', '#12A05A'][(i - 1) % 4]" />
        <g v-if="!s.out.includes(i - 1)" class="flame" role="button" tabindex="0" :aria-label="t('widgets.birthdayCake.blowOne', { n: i })" @click="blowOut(i - 1)" @keydown.enter.prevent="blowOut(i - 1)">
          <ellipse :cx="x(i - 1)" cy="96" rx="14" ry="26" fill="#FFB020" />
          <ellipse :cx="x(i - 1)" cy="102" rx="7" ry="13" fill="#FFF3B0" />
        </g>
        <path v-else :d="`M${x(i - 1)},112 q-10,-16 4,-30 q12,-12 0,-28`" fill="none" stroke="#9AA4B6" stroke-width="5" stroke-linecap="round" class="smoke" />
      </g>
    </svg>
    <div v-if="allOut" class="party" role="status">
      <span class="confetti" aria-hidden="true">🎉🎊🎉</span>
      <span class="hb">{{ s.name ? t('widgets.birthdayCake.happyName', { name: s.name }) : t('widgets.birthdayCake.happy') }}</span>
    </div>
    <div class="w-row foot">
      <button v-if="!listening" class="w-btn primary" :disabled="allOut || singing" @click="blow">🎤 {{ t('widgets.birthdayCake.blow') }}</button>
      <button v-else class="w-btn" @click="stopMic">{{ t('widgets.birthdayCake.stopListening') }}</button>
      <button class="w-btn" :disabled="!s.out.length" @click="relight">🕯️ {{ t('widgets.birthdayCake.relight') }}</button>
      <button class="w-btn" :disabled="singing" @click="sing">🎵 {{ t('widgets.birthdayCake.sing') }}</button>
      <span v-if="problem" class="w-muted" role="alert">{{ problem }}</span>
    </div>
  </div>
</template>

<style scoped>
.bc { position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.bar { flex: none; display: flex; flex-wrap: wrap; gap: 1cqmin; align-items: center; }
.bar .w-input, .bar .w-btn, .bar .w-muted { font-size: clamp(10px, 3.4cqmin, 18px); }
.cake { flex: 1; min-height: 0; width: 100%; }
.flame { cursor: pointer; transform-box: fill-box; transform-origin: bottom center; animation: flicker .5s ease-in-out infinite alternate; outline: none; }
.flame:focus-visible ellipse:first-child { stroke: var(--signal); stroke-width: 4; }
@keyframes flicker { from { transform: scaleY(.92) rotate(-3deg); } to { transform: scaleY(1.06) rotate(3deg); } }
.smoke { opacity: .7; }
.party { position: absolute; left: 0; right: 0; top: 18%; display: flex; flex-direction: column; align-items: center; gap: .3em; pointer-events: none; animation: rise .6s ease; }
.confetti { font-size: clamp(24px, 12cqmin, 90px); }
.hb { font: 800 clamp(16px, 8cqmin, 64px)/1.1 var(--font-head); color: #B0263B; background: rgba(255,255,255,.85); padding: .1em .4em; border-radius: .3em; text-align: center; }
@keyframes rise { from { transform: translateY(10%); opacity: 0; } }
.foot { flex: none; }
.foot .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
@media (prefers-reduced-motion: reduce) { .flame, .party { animation: none; } }
</style>
