<script setup>
// Today's schedule: blocks with times. The block happening now is highlighted, with what's next.
// A block can have a picture (a schedule symbol or a photo from the Library) for a visual schedule.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';
import { prefs } from '../../data/prefs.js';
import { pickFile } from '../../data/ui.js';
import FileImage from './parts/FileImage.vue';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, {
  title: t('widgets.timetable.title'),
  blocks: [
    { start: '08:45', end: '09:00', title: t('widgets.timetable.blocks.meeting') },
    { start: '09:00', end: '10:15', title: t('widgets.timetable.blocks.math') },
    { start: '10:15', end: '10:30', title: t('widgets.timetable.blocks.recess') },
    { start: '10:30', end: '12:00', title: t('widgets.timetable.blocks.literacy') },
    { start: '12:00', end: '12:45', title: t('widgets.timetable.blocks.lunch') },
    { start: '12:45', end: '14:00', title: t('widgets.timetable.blocks.science') },
    { start: '14:00', end: '15:00', title: t('widgets.timetable.blocks.art') },
  ],
});
const COLOURS = ['var(--blue-soft)', 'var(--green-soft)', 'var(--orange-soft)', 'var(--purple-soft)', 'var(--yellow-soft)', 'var(--pink-soft)', 'var(--cyan-soft)'];
const now = ref(new Date());
let tick;
onMounted(() => { tick = setInterval(() => (now.value = new Date()), 30000); });
onUnmounted(() => clearInterval(tick));
const mins = (hhmm) => { const [h, m] = (hhmm || '0:0').split(':').map(Number); return h * 60 + m; };
const nowMin = computed(() => now.value.getHours() * 60 + now.value.getMinutes());
const sorted = computed(() => [...s.blocks].map((b, i) => ({ ...b, i })).sort((a, b) => mins(a.start) - mins(b.start)));
const currentIdx = computed(() => sorted.value.findIndex((b) => nowMin.value >= mins(b.start) && nowMin.value < mins(b.end)));
const nextBlock = computed(() => sorted.value.find((b) => mins(b.start) > nowMin.value));
function pretty(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  // 1:30 or 13:30 (the 12/24-hour preference); French writes 13 h 30
  return t('widgets.common.time', { h: prefs.timeFormat === '24h' ? h : ((h + 11) % 12) + 1, m: String(m).padStart(2, '0') });
}

const editing = ref(false);
function addBlock() {
  const last = sorted.value[sorted.value.length - 1];
  const start = last ? last.end : '09:00';
  const [h, m] = start.split(':').map(Number);
  const end = `${String(Math.min(23, h + 1)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  s.blocks = [...s.blocks, { start, end, title: t('widgets.timetable.newBlock') }];
}
function removeBlock(i) { s.blocks = s.blocks.filter((_, j) => j !== i); }
// Pictures: a few schedule symbols, or the teacher's own photo (the gym, the library, their own room).
const SYMBOLS = ['👋', '🧮', '📚', '✏️', '🔬', '🌎', '🎨', '🎵', '🏃', '🍎', '🛝', '🧘', '🧩', '💻', '🗣️', '🚌'];
const choosingFor = ref(null);
function setPicture(i, emoji = '', fileId = null) {
  s.blocks = s.blocks.map((b, j) => { if (j !== i) return b; const { emoji: _e, fileId: _f, ...rest } = b; return { ...rest, ...(emoji ? { emoji } : {}), ...(fileId ? { fileId } : {}) }; });
  choosingFor.value = null;
}
async function ownPicture(i) {
  const doc = await pickFile({ kinds: ['image'], title: t('widgets.media.choosePicture'), folder: '/Pictures' });
  if (doc) setPicture(i, '', doc.id); else choosingFor.value = null;
}
function updateBlock(i, key, value) { s.blocks = s.blocks.map((b, j) => (j === i ? { ...b, [key]: value } : b)); }
</script>

<template>
  <div class="tt">
    <div class="tt-head">
      <input v-model="s.title" class="tt-title" :aria-label="t('widgets.timetable.titleLabel')" />
      <button class="w-btn" @click="editing = !editing">{{ editing ? t('widgets.timetable.done') : t('widgets.timetable.edit') }}</button>
    </div>
    <div v-if="editing" class="tt-edit">
      <div v-for="(b, i) in s.blocks" :key="i" class="edit-row">
        <button class="w-btn round pic-btn" :aria-label="t('widgets.timetable.pictureFor', { title: b.title })" :title="t('widgets.timetable.pictureFor', { title: b.title })" @click="choosingFor = choosingFor === i ? null : i">
          <FileImage v-if="b.fileId" :file-id="b.fileId" :alt="b.title" /><template v-else>{{ b.emoji || '+' }}</template>
        </button>
        <input v-keep-typing :value="b.start" type="time" class="w-input" :aria-label="t('widgets.timetable.startOf', { title: b.title })" @change="updateBlock(i, 'start', $event.target.value)" />
        <input v-keep-typing :value="b.end" type="time" class="w-input" :aria-label="t('widgets.timetable.endOf', { title: b.title })" @change="updateBlock(i, 'end', $event.target.value)" />
        <input v-keep-typing :value="b.title" class="w-input grow" :aria-label="t('widgets.timetable.what')" @change="updateBlock(i, 'title', $event.target.value)" />
        <button class="w-btn round" :aria-label="t('widgets.timetable.remove', { title: b.title })" @click="removeBlock(i)">×</button>
        <div v-if="choosingFor === i" class="pic-choose" role="group" :aria-label="t('widgets.timetable.pictureFor', { title: b.title })">
          <button v-for="e in SYMBOLS" :key="e" class="sym" :aria-pressed="b.emoji === e" @click="setPicture(i, e)">{{ e }}</button>
          <button class="w-btn" @click="ownPicture(i)">{{ t('widgets.sticker.ownPicture') }}</button>
          <button v-if="b.emoji || b.fileId" class="w-btn" @click="setPicture(i)">{{ t('widgets.timetable.noPicture') }}</button>
        </div>
      </div>
      <button class="w-btn" @click="addBlock">{{ t('widgets.timetable.add') }}</button>
    </div>
    <template v-else>
      <ol class="tt-list">
        <li v-for="(b, k) in sorted" :key="b.i" :class="{ now: k === currentIdx, past: mins(b.end) <= nowMin }" :style="{ background: k === currentIdx ? 'var(--signal)' : COLOURS[k % COLOURS.length] }">
          <span class="time">{{ pretty(b.start) }}–{{ pretty(b.end) }}</span>
          <span v-if="b.fileId" class="pic"><FileImage :file-id="b.fileId" alt="" /></span>
          <span v-else-if="b.emoji" class="pic" aria-hidden="true">{{ b.emoji }}</span>
          <span class="what">{{ b.title }}</span>
          <span v-if="k === currentIdx" class="tag">{{ t('widgets.timetable.now') }}</span>
        </li>
      </ol>
      <div v-if="currentIdx < 0 && nextBlock" class="w-muted">{{ t('widgets.timetable.next', { title: nextBlock.title, time: pretty(nextBlock.start) }) }}</div>
    </template>
  </div>
</template>

<style scoped>
.tt { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; }
.tt-head { display: flex; align-items: center; gap: 2cqmin; }
.tt-title { flex: 1; min-width: 0; border: none; background: none; font: 800 clamp(12px, 5.5cqmin, 32px)/1.2 var(--font-head); color: var(--ink); outline: none; }
.tt-list { list-style: none; flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 1cqmin; }
.tt-list li { display: flex; align-items: center; gap: 2.5cqmin; padding: 1.2cqmin 2.5cqmin; border-radius: 2cqmin; font-size: clamp(11px, 4.4cqmin, 28px); }
.tt-list li.now { color: #fff; font-weight: 800; }
.tt-list li.past { background: var(--cloud) !important; color: var(--muted); } /* done for today: quieter, still readable */
.time { font-variant-numeric: tabular-nums; min-width: 6.5em; font-weight: 600; }
.what { flex: 1; font-weight: 700; }
.tag { font: 800 .75em/1 var(--font-head); background: rgba(0,0,0,.28); padding: .3em .6em; border-radius: 99px; }
.tt-edit { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 1.5cqmin; }
.edit-row { display: flex; flex-wrap: wrap; gap: 1.5cqmin; align-items: center; }
.pic-btn { width: 2.2em; height: 2.2em; padding: 0; overflow: hidden; flex: none; }
.pic-choose { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 1cqmin; align-items: center; padding: 1cqmin; background: var(--cloud); border-radius: 1.5cqmin; }
.sym { font-size: clamp(16px, 6cqmin, 30px); line-height: 1.2; border-radius: .25em; padding: 0 .1em; }
.sym[aria-pressed="true"] { background: var(--signal-soft); }
.pic { flex: none; width: 1.6em; height: 1.6em; display: grid; place-items: center; font-size: 1.15em; line-height: 1; border-radius: .3em; overflow: hidden; }
.edit-row .grow { flex: 1; }
</style>
