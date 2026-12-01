<script setup>
// Spelling scramble: this week's spelling words with the letters mixed up. Tap the letters into
// order, then Check. Hear the word read aloud (this computer's own voice), or show the first letter.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { parseNames } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { scramble } from '../../kit/data/scramble.js';
import { speak, canSpeak } from '../../kit/speech.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { words: t('widgets.scramble.sample'), pos: 0, bank: [], line: [], checked: null, solved: 0 });
const root = ref(null);
const words = computed(() => parseNames(s.words).map((w) => w.trim()).filter((w) => /^[\p{L}'’-]{2,24}$/u.test(w)));
const word = computed(() => (words.value.length ? words.value[((s.pos % words.value.length) + words.value.length) % words.value.length] : ''));
const letters = computed(() => [...word.value]);
function deal() { Object.assign(s, { bank: scramble(word.value), line: [], checked: null }); }
const fits = computed(() => s.bank.length + s.line.length === letters.value.length && [...s.bank, ...s.line].every((i) => i < letters.value.length));
if (word.value && !fits.value) deal();

function take(k) { s.line = [...s.line, s.bank[k]]; s.bank = s.bank.filter((_, j) => j !== k); s.checked = null; }
function giveBack(k) { s.bank = [...s.bank, s.line[k]]; s.line = s.line.filter((_, j) => j !== k); s.checked = null; }
function check() {
  const ok = !s.bank.length && s.line.map((i) => letters.value[i]).join('').toLowerCase() === word.value.toLowerCase();
  s.checked = ok;
  if (ok) { s.solved += 1; celebrate(root.value); playSound('chime', { volume: 0.5 }); }
}
function go(d) { s.pos = (s.pos + d + words.value.length) % Math.max(1, words.value.length); deal(); }
function firstLetter() { // a hint: the first letter goes in for them
  if (s.line.length) return;
  const k = s.bank.findIndex((i) => letters.value[i].toLowerCase() === letters.value[0].toLowerCase());
  if (k >= 0) take(k);
}
const voice = ref(false);
const onVoices = () => { voice.value = canSpeak(); };
onMounted(() => { voice.value = canSpeak(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener('voiceschanged', onVoices); });
onUnmounted(() => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.removeEventListener('voiceschanged', onVoices); });

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.words; editing.value = true; }
function save() { Object.assign(s, { words: draft.value, pos: 0 }); editing.value = false; deal(); }
</script>

<template>
  <div ref="root" class="ss w-fill">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.scramble.wordsLabel')" :placeholder="t('widgets.scramble.wordsLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.scramble.saveWords') }}</button></div>
    </template>
    <template v-else-if="!word">
      <p class="w-muted">{{ t('widgets.scramble.empty') }}</p>
      <button class="w-btn primary" @click="edit">{{ t('widgets.scramble.editWords') }}</button>
    </template>
    <template v-else>
      <div class="top w-muted">{{ t('widgets.scramble.position', { n: (s.pos % words.length) + 1, total: words.length }) }} · {{ t('widgets.scramble.solved', { n: s.solved }) }}</div>
      <div class="line" role="group" :aria-label="t('widgets.scramble.yourWord')" :class="{ right: s.checked === true }">
        <button v-for="(i, k) in s.line" :key="'l' + k" class="tile in" @click="giveBack(k)">{{ letters[i] }}</button>
        <span v-for="n in letters.length - s.line.length" :key="'g' + n" class="gap" aria-hidden="true"></span>
      </div>
      <div class="bank" role="group" :aria-label="t('widgets.scramble.letters')">
        <button v-for="(i, k) in s.bank" :key="'b' + k" class="tile" @click="take(k)">{{ letters[i] }}</button>
      </div>
      <div class="result" aria-live="polite">{{ s.checked === true ? t('widgets.scramble.right') : s.checked === false ? t('widgets.scramble.notYet') : '' }}</div>
      <div class="w-row">
        <button class="w-btn primary" :disabled="s.bank.length > 0 || s.checked === true" @click="check">{{ t('widgets.scramble.check') }}</button>
        <button v-if="voice" class="w-btn" @click="speak(word)">🔊 {{ t('widgets.scramble.hear') }}</button>
        <button class="w-btn" :disabled="s.line.length > 0" @click="firstLetter">{{ t('widgets.scramble.firstLetter') }}</button>
        <button class="w-btn" @click="deal">{{ t('widgets.scramble.again') }}</button>
        <button class="w-btn round" :aria-label="t('widgets.scramble.previous')" @click="go(-1)">‹</button>
        <button class="w-btn round" :aria-label="t('widgets.scramble.next')" @click="go(1)">›</button>
        <button class="w-btn" @click="edit">{{ t('widgets.scramble.editWords') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ss { gap: 1.6cqmin; }
.top { font-size: clamp(10px, 3cqmin, 17px); }
.line { display: flex; flex-wrap: wrap; justify-content: center; gap: 1cqmin; min-height: 14cqmin; align-items: center; padding: 1cqmin 2cqmin; border-radius: 1cqmin; }
.line.right { background: var(--green-soft); }
.bank { flex: 1; min-height: 0; display: flex; flex-wrap: wrap; justify-content: center; align-content: center; gap: 1.2cqmin; }
.tile { min-width: 1.4em; padding: .25em .3em; border-radius: .4em; border: 2px solid #E0A106; background: #FFF4D6; font: 800 clamp(16px, 8cqmin, 64px)/1 var(--font-head); color: #6B4E00; }
.tile.in { background: #fff; }
.gap { min-width: 1.4em; height: 1.5em; font-size: clamp(16px, 8cqmin, 64px); border: 2px dashed var(--line-strong); border-radius: .4em; }
.result { min-height: 1.3em; font: 800 clamp(12px, 4.6cqmin, 28px)/1.2 var(--font-head); color: var(--green-ink); }
.w-row .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.edit { flex: 1; width: 100%; min-height: 0; resize: none; }
</style>
