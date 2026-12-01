<script setup>
// Would you rather (two choices, with a quick show-of-hands count) or a question of the day. Use the
// questions that come with it, or write your own.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { lines } from '../../kit/lines.js';
import { playSound } from '../../kit/audio.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const MODES = ['wyr', 'qotd'];
const s = useWidgetState(props, { mode: 'wyr', lists: { wyr: tl('widgets.wyr.wyrList'), qotd: tl('widgets.wyr.qotdList') }, pos: { wyr: 0, qotd: 0 }, votes: [0, 0] });
const list = computed(() => s.lists[s.mode] || []);
const index = computed(() => { const n = list.value.length; return n ? (((s.pos[s.mode] || 0) % n) + n) % n : 0; });
const text = computed(() => list.value[index.value] || '');
const tidy = (x) => { const v = x.trim().replace(/\?$/, '').trim(); return v.charAt(0).toUpperCase() + v.slice(1); };
const choices = computed(() => {
  const [a = '', b = ''] = text.value.split('|');
  // the question's own words ("Would you rather", "or") come off so the two choices stand alone
  const strip = (x, word) => { const w = t(word).toLowerCase(); return x.trim().toLowerCase().startsWith(w + ' ') ? x.trim().slice(w.length + 1) : x; };
  return [tidy(strip(a, 'widgets.wyr.askPrefix')), tidy(strip(b, 'widgets.wyr.or'))];
});
const totalVotes = computed(() => s.votes[0] + s.votes[1]);
const share = (k) => (totalVotes.value ? Math.round((s.votes[k] / totalVotes.value) * 100) : 0);

function go(d) { s.pos = { ...s.pos, [s.mode]: index.value + d }; s.votes = [0, 0]; }
function vote(k) { const v = s.votes.slice(); v[k] += 1; s.votes = v; playSound('pop', { volume: 0.4 }); }
function setMode(m) { s.mode = m; s.votes = [0, 0]; }

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = list.value.join('\n'); editing.value = true; }
function save() {
  const items = lines(draft.value, { max: 300 });
  if (items.length) Object.assign(s, { lists: { ...s.lists, [s.mode]: items }, pos: { ...s.pos, [s.mode]: 0 }, votes: [0, 0] });
  editing.value = false;
}
</script>

<template>
  <div class="wyr">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.wyr.listLabel')" :placeholder="t('widgets.wyr.listLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.wyr.saveList') }}</button></div>
    </template>
    <template v-else>
      <div class="bar">
        <button v-for="m in MODES" :key="m" class="w-btn opt" :class="{ on: s.mode === m }" :aria-pressed="s.mode === m" @click="setMode(m)">{{ t('widgets.wyr.modes.' + m) }}</button>
      </div>
      <template v-if="s.mode === 'wyr'">
        <div class="ask">{{ t('widgets.wyr.modes.wyr') }}…</div>
        <div class="choices">
          <button class="choice a" :aria-label="t('widgets.wyr.voteFor', { choice: choices[0] })" @click="vote(0)">
            <span class="c-text">{{ choices[0] }}</span>
            <span class="votes"><span class="v-label">{{ t('widgets.wyr.count', { n: s.votes[0] }) }}</span><span class="track"><span class="fill" :style="{ width: share(0) + '%' }"></span></span></span>
          </button>
          <span class="or" aria-hidden="true">{{ t('widgets.wyr.or') }}</span>
          <button class="choice b" :aria-label="t('widgets.wyr.voteFor', { choice: choices[1] })" @click="vote(1)">
            <span class="c-text">{{ choices[1] }}</span>
            <span class="votes"><span class="v-label">{{ t('widgets.wyr.count', { n: s.votes[1] }) }}</span><span class="track"><span class="fill" :style="{ width: share(1) + '%' }"></span></span></span>
          </button>
        </div>
      </template>
      <div v-else class="qotd">{{ text }}</div>
      <div class="w-row foot">
        <button class="w-btn round" :aria-label="t('widgets.wyr.previous')" @click="go(-1)">‹</button>
        <span class="w-muted">{{ t('widgets.wyr.position', { n: index + 1, total: list.length }) }}</span>
        <button class="w-btn round" :aria-label="t('widgets.wyr.next')" @click="go(1)">›</button>
        <button v-if="s.mode === 'wyr'" class="w-btn" :disabled="!totalVotes" @click="s.votes = [0, 0]">{{ t('widgets.wyr.reset') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.wyr.editList') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.wyr { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 1.6cqmin; padding: 2cqmin; }
.bar { display: flex; gap: 1cqmin; flex: none; }
.bar .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.ask { flex: none; font: 800 clamp(12px, 4.6cqmin, 30px)/1 var(--font-head); color: var(--muted); }
.choices { flex: 1; min-height: 0; width: 100%; display: flex; align-items: stretch; gap: 1.6cqmin; }
.choice { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 1.4cqmin; padding: 2.4cqmin; border-radius: 2cqmin; border: none; text-align: center; color: #fff; }
.choice.a { background: #2B5CE6; }
.choice.b { background: #C2410C; }
.c-text { flex: 1; display: grid; place-items: center; font: 800 clamp(13px, 5.6cqmin, 46px)/1.2 var(--font-head); overflow-wrap: anywhere; }
.votes { display: flex; flex-direction: column; gap: .5em; font: 700 clamp(10px, 3cqmin, 18px)/1 var(--font); }
.track { height: .7em; border-radius: 999px; background: rgba(0, 0, 0, .22); overflow: hidden; }
.fill { display: block; height: 100%; border-radius: inherit; background: #fff; transition: width .25s; }
.or { align-self: center; flex: none; display: grid; place-items: center; width: 2.6em; height: 2.6em; border-radius: 50%; background: var(--ink); color: #fff; font: 800 clamp(10px, 3.4cqmin, 20px)/1 var(--font-head); }
.qotd { flex: 1; min-height: 0; display: grid; place-items: center; text-align: center; max-width: 92%; font: 800 clamp(14px, 7cqmin, 60px)/1.25 var(--font-head); color: var(--ink); }
.foot { flex: none; }
.foot .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.edit { flex: 1; width: 100%; min-height: 0; resize: none; }
@media (prefers-reduced-motion: reduce) { .fill { transition: none; } }
</style>
