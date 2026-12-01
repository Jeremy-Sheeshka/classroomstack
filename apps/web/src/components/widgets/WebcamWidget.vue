<script setup>
// Webcam / document camera: a camera shown live on the board. Nothing is recorded or sent anywhere.
// Freeze holds the picture while you take the camera away; "Save a picture" keeps one in your files.
// The camera turns off as soon as the widget leaves the screen.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { repo } from '../../data/repo.js';
import { act, toast } from '../../data/status.js';
import { today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { deviceId: '', mirror: false, rotate: 0, zoom: 1 });
const video = ref(null);
const state = ref('checking'); // checking | idle | starting | live | denied | none | error
const devices = ref([]);
const frozen = ref('');
let stream = null;

const view = computed(() => ({ transform: `rotate(${s.rotate}deg) scale(${s.mirror ? -s.zoom : s.zoom}, ${s.zoom})` }));

function stop() {
  if (stream) stream.getTracks().forEach((tr) => tr.stop());
  stream = null;
}
async function start() {
  stop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { state.value = 'none'; return; }
  state.value = 'starting';
  try {
    const video0 = s.deviceId ? { deviceId: { exact: s.deviceId }, width: { ideal: 1920 } } : { width: { ideal: 1920 } };
    stream = await navigator.mediaDevices.getUserMedia({ video: video0, audio: false });
    if (!video.value) { stop(); return; } // the widget closed while the browser was asking
    video.value.srcObject = stream;
    await video.value.play().catch(() => {});
    state.value = 'live';
    devices.value = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  } catch (e) {
    stop();
    if (e.name === 'OverconstrainedError' && s.deviceId) { s.deviceId = ''; start(); return; } // that camera is gone: use any
    state.value = e.name === 'NotAllowedError' ? 'denied' : e.name === 'NotFoundError' ? 'none' : 'error';
  }
}
// Start by itself when the browser already allows the camera; otherwise wait for a tap.
onMounted(async () => {
  try {
    const p = navigator.permissions && (await navigator.permissions.query({ name: 'camera' }));
    if (p && p.state === 'granted') { start(); return; }
  } catch { /* this browser can't say: wait for a tap */ }
  if (state.value === 'checking') state.value = 'idle';
});
onUnmounted(stop);

function chooseCamera(id) { s.deviceId = id; frozen.value = ''; start(); }
function grab() {
  const v = video.value;
  const c = document.createElement('canvas');
  c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  return c;
}
function toggleFreeze() { frozen.value = frozen.value ? '' : grab().toDataURL('image/jpeg', 0.92); }
async function snapshot() {
  const blob = await new Promise((res) => grab().toBlob(res, 'image/png'));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const doc = await act(null, () => repo.files.add({ name: `${t('widgets.webcam.camera')} ${today()} ${new Date().toTimeString().slice(0, 5).replace(':', '.')}.png`, mime: 'image/png', bytes, folder: '/Camera' }));
  if (doc) toast(t('widgets.webcam.saved'), { kind: 'success' });
}
</script>

<template>
  <div class="cam">
    <div class="stage">
      <video v-show="state === 'live' && !frozen" ref="video" class="feed" :style="view" muted playsinline :aria-label="t('widgets.webcam.live')"></video>
      <img v-if="frozen" :src="frozen" class="feed" :style="view" :alt="t('widgets.webcam.still')" />
      <div v-if="state !== 'live'" class="msg w-fill">
        <template v-if="state === 'checking'"></template>
        <template v-else-if="state === 'starting'"><span class="w-muted">{{ t('widgets.webcam.starting') }}</span></template>
        <template v-else>
          <span v-if="state !== 'idle'" class="w-muted">{{ t('widgets.webcam.' + state) }}</span>
          <button class="w-btn primary" @click="start">{{ state === 'idle' ? t('widgets.webcam.turnOn') : t('widgets.webcam.tryAgain') }}</button>
          <span class="w-muted small">{{ t('widgets.webcam.private') }}</span>
        </template>
      </div>
    </div>
    <div v-if="state === 'live'" class="tools">
      <select v-if="devices.length > 1" class="w-input" :value="s.deviceId" :aria-label="t('widgets.webcam.camera')" @change="chooseCamera($event.target.value)">
        <option v-for="(d, i) in devices" :key="d.deviceId" :value="d.deviceId">{{ d.label || t('widgets.webcam.camera') + ' ' + (i + 1) }}</option>
      </select>
      <button class="w-btn" :aria-pressed="s.mirror" @click="s.mirror = !s.mirror">{{ t('widgets.webcam.mirror') }}</button>
      <button class="w-btn" @click="s.rotate = (s.rotate + 90) % 360">{{ t('widgets.webcam.rotate') }} ↻</button>
      <button class="w-btn" :aria-label="t('widgets.webcam.zoomOut')" :disabled="s.zoom <= 1" @click="s.zoom = Math.max(1, Math.round((s.zoom - 0.25) * 100) / 100)">−</button>
      <button class="w-btn" :aria-label="t('widgets.webcam.zoomIn')" :disabled="s.zoom >= 3" @click="s.zoom = Math.min(3, Math.round((s.zoom + 0.25) * 100) / 100)">+</button>
      <button class="w-btn" :class="{ primary: frozen }" :aria-pressed="!!frozen" @click="toggleFreeze">{{ frozen ? t('widgets.webcam.unfreeze') : t('widgets.webcam.freeze') }}</button>
      <button class="w-btn" @click="snapshot">{{ t('widgets.webcam.snapshot') }}</button>
    </div>
  </div>
</template>

<style scoped>
.cam { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 1.5cqmin; }
.stage { position: relative; flex: 1; min-height: 0; border-radius: 1.4cqmin; overflow: hidden; background: #15171f; display: grid; place-items: center; }
.feed { width: 100%; height: 100%; object-fit: contain; transition: transform .2s; }
.msg { position: absolute; inset: 0; background: var(--cloud); }
.small { font-size: clamp(9px, 3.2cqmin, 16px); }
.tools { display: flex; flex-wrap: wrap; gap: 1.2cqmin; justify-content: center; flex: none; }
.tools .w-btn, .tools .w-input { font-size: clamp(10px, 3.4cqmin, 18px); min-height: 2em; padding: .3em .7em; }
@media (prefers-reduced-motion: reduce) { .feed { transition: none; } }
</style>
