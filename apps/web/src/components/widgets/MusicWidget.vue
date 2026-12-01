<script setup>
// Music: calm music for work time, an upbeat song for tidying up. Built-in music made in the browser
// (nothing to download or license), your own songs from the Library as a playlist, or a streaming
// playlist by link (YouTube, Spotify, Apple Music, SoundCloud). It plays through the app's one music
// player, so it keeps playing when you change screens (the corner shows it, with a stop button), and
// a routine's music takes over from it.
import { ref, computed, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { pickFile, pickFiles } from '../../data/ui.js';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { embedUrl } from '../../kit/embedUrl.js';
import LinkPrompt from '../../kit/LinkPrompt.vue';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
// Version 2: the first version's one song (fileId, from the Library) becomes a playlist of one.
const s = useWidgetState(props, { source: '', files: [], fileId: null, loop: true, shuffle: false, minutes: 0, stream: '', streaming: false }, {
  version: 2,
  migrate: { 2: (d) => (d.fileId && !(Array.isArray(d.files) && d.files.length) ? { ...d, files: [d.fileId], source: 'files', fileId: null } : d) },
});

let player = null; // data/music.js, loaded with this tool
const music = ref({ playing: false, owner: null, source: '', title: '' });
import('../../data/music.js').then((m) => { player = m; music.value = m.music; });
const mine = computed(() => music.value.playing && music.value.owner === props.widget.id);

const BUILT_IN = ['calm', 'focus', 'upbeat'];
const filesLive = useLive(async () => (await Promise.all(s.files.map((id) => repo.files.get(id)))).filter((f) => f && !f.trashedAt), ['files'], () => s.files.join(','));
const songs = computed(() => filesLive.value.value || []);
const nameOf = (f) => f.name.replace(/\.[^.]+$/, '');
const sourceString = computed(() => (s.source && s.source.startsWith('builtin:') ? s.source : songs.value.length ? (songs.value.length > 1 ? 'files:' : 'file:') + songs.value.map((f) => f.id).join(',') : ''));
const title = computed(() => (s.source.startsWith('builtin:') ? t('music.builtin.' + s.source.slice(8)) : songs.value.length === 1 ? nameOf(songs.value[0]) : songs.value.length ? t('music.playlistTitle', { first: nameOf(songs.value[0]), n: songs.value.length - 1 }) : ''));

async function play() {
  if (!player || !sourceString.value) return;
  const until = s.minutes ? Date.now() + s.minutes * 60000 : null;
  await player.playMusic(sourceString.value, { owner: props.widget.id, until, loop: s.loop, shuffle: s.shuffle });
}
function stop() { if (player) player.stopMusic(); }
function choose(id) {
  s.source = 'builtin:' + id;
  if (mine.value) play(); // switch what's playing straight away
}
// the first song is one tap (from the Library or this computer); more can be added several at a time
async function addSongs() {
  const files = songs.value.length
    ? await pickFiles({ kinds: ['audio'], title: t('widgets.music.addSongs'), folder: '/Music', max: 40 })
    : [await pickFile({ kinds: ['audio'], title: t('widgets.media.chooseMusic'), folder: '/Music' })].filter(Boolean);
  if (!files || !files.length) return;
  s.files = [...new Set([...s.files, ...files.map((f) => f.id)])].slice(0, 100);
  s.source = 'files';
}
function removeSong(id) { s.files = s.files.filter((x) => x !== id); if (!s.files.length && s.source === 'files') s.source = ''; }
watch(() => s.minutes, () => { if (mine.value) play(); });

// streaming: a player from the music service, shown here (it plays by itself, not through the corner)
const stream = computed(() => embedUrl(s.stream));
const streamOk = computed(() => stream.value && ['youtube', 'spotify', 'apple-music', 'soundcloud', 'vimeo'].includes(stream.value.kind));
function setStream(u) { s.stream = u; s.streaming = true; if (mine.value) stop(); }
const DURATIONS = [0, 2, 5, 10, 15, 20, 30, 45];
</script>

<template>
  <div class="mu">
    <template v-if="s.streaming">
      <LinkPrompt v-if="!s.stream || !streamOk" :label="t('widgets.music.streamPrompt')" :hint="s.stream && !streamOk ? t('widgets.music.streamUnknown') : t('widgets.music.streamHint')" @save="setStream" />
      <div v-else class="mu-stream">
        <iframe :src="stream.url" :title="t('widgets.music.streamTitle')" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen" loading="lazy"></iframe>
      </div>
      <div class="w-row mu-foot">
        <button class="w-btn" @click="s.streaming = false">← {{ t('widgets.music.back') }}</button>
        <button v-if="s.stream && streamOk" class="w-btn" @click="s.stream = ''">{{ t('widgets.video.change') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="w-row mu-choices" role="group" :aria-label="t('widgets.music.what')">
        <button v-for="b in BUILT_IN" :key="b" class="w-btn" :aria-pressed="s.source === 'builtin:' + b" :class="{ on: s.source === 'builtin:' + b }" @click="choose(b)">{{ t('widgets.music.' + b) }}</button>
        <button class="w-btn" :aria-pressed="s.source === 'files'" :class="{ on: s.source === 'files' }" @click="songs.length ? (s.source = 'files') : addSongs()">{{ t('widgets.music.yourSongs') }}</button>
      </div>
      <div class="mu-now">
        <div class="mu-title">{{ title || t('widgets.music.pick') }}</div>
        <button v-if="mine" class="w-btn primary big" :aria-label="t('widgets.music.stop')" @click="stop">■</button>
        <button v-else class="w-btn primary big" :disabled="!sourceString" :aria-label="t('widgets.media.play')" @click="play">▶</button>
      </div>
      <ol v-if="s.source === 'files' && songs.length" class="mu-list">
        <li v-for="(f, i) in songs" :key="f.id"><span>{{ i + 1 }}. {{ nameOf(f) }}</span><button class="mu-x" :aria-label="t('widgets.music.remove', { name: nameOf(f) })" @click="removeSong(f.id)">×</button></li>
      </ol>
      <div class="w-row mu-foot">
        <label class="mu-for">{{ t('widgets.music.for') }}
          <select v-model.number="s.minutes" class="w-input" :aria-label="t('widgets.music.for')">
            <option v-for="m in DURATIONS" :key="m" :value="m">{{ m ? t('widgets.music.minutes', { n: m }) : t('widgets.music.untilStopped') }}</option>
          </select>
        </label>
        <template v-if="s.source === 'files'">
          <button class="w-btn" @click="addSongs">+ {{ t('widgets.music.addSongs') }}</button>
          <button class="w-btn" :aria-pressed="s.shuffle" @click="s.shuffle = !s.shuffle">🔀 {{ t('widgets.music.shuffle') }}</button>
          <button class="w-btn" :aria-pressed="s.loop" @click="s.loop = !s.loop">↻ {{ t('widgets.media.loop') }}</button>
        </template>
        <button v-else-if="!songs.length" class="w-btn" @click="addSongs">{{ t('widgets.media.chooseMusic') }}</button>
        <button class="w-btn" @click="s.streaming = true">🔗 {{ t('widgets.music.streamButton') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mu { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3.5cqmin; }
.mu-choices { justify-content: flex-start; }
.mu-choices .w-btn.on { background: var(--signal-soft); border-color: var(--signal); color: var(--signal-ink); }
.mu-now { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; gap: 4cqmin; }
.mu-title { min-width: 0; font: 800 clamp(12px, 6.5cqmin, 40px)/1.2 var(--font-head); color: var(--ink); overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.big { flex: none; font-size: clamp(16px, 9cqmin, 56px); width: 2.1em; height: 2.1em; border-radius: 50%; padding: 0; }
.mu-list { max-height: 30%; overflow: auto; list-style: none; display: flex; flex-direction: column; gap: .3em; font-size: clamp(10px, 3.8cqmin, 20px); }
.mu-list li { display: flex; align-items: center; justify-content: space-between; gap: 1em; }
.mu-x { width: 1.8em; height: 1.8em; border-radius: 50%; color: var(--muted); }
.mu-x:hover { background: var(--cloud); }
.mu-foot { justify-content: flex-start; flex: none; }
.mu-for { display: inline-flex; align-items: center; gap: .4em; font-size: clamp(10px, 3.8cqmin, 20px); color: var(--muted); font-weight: 600; }
.mu-stream { flex: 1; min-height: 0; }
.mu-stream iframe { width: 100%; height: 100%; border: none; border-radius: 2cqmin; background: var(--cloud); }
</style>
