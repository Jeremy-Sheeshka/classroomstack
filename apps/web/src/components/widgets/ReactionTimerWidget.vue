<script setup>
// Reaction timer: a quick brain break. Press Start, wait for green (a moment nobody can guess), then tap
// the tool or press the space bar as fast as you can. Too early is too early. The fastest times stay
// on the board, with a name if you type one first.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { results: [] });
const state = ref('ready'); // ready | waiting | go | done | early
const ms = ref(0);
const who = ref('');
const root = ref(null);
let timer = null, greenAt = 0;
onUnmounted(() => clearTimeout(timer));

function start() {
  clearTimeout(timer);
  state.value = 'waiting';
  if (root.value) root.value.focus(); // so the space bar is the tap
  timer = setTimeout(() => { state.value = 'go'; greenAt = performance.now(); }, 1500 + Math.random() * 3500);
}
function hit() {
  if (state.value === 'waiting') { clearTimeout(timer); state.value = 'early'; return; }
  if (state.value !== 'go') return;
  ms.value = Math.round(performance.now() - greenAt);
  state.value = 'done';
  s.results = [...s.results, { name: who.value.trim().slice(0, 20), ms: ms.value }].sort((a, b) => a.ms - b.ms).slice(0, 8);
}
function onKey(e) {
  // keys typed in the name, or on a button, are theirs
  if (e.target !== e.currentTarget || (e.key !== ' ' && e.key !== 'Enter')) return;
  e.preventDefault();
  if (state.value === 'waiting' || state.value === 'go') hit(); else start();
}
const best = computed(() => (s.results.length ? s.results[0].ms : null));
</script>

<template>
  <div ref="root" class="rt" :class="state" tabindex="0" :aria-label="t('widgets.reactionTimer.keys')" @keydown="onKey" @pointerdown="state === 'waiting' || state === 'go' ? hit() : null">
    <div class="big" role="status">
      <template v-if="state === 'ready'">{{ t('widgets.reactionTimer.ready') }}</template>
      <template v-else-if="state === 'waiting'">{{ t('widgets.reactionTimer.wait') }}</template>
      <template v-else-if="state === 'go'">{{ t('widgets.reactionTimer.go') }}</template>
      <template v-else-if="state === 'early'">{{ t('widgets.reactionTimer.early') }}</template>
      <template v-else>{{ t('widgets.reactionTimer.time', { n: ms }) }}</template>
    </div>
    <div v-if="state !== 'waiting' && state !== 'go'" class="w-row" @pointerdown.stop>
      <input v-model="who" class="w-input name" maxlength="20" :placeholder="t('widgets.reactionTimer.who')" :aria-label="t('widgets.reactionTimer.who')" />
      <button class="w-btn primary" @click="start">{{ state === 'ready' ? t('widgets.reactionTimer.start') : t('widgets.reactionTimer.again') }}</button>
      <button class="w-btn" :disabled="!s.results.length" @click="s.results = []">{{ t('widgets.common.clear') }}</button>
    </div>
    <ol v-if="s.results.length && state !== 'waiting' && state !== 'go'" class="board" :aria-label="t('widgets.reactionTimer.fastest')">
      <li v-for="(r, i) in s.results" :key="i" :class="{ top: i === 0 }">{{ i + 1 }}. {{ r.name || t('widgets.reactionTimer.someone') }} <b>{{ t('widgets.reactionTimer.ms', { n: r.ms }) }}</b></li>
    </ol>
    <p v-if="best !== null && state === 'done' && ms === best" class="w-muted">🏆 {{ t('widgets.reactionTimer.record') }}</p>
  </div>
</template>

<style scoped>
.rt { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; padding: 3cqmin; text-align: center; outline: none; border-radius: inherit; user-select: none; touch-action: manipulation; }
.rt:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); }
.rt.waiting { background: #C62828; color: #fff; cursor: pointer; }
.rt.go { background: #0F7A43; color: #fff; cursor: pointer; }
.rt.early { background: #FDECC8; }
.big { font: 800 clamp(16px, 11cqmin, 90px)/1.1 var(--font-head); font-variant-numeric: tabular-nums; }
.rt li b { font-variant-numeric: tabular-nums; } /* the times line up */
.name { width: 10em; font-size: clamp(10px, 3.6cqmin, 20px); }
.w-row .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
.board { list-style: none; display: flex; flex-wrap: wrap; gap: .4em 1.4em; justify-content: center; font: 600 clamp(10px, 3.6cqmin, 22px) var(--font); }
.board .top { color: var(--signal-ink); }
</style>
