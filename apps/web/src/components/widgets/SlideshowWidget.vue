<script setup>
// Slideshow: every picture in a folder of the Library, one after another (a few seconds each), or
// stepped through by hand. Choose any picture: the slideshow uses its whole folder.
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useFile } from '../../kit/fileUrl.js';
import { useLive } from '../../data/live.js';
import { pickFile } from '../../data/ui.js';
import { repo } from '../../data/repo.js';
import { reconnect } from '../../data/library.js';
import { reducedMotion } from '../../data/prefs.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { folder: null, rootId: null, seconds: 8, index: 0, playing: true, fit: 'cover' });
const live = useLive(() => (s.folder === null ? Promise.resolve([]) : repo.files.list({ folder: s.folder, rootId: s.rootId, kind: 'image' })), ['files']);
watch(() => [s.folder, s.rootId], () => live.refresh());
const pics = computed(() => live.value.value || []);
const index = computed(() => (pics.value.length ? ((s.index % pics.value.length) + pics.value.length) % pics.value.length : 0));
const current = computed(() => pics.value[index.value] || null);
const file = useFile(() => (current.value ? current.value.id : null));
const calm = reducedMotion();

let timer = null;
function schedule() {
  clearInterval(timer);
  if (s.playing && pics.value.length > 1) timer = setInterval(() => { s.index = index.value + 1; }, Math.max(2, s.seconds) * 1000);
}
watch(() => [s.playing, s.seconds, pics.value.length], schedule, { immediate: true });
onUnmounted(() => clearInterval(timer));
const step = (d) => { s.index = index.value + d; schedule(); };

async function choose() {
  const doc = await pickFile({ kinds: ['image'], title: t('widgets.media.chooseSlides'), folder: '/Pictures' });
  if (!doc) return;
  const all = await repo.files.list({ folder: doc.folder, rootId: doc.rootId, kind: 'image' });
  Object.assign(s, { folder: doc.folder, rootId: doc.rootId, index: Math.max(0, all.findIndex((f) => f.id === doc.id)) });
}
async function doReconnect() { if (await reconnect(file.reconnect.value)) file.retry(); }
const hover = ref(false);
</script>

<template>
  <div class="ss" @pointerenter="hover = true" @pointerleave="hover = false">
    <div v-if="s.folder === null" class="w-fill"><button class="w-btn primary" @click="choose">{{ t('widgets.media.chooseSlides') }}</button><span class="w-muted">{{ t('widgets.media.slidesHelp') }}</span></div>
    <div v-else-if="file.reconnect.value" class="w-fill"><span class="w-muted">{{ t('widgets.media.reconnectHelp') }}</span><button class="w-btn primary" @click="doReconnect">{{ t('widgets.media.reconnect') }}</button></div>
    <template v-else>
      <Transition :name="calm ? '' : 'fade'">
        <img v-if="file.url.value" :key="file.url.value" :src="file.url.value" :alt="current ? current.name.replace(/\.[^.]+$/, '') : ''" class="pic" :style="{ objectFit: s.fit }" />
      </Transition>
      <div class="controls" :class="{ show: hover || !s.playing }">
        <button class="w-btn round" :aria-label="t('widgets.media.previous')" @click="step(-1)">‹</button>
        <button class="w-btn round" :aria-label="s.playing ? t('widgets.media.pause') : t('widgets.media.play')" @click="s.playing = !s.playing">{{ s.playing ? '❚❚' : '▶' }}</button>
        <button class="w-btn round" :aria-label="t('widgets.media.next')" @click="step(1)">›</button>
        <span class="count">{{ t('widgets.media.of', { n: index + 1, total: pics.length }) }}</span>
        <button class="w-btn" @click="choose">{{ t('widgets.media.change') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ss { position: relative; width: 100%; height: 100%; background: #111; overflow: hidden; }
.ss > .w-fill { background: var(--surface); }
.pic { position: absolute; inset: 0; width: 100%; height: 100%; }
.fade-enter-active, .fade-leave-active { transition: opacity .8s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.controls { position: absolute; left: 50%; bottom: 2.5cqmin; transform: translateX(-50%); display: flex; align-items: center; gap: 1.2cqmin; padding: .6em .8em; border-radius: 999px; background: rgba(255,255,255,.92); opacity: 0; transition: opacity .2s; }
.controls.show, .controls:focus-within { opacity: 1; }
.controls .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
.count { font: 700 clamp(10px, 3.4cqmin, 18px)/1 var(--font); color: var(--ink); white-space: nowrap; }
</style>
