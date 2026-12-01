<script setup>
// Word cloud: the class's words, the ones sent most the biggest. Type them in here, or let students send
// up to three each from their own devices with the code (on a Classroom Stack server: Pro, a school's
// own, or classroom network mode). Tap a word to take it out of the cloud.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useRoom } from '../../kit/useRoom.js';
import { account, allows, startCheckout } from '../../data/account.js';
import { toast } from '../../data/status.js';
import JoinPanel from './parts/JoinPanel.vue';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { question: t('widgets.wordCloud.sampleQuestion'), typed: [], hidden: [], room: '' });
const { room, error, open, update, end } = useRoom(props.widget.id, () => s.room, (code) => { s.room = code || ''; });
const canGoLive = computed(() => account.status === 'signed-in' && !account.offline);

// the words from both places, counted together (any case), the hidden ones left out
const words = computed(() => {
  const counts = new Map();
  const add = (text, n = 1) => {
    const k = text.toLocaleLowerCase();
    const e = counts.get(k);
    if (e) e.count += n; else counts.set(k, { text, count: n, key: k });
  };
  for (const w of s.typed) add(w);
  if (room.value && room.value.words) for (const w of room.value.words) add(w.text, w.count);
  return [...counts.values()].filter((w) => !s.hidden.includes(w.key)).sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
});
const top = computed(() => Math.max(1, ...words.value.map((w) => w.count)));
// the biggest in the middle: the rest to either side, in turn
const arranged = computed(() => { const out = []; words.value.forEach((w, i) => (i % 2 ? out.push(w) : out.unshift(w))); return out; });
const size = (w) => `${(0.85 + 2.4 * Math.sqrt(w.count / top.value)).toFixed(2)}em`;
const COLOURS = ['#2B5CE6', '#E8611B', '#12A05A', '#8A3FE0', '#E13A8A', '#0E9E9A', '#B07F00'];
const colour = (w) => COLOURS[[...w.key].reduce((a, c) => a + c.charCodeAt(0), 0) % COLOURS.length];

const draft = ref('');
function addTyped() {
  const parts = draft.value.split(/[,\n;]/).map((x) => x.replace(/\s+/g, ' ').trim().slice(0, 30)).filter(Boolean);
  if (parts.length) s.typed = [...s.typed, ...parts].slice(-200);
  draft.value = '';
}
function hide(w) { s.hidden = [...s.hidden, w.key]; }
function goLive() {
  if (!allows('livePolls')) { toast(t('widgets.wordCloud.needsPro'), { actionLabel: t('account.getPro'), action: () => startCheckout('month') }); return; }
  open({ kind: 'cloud', question: s.question });
}
function setQuestion(v) { s.question = v.slice(0, 200); if (s.room) update({ question: s.question }); }
function clearAll() { s.typed = []; s.hidden = []; if (s.room) update({ clear: true }); }
</script>

<template>
  <div class="wc">
    <input v-keep-typing class="title" :value="s.question" :aria-label="t('widgets.wordCloud.questionLabel')" @change="setQuestion($event.target.value)" />
    <div class="body">
      <div class="cloud" role="group" :aria-label="t('widgets.wordCloud.cloud')">
        <button v-for="w in arranged" :key="w.key" class="word" :style="{ fontSize: size(w), color: colour(w) }" :title="t('widgets.wordCloud.hideWord', { word: w.text })" @click="hide(w)">{{ w.text }}</button>
        <p v-if="!words.length" class="w-muted empty">{{ t('widgets.wordCloud.empty') }}</p>
      </div>
      <div v-if="s.room" class="live">
        <JoinPanel :code="s.room" :status="t('widgets.wordCloud.count', { n: room ? room.voters || 0 : 0 })" />
      </div>
    </div>
    <div class="bar">
      <form class="add" @submit.prevent="addTyped">
        <input v-model="draft" class="w-input" maxlength="200" :placeholder="t('widgets.wordCloud.add')" :aria-label="t('widgets.wordCloud.addLabel')" />
        <button class="w-btn" :disabled="!draft.trim()">{{ t('widgets.wordCloud.addBtn') }}</button>
      </form>
      <button v-if="s.hidden.length" class="w-btn" @click="s.hidden = []">{{ t('widgets.wordCloud.showHidden', { n: s.hidden.length }) }}</button>
      <button class="w-btn" :disabled="!words.length && !s.hidden.length" @click="clearAll">{{ t('widgets.wordCloud.clear') }}</button>
      <button v-if="s.room" class="w-btn" @click="end">{{ t('widgets.wordCloud.end') }}</button>
      <button v-else-if="canGoLive" class="w-btn primary" @click="goLive">📱 {{ t('widgets.wordCloud.goLive') }}<span v-if="!allows('livePolls')" class="pro">Pro</span></button>
    </div>
    <p v-if="error" class="w-muted" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.wc { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.title { flex: none; border: none; background: none; text-align: center; font: 800 clamp(13px, 5.4cqmin, 40px)/1.2 var(--font-head); color: var(--ink); }
.body { flex: 1; min-height: 0; display: flex; gap: 2cqmin; }
.cloud { flex: 1; min-width: 0; overflow: hidden; display: flex; flex-wrap: wrap; align-content: center; justify-content: center; align-items: center; gap: .1em .45em; font-size: clamp(10px, 4cqmin, 30px); }
.word { font-family: var(--font-head); font-weight: 800; line-height: 1.05; background: none; border: none; padding: 0 .1em; border-radius: .2em; cursor: pointer; }
.word:hover { background: var(--cloud); text-decoration: line-through; }
.empty { font-size: clamp(10px, 3.6cqmin, 20px); }
.live { flex: 0 0 34%; min-width: 0; }
.bar { flex: none; display: flex; flex-wrap: wrap; gap: 1cqmin; align-items: center; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.4cqmin, 18px); }
.add { display: flex; gap: 1cqmin; flex: 1; min-width: 40%; }
.add .w-input { flex: 1; }
.pro { margin-left: .4em; font-size: .7em; padding: .1em .4em; border-radius: 999px; background: rgba(255,255,255,.3); }
</style>
