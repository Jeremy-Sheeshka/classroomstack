<script setup>
// Sentence builder: the words of a sentence, mixed up. Tap words to put them in order; tap a word in
// the sentence to send it back. "Check" says whether it matches.
import { ref, computed } from 'vue';
import { shuffle } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { celebrate } from '../../kit/celebrate.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { sentence: t('widgets.sentence.sample'), bank: [], line: [], checked: null });
const root = ref(null);
const words = computed(() => s.sentence.trim().split(/\s+/).filter(Boolean));
// a fresh sentence (or one changed in settings) starts mixed up
const bank = computed(() => {
  const all = words.value.map((_, i) => i);
  const valid = s.bank.length + s.line.length === all.length && [...s.bank, ...s.line].every((i) => i < all.length);
  return valid ? s.bank : null;
});
if (bank.value === null) Object.assign(s, { bank: shuffle(words.value.map((_, i) => i)), line: [], checked: null });
function take(pos) { const i = s.bank[pos]; s.bank = s.bank.filter((_, k) => k !== pos); s.line = [...s.line, i]; s.checked = null; }
function giveBack(pos) { const i = s.line[pos]; s.line = s.line.filter((_, k) => k !== pos); s.bank = [...s.bank, i]; s.checked = null; }
function check() {
  const built = s.line.map((i) => words.value[i]).join(' ');
  s.checked = built === words.value.join(' ') && !s.bank.length;
  if (s.checked) celebrate(root.value);
}
function restart() { Object.assign(s, { bank: shuffle(words.value.map((_, i) => i)), line: [], checked: null }); }
function newSentence() {
  const text = (window.prompt(t('widgets.sentence.prompt')) || '').trim().slice(0, 200);
  if (!text) return;
  const n = text.split(/\s+/).length;
  Object.assign(s, { sentence: text, bank: shuffle([...Array(n).keys()]), line: [], checked: null });
}
</script>

<template>
  <div ref="root" class="sb w-fill">
    <div class="line" role="group" :aria-label="t('widgets.sentence.line')">
      <button v-for="(i, pos) in s.line" :key="'l' + pos" class="tile in" @click="giveBack(pos)">{{ words[i] }}</button>
      <span v-if="!s.line.length" class="w-muted">{{ t('widgets.sentence.help') }}</span>
    </div>
    <div class="bank" role="group" :aria-label="t('widgets.sentence.bank')">
      <button v-for="(i, pos) in s.bank" :key="'b' + pos" class="tile" @click="take(pos)">{{ words[i] }}</button>
    </div>
    <div class="result" aria-live="polite" :class="{ right: s.checked === true, wrong: s.checked === false }">{{ s.checked === true ? t('widgets.sentence.right') : s.checked === false ? t('widgets.sentence.notYet') : '' }}</div>
    <div class="w-row">
      <button class="w-btn primary" :disabled="!s.line.length" @click="check">{{ t('widgets.sentence.check') }}</button>
      <button class="w-btn" @click="restart">{{ t('widgets.sentence.clear') }}</button>
      <button class="w-btn" @click="newSentence">{{ t('widgets.sentence.newSentence') }}</button>
    </div>
  </div>
</template>

<style scoped>
.line { width: 100%; min-height: 20cqmin; display: flex; flex-wrap: wrap; gap: 1.4cqmin; align-items: center; justify-content: center; padding: 2cqmin; border-bottom: .5cqmin solid var(--ink); }
.bank { width: 100%; flex: 1; min-height: 0; display: flex; flex-wrap: wrap; gap: 1.4cqmin; align-content: center; justify-content: center; }
.tile { padding: .4em .7em; border-radius: .5em; border: 2px solid #2B5CE6; background: #E8EEFD; font: 800 clamp(12px, 6cqmin, 44px)/1.1 var(--font-head); color: #1F45B4; }
.tile.in { background: #fff; }
.result { min-height: 1.3em; font: 800 clamp(11px, 5cqmin, 30px)/1.2 var(--font-head); }
.result.right { color: var(--green-ink); }
.result.wrong { color: var(--muted); }
</style>
