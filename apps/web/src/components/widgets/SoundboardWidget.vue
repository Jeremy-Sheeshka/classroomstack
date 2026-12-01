<script setup>
// Soundboard: twelve classroom sounds made in the browser (applause, a drum roll, ta-da...), and the
// teacher's own sounds from the Library. Keys 1 to 9 play the first nine while the soundboard has focus.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { SOUNDBOARD } from '../../kit/soundboard.js';
import { audioContext } from '../../kit/audio.js';
import { prefs } from '../../data/prefs.js';
import { pickFiles } from '../../data/ui.js';
import { repo } from '../../data/repo.js';
import { fileBytes } from '../../data/library.js';
import { useLive } from '../../data/live.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { volume: 0.8, files: [] });
const lit = ref(null);
const lastKey = ref(''); // the sound played last (kept on the element for tests)
let litTimer = null;
const problem = ref('');

const mine = useLive(async () => (await Promise.all(s.files.map((id) => repo.files.get(id)))).filter((f) => f && !f.trashedAt), ['files'], () => s.files.join(','));
const pads = computed(() => [
  ...SOUNDBOARD.map((x) => ({ key: x.id, emoji: x.emoji, label: t('widgets.soundboard.sounds.' + x.id), sound: x })),
  ...((mine.value.value) || []).map((f) => ({ key: 'file:' + f.id, emoji: '🎵', label: f.name.replace(/\.[^.]+$/, ''), file: f })),
]);

const urls = new Map();
const playing = new Set();
async function playFile(f) {
  let url = urls.get(f.id);
  if (!url) {
    url = f.source === 'link' ? f.url : URL.createObjectURL(new Blob([await fileBytes(f)], { type: f.mime }));
    urls.set(f.id, url);
  }
  const a = new Audio(url);
  a.volume = Math.max(0, Math.min(1, s.volume));
  playing.add(a);
  a.addEventListener('ended', () => playing.delete(a));
  await a.play();
}
async function play(p) {
  if (prefs.sounds === false) { problem.value = t('widgets.soundboard.soundsOff'); return; }
  problem.value = '';
  lit.value = p.key;
  lastKey.value = p.key;
  clearTimeout(litTimer);
  litTimer = setTimeout(() => { lit.value = null; }, 400);
  try {
    if (p.file) { await playFile(p.file); return; }
    const ac = audioContext();
    if (!ac) return;
    const out = ac.createGain();
    out.gain.setValueAtTime(Math.max(0.0001, s.volume), ac.currentTime);
    out.connect(ac.destination);
    p.sound.play(ac, out, ac.currentTime + 0.02, 1);
    setTimeout(() => out.disconnect(), (p.sound.length + 0.5) * 1000);
  } catch (e) {
    problem.value = e && e.name === 'ReconnectNeeded' ? t('widgets.media.reconnectHelp') : t('widgets.media.error');
  }
}
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
  const p = pads.value[Number(e.key) - 1];
  if (p) { e.preventDefault(); play(p); }
}
async function addSounds() {
  const files = await pickFiles({ kinds: ['audio'], title: t('widgets.soundboard.addTitle'), folder: '/Sounds', max: 12 });
  if (files && files.length) s.files = [...new Set([...s.files, ...files.map((f) => f.id)])].slice(0, 12);
}
function removeFile(id) { s.files = s.files.filter((x) => x !== id); }
onUnmounted(() => {
  clearTimeout(litTimer);
  for (const a of playing) a.pause();
  for (const [id, url] of urls) if (!id.startsWith('http')) URL.revokeObjectURL(url);
});
</script>

<template>
  <div class="sb" tabindex="0" :aria-label="t('widgets.soundboard.keys')" :data-last="lastKey" @keydown="onKey">
    <div class="sb-grid">
      <div v-for="(p, i) in pads" :key="p.key" class="sb-cell">
        <button class="sb-pad" :class="{ lit: lit === p.key }" @click="play(p)">
          <span class="sb-emoji" aria-hidden="true">{{ p.emoji }}</span>
          <span class="sb-label">{{ p.label }}</span>
          <kbd v-if="i < 9" class="sb-key" aria-hidden="true">{{ i + 1 }}</kbd>
        </button>
        <button v-if="p.file" class="sb-remove" :aria-label="t('widgets.soundboard.remove', { name: p.label })" @click="removeFile(p.file.id)">×</button>
      </div>
    </div>
    <div class="w-row sb-foot">
      <label class="sb-vol">🔈 <input v-model.number="s.volume" type="range" min="0.05" max="1" step="0.05" :aria-label="t('widgets.media.volume')" /></label>
      <button class="w-btn" @click="addSounds">+ {{ t('widgets.soundboard.add') }}</button>
      <span v-if="problem" class="w-muted" role="status">{{ problem }}</span>
    </div>
  </div>
</template>

<style scoped>
.sb { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; outline: none; }
.sb:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); border-radius: 12px; }
.sb-grid { flex: 1; min-height: 0; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(max(84px, 22cqw), 1fr)); grid-auto-rows: minmax(64px, 1fr); gap: 2cqmin; } /* every pad in view, down to a size a finger can hit; then it scrolls */
.sb-cell { position: relative; }
.sb-pad { position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .2em; border-radius: 2.5cqmin; border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink); touch-action: manipulation; transition: transform .08s, background .15s; }
.sb-pad:hover { background: var(--cloud); }
.sb-pad.lit { transform: scale(.95); background: var(--signal-soft); border-color: var(--signal); }
.sb-emoji { font-size: clamp(18px, 8cqmin, 56px); line-height: 1; }
.sb-label { font: 700 clamp(9px, 3.4cqmin, 20px)/1.1 var(--font); text-align: center; padding: 0 .3em; overflow-wrap: anywhere; }
.sb-key { position: absolute; top: .4em; left: .5em; font: 600 clamp(8px, 2.6cqmin, 14px)/1 var(--font); color: var(--muted); }
.sb-remove { position: absolute; top: .2em; right: .3em; width: 1.6em; height: 1.6em; border-radius: 50%; font-size: clamp(10px, 3cqmin, 16px); color: var(--muted); }
.sb-foot { justify-content: flex-start; flex: none; }
.sb-vol { display: flex; align-items: center; gap: .3em; font-size: clamp(11px, 4cqmin, 20px); }
.sb-vol input { width: 24cqw; }
</style>
