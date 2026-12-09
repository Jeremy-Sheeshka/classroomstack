<script setup>
// Video: YouTube (privacy-enhanced player), Vimeo, a direct video link, or a video file from the Library.
// More links make a list of videos to go through, one after another.
import { ref, computed, inject } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useFile } from '../../kit/fileUrl.js';
import { pickFile } from '../../data/ui.js';
import { reconnect } from '../../data/library.js';
import LinkPrompt from '../../kit/LinkPrompt.vue';
import { t } from '../../kit/i18n.js';
const props = defineProps({ widget: Object });
// In front of the class the video has the whole widget: the buttons for changing it are for the teacher's desk.
const classFacing = inject('classFacing', false);
const s = useWidgetState(props, { url: '', fileId: null, playlist: [], at: 0 });
const list = computed(() => (s.playlist.length ? s.playlist : s.url ? [s.url] : []));
const adding = ref(false);
function addLink(u) { s.playlist = [...list.value, u].slice(0, 30); adding.value = false; }
function go(d) { const n = list.value.length; s.at = (s.at + d + n) % n; s.url = list.value[s.at]; }
function startOver() { Object.assign(s, { url: '', playlist: [], at: 0 }); }
const file = useFile(() => s.fileId);
async function choose() { const doc = await pickFile({ kinds: ['video'], title: t('widgets.media.chooseVideoFile'), folder: '/Videos' }); if (doc) { s.fileId = doc.id; s.url = ''; } }
async function doReconnect() { if (await reconnect(file.reconnect.value)) file.retry(); }
const direct = computed(() => /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(s.url));
const embed = computed(() => {
  const u = s.url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`;
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?dnt=1`;
  return '';
});
</script>

<template>
  <div v-if="!s.url && !s.fileId" class="pick">
    <LinkPrompt :label="t('widgets.video.prompt')" :placeholder="t('widgets.video.placeholder')" :hint="t('widgets.video.hint')" @save="(u) => (s.url = u)" />
    <button class="w-btn" @click="choose">{{ t('widgets.media.or') }} {{ t('widgets.media.chooseVideoFile').toLowerCase() }}</button>
  </div>
  <div v-else-if="s.fileId" class="vid">
    <video v-if="file.url.value" :src="file.url.value" controls playsinline></video>
    <div v-else-if="file.reconnect.value" class="w-fill on-dark"><span>{{ t('widgets.media.reconnectHelp') }}</span><button class="w-btn primary" @click="doReconnect">{{ t('widgets.media.reconnect') }}</button></div>
    <button v-if="!classFacing" class="w-btn change" @click="s.fileId = null">{{ t('widgets.media.change') }}</button>
  </div>
  <div v-else class="vid">
    <video v-if="direct" :src="s.url" controls playsinline></video>
    <iframe v-else-if="embed" :src="embed" :title="t('widgets.video.title')" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
    <div v-else class="w-fill"><div class="w-muted">{{ t('widgets.video.bad') }}</div></div>
    <button v-if="!classFacing" class="w-btn change" @click="startOver">{{ t('widgets.video.change') }}</button>
    <div v-if="!classFacing || list.length > 1" class="list-bar">
      <template v-if="list.length > 1">
        <button class="w-btn round" :aria-label="t('widgets.video.previous')" @click="go(-1)">‹</button>
        <span class="pos">{{ t('widgets.video.position', { n: s.at + 1, total: list.length }) }}</span>
        <button class="w-btn round" :aria-label="t('widgets.video.next')" @click="go(1)">›</button>
      </template>
      <button v-if="!classFacing" class="w-btn" @click="adding = true">{{ t('widgets.video.addAnother') }}</button>
    </div>
    <div v-if="adding" class="adding">
      <LinkPrompt :label="t('widgets.video.prompt')" :placeholder="t('widgets.video.placeholder')" @save="addLink" />
      <button class="w-btn" @click="adding = false">{{ t('widgets.common.cancel') }}</button>
    </div>
  </div>
</template>

<style scoped>
.vid { position: relative; width: 100%; height: 100%; background: #000; }
.vid iframe, .vid video { width: 100%; height: 100%; border: none; display: block; }
.change { position: absolute; right: 2cqmin; top: 2cqmin; opacity: .75; }
.pick { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; }
.pick > :first-child { height: auto; }
.on-dark { color: #fff; }
.list-bar { position: absolute; left: 2cqmin; top: 2cqmin; display: flex; align-items: center; gap: 1cqmin; opacity: .8; }
.list-bar:hover, .list-bar:focus-within { opacity: 1; }
.list-bar .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
.pos { color: #fff; font: 700 clamp(10px, 3.4cqmin, 18px) var(--font); text-shadow: 0 1px 2px #000; }
.adding { position: absolute; inset: 0; background: var(--surface); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; }
.adding > :first-child { height: auto; }
</style>
