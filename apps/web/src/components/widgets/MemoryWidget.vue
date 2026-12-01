<script setup>
// Memory match: turn over two cards at a time to find the pairs. Built-in pictures, the teacher's own
// pictures from the Library, or their own pairs (a word and its French, a sum and its answer). Teams
// take turns; a match scores and goes again.
import { ref, computed, onUnmounted } from 'vue';
import { shuffle } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { PICTURE_SETS, parsePairs } from '../../kit/data/memory.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';
import { pickFiles } from '../../data/ui.js';
import FileImage from './parts/FileImage.vue';

const props = defineProps({ widget: Object });
const SOURCES = ['animals', 'food', 'weather', 'library', 'pairs'];
const s = useWidgetState(props, { source: 'animals', pairsText: t('widgets.memory.pairsSample'), pictures: [], size: 8, teams: 2, deck: [], up: [], matched: [], turn: 0, scores: [0, 0, 0, 0], turns: 0 });
const root = ref(null);
const busy = ref(false);
let timer = null;
onUnmounted(() => clearTimeout(timer));

function deal() {
  clearTimeout(timer);
  busy.value = false;
  const all = s.source === 'pairs' ? parsePairs(s.pairsText).map(([a, b]) => [{ text: a }, { text: b }])
    : s.source === 'library' ? s.pictures.map((p) => [{ text: p.name, file: p.id }, { text: p.name, file: p.id }])
    : (PICTURE_SETS[s.source] || PICTURE_SETS.animals).map((p) => [{ text: p }, { text: p }]);
  const pairs = shuffle(all).slice(0, Math.max(2, s.size));
  const deck = shuffle(pairs.flatMap(([a, b], k) => [{ k, ...a }, { k, ...b }]));
  Object.assign(s, { deck, up: [], matched: [], turn: 0, scores: [0, 0, 0, 0], turns: 0 });
}
if (!s.deck.length) deal();
else if (s.up.length > 1) s.up = []; // two cards left showing when the page closed

const total = computed(() => s.deck.length / 2);
const done = computed(() => total.value > 0 && s.matched.length === total.value);
const cols = computed(() => { const n = s.deck.length; return n <= 16 ? 4 : n <= 20 ? 5 : 6; });
const isUp = (i) => s.up.includes(i) || s.matched.includes(s.deck[i].k);
const teamName = (i) => t('widgets.memory.team', { n: i + 1 });
const status = computed(() => {
  if (done.value) {
    if (s.teams === 1) return t('widgets.memory.allIn', { turns: t('widgets.memory.turns', { n: s.turns }) });
    const scores = s.scores.slice(0, s.teams), best = Math.max(...scores);
    return scores.filter((x) => x === best).length > 1 ? t('widgets.memory.tie') : t('widgets.memory.winner', { team: teamName(scores.indexOf(best)) });
  }
  return s.teams === 1 ? t('widgets.memory.matched', { n: s.matched.length, total: total.value }) : t('widgets.memory.turn', { team: teamName(s.turn) });
});
// Pictures are big; words shrink to fit their card.
const sizeOf = (text) => (/^\p{Extended_Pictographic}/u.test(text) && text.length <= 3 ? 'pic' : text.length <= 4 ? 'xl' : text.length <= 9 ? 'l' : text.length <= 18 ? 'm' : 's');

function flip(i) {
  if (busy.value || done.value || isUp(i)) return;
  const up = [...s.up, i];
  if (up.length < 2) { s.up = up; return; }
  const [a, b] = up;
  s.turns += 1;
  if (s.deck[a].k === s.deck[b].k) {
    const scores = s.scores.slice();
    scores[s.turn] += 1;
    Object.assign(s, { up: [], matched: [...s.matched, s.deck[a].k], scores });
    playSound('pop', { volume: 0.6 });
    if (done.value) { celebrate(root.value); playSound('chime', { volume: 0.6 }); }
    return;
  }
  s.up = up;
  busy.value = true;
  timer = setTimeout(() => { busy.value = false; Object.assign(s, { up: [], turn: (s.turn + 1) % s.teams }); }, 1300);
}

async function choosePictures() {
  const docs = await pickFiles({ kinds: ['image'], title: t('widgets.memory.pickTitle'), max: 12 });
  if (docs && docs.length >= 2) {
    s.pictures = docs.map((d) => ({ id: d.id, name: d.name.replace(/\.[^.]+$/, '') }));
    s.source = 'library';
  } else if (s.source === 'library' && s.pictures.length < 2) s.source = 'animals';
  deal();
}
function setSource(v) {
  if (v === 'library' && s.pictures.length < 2) { s.source = v; choosePictures(); return; }
  s.source = v;
  deal();
}

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.pairsText; editing.value = true; }
function save() { s.pairsText = draft.value; editing.value = false; if (parsePairs(s.pairsText).length >= 2) { s.source = 'pairs'; deal(); } }
</script>

<template>
  <div ref="root" class="mm">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.memory.pairsLabel')" :placeholder="t('widgets.memory.pairsLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.memory.savePairs') }}</button></div>
    </template>
    <template v-else>
      <div class="bar">
        <select :value="s.source" class="w-input" :aria-label="t('widgets.memory.cards')" @change="setSource($event.target.value)"><option v-for="k in SOURCES" :key="k" :value="k">{{ t('widgets.memory.sources.' + k) }}</option></select>
        <label class="field">{{ t('widgets.memory.pairs') }}
          <select v-model.number="s.size" class="w-input" :aria-label="t('widgets.memory.pairs')" @change="deal"><option v-for="n in [4, 6, 8, 10, 12]" :key="n" :value="n">{{ n }}</option></select>
        </label>
        <label class="field">{{ t('widgets.memory.teams') }}
          <select v-model.number="s.teams" class="w-input" :aria-label="t('widgets.memory.teams')" @change="deal"><option :value="1">{{ t('widgets.memory.oneTeam') }}</option><option v-for="n in [2, 3, 4]" :key="n" :value="n">{{ n }}</option></select>
        </label>
        <button class="w-btn" @click="deal">{{ t('widgets.memory.newGame') }}</button>
        <button v-if="s.source === 'pairs'" class="w-btn" @click="edit">{{ t('widgets.memory.editPairs') }}</button>
        <button v-if="s.source === 'library'" class="w-btn" @click="choosePictures">{{ t('widgets.memory.choosePictures') }}</button>
      </div>
      <div class="cards" :style="{ gridTemplateColumns: `repeat(${cols}, 1fr)` }">
        <button v-for="(c, i) in s.deck" :key="i" class="card" :class="{ up: isUp(i), matched: s.matched.includes(c.k) }"
          :aria-label="t('widgets.memory.card', { n: i + 1, what: isUp(i) ? c.text : t('widgets.memory.faceDown') })" @click="flip(i)">
          <span class="inner">
            <span class="face back" aria-hidden="true"></span>
            <span v-if="c.file" class="face front picture" aria-hidden="true"><FileImage :file-id="c.file" :alt="c.text" /></span>
            <span v-else class="face front" :class="sizeOf(c.text)" aria-hidden="true">{{ isUp(i) ? c.text : '' }}</span>
          </span>
        </button>
      </div>
      <div class="foot">
        <span class="status" aria-live="polite">{{ status }}</span>
        <span v-if="s.teams > 1" class="teams">
          <span v-for="n in s.teams" :key="n" class="team" :class="{ on: !done && s.turn === n - 1 }">{{ teamName(n - 1) }} <b>{{ s.scores[n - 1] }}</b></span>
        </span>
        <span v-else class="w-muted">{{ t('widgets.memory.turns', { n: s.turns }) }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mm { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.4cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3cqmin, 17px)/1 var(--font); color: var(--muted); }
.cards { flex: 1; min-height: 0; display: grid; grid-auto-rows: 1fr; gap: 1.2cqmin; }
.card { container-type: size; padding: 0; border: none; background: none; perspective: 900px; min-height: 0; }
.inner { position: relative; display: block; width: 100%; height: 100%; transition: transform .35s ease; transform-style: preserve-3d; }
.up .inner { transform: rotateY(180deg); }
.face { position: absolute; inset: 0; border-radius: 9cqmin; backface-visibility: hidden; display: grid; place-items: center; overflow: hidden; }
.back { background: repeating-linear-gradient(45deg, #2B5CE6 0 10px, #3D6BEB 10px 20px); border: 3px solid #1F45B4; }
.front { transform: rotateY(180deg); background: var(--surface); border: 2px solid var(--line-strong); padding: 6%; text-align: center; font-family: var(--font-head); font-weight: 800; color: var(--ink); line-height: 1.1; overflow-wrap: anywhere; }
.matched .front { border: 3px solid var(--green); background: var(--green-soft); }
.front.picture { padding: 5%; }
.pic { font-size: 56cqmin; }
.xl { font-size: 34cqmin; }
.l { font-size: 22cqmin; }
.m { font-size: 15cqmin; }
.s { font-size: 11cqmin; font-weight: 700; }
.foot { flex: none; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.5cqmin; }
.status { font: 800 clamp(11px, 4cqmin, 24px)/1.2 var(--font-head); color: var(--ink); }
.teams { display: flex; flex-wrap: wrap; gap: 1cqmin; }
.team { padding: .3em .7em; border-radius: 999px; background: var(--cloud); font: 700 clamp(10px, 3.2cqmin, 18px)/1 var(--font); color: var(--ink); }
.team.on { background: var(--ink); color: #fff; }
.edit { flex: 1; min-height: 0; resize: none; }
@media (prefers-reduced-motion: reduce) {
  .inner { transition: none; transform: none !important; }
  .front { transform: none; visibility: hidden; }
  .up .front { visibility: visible; }
  .up .back { visibility: hidden; }
}
</style>
