<script setup>
// Word guess: a secret word as blanks; the class guesses letters. Each wrong guess adds a piece to a
// snowman (seven pieces); fill in the word before the snowman is finished.
import { ref, computed } from 'vue';
import { parseNames } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const PIECES = 7;
const s = useWidgetState(props, { word: '', guessed: [], list: t('widgets.wordGuess.sample') });
const root = ref(null);
const W = computed(() => s.word.toUpperCase());
const letters = computed(() => [...W.value]);
// guesses match the letter without its accent: E finds É, È and Ê (French words work like any other)
const base = (ch) => ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const B = computed(() => letters.value.map(base).join(''));
const isLetter = (i) => /[A-Z]/.test(base(letters.value[i]));
const shown = (i) => !isLetter(i) || s.guessed.includes(base(letters.value[i])) || lost.value;
const wrong = computed(() => s.guessed.filter((g) => !B.value.includes(g)).length);
const won = computed(() => !!W.value && letters.value.every((_, i) => !isLetter(i) || s.guessed.includes(base(letters.value[i]))));
const lost = computed(() => wrong.value >= PIECES && !won.value);
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function guess(ch) {
  if (!W.value || won.value || lost.value || s.guessed.includes(ch)) return;
  s.guessed = [...s.guessed, ch];
  playSound(B.value.includes(ch) ? 'pop' : 'beep', { volume: 0.4 });
  if (won.value) celebrate(root.value);
}
function setWord(w) { const clean = (w || '').trim().slice(0, 24); if (clean) Object.assign(s, { word: clean, guessed: [] }); }
function ask() { setWord(window.prompt(t('widgets.wordGuess.secretPrompt'))); }
function fromList() { const words = parseNames(s.list).filter((w) => w.toUpperCase() !== W.value); if (words.length) setWord(words[Math.floor(Math.random() * words.length)]); }
const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.list; editing.value = true; }
function save() { s.list = draft.value; editing.value = false; }
</script>

<template>
  <div ref="root" class="wg">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.wordGuess.listLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.wordGuess.saveList') }}</button></div>
    </template>
    <template v-else>
      <div class="top">
        <svg class="snowman" viewBox="0 0 120 160" role="img" :aria-label="t('widgets.wordGuess.left', { n: Math.max(0, PIECES - wrong) })">
          <ellipse cx="60" cy="152" rx="52" ry="6" fill="#E3EAF3" />
          <circle v-if="wrong >= 1" cx="60" cy="122" r="30" fill="#fff" stroke="#9AA4B6" stroke-width="2" />
          <circle v-if="wrong >= 2" cx="60" cy="76" r="22" fill="#fff" stroke="#9AA4B6" stroke-width="2" />
          <circle v-if="wrong >= 3" cx="60" cy="40" r="16" fill="#fff" stroke="#9AA4B6" stroke-width="2" />
          <g v-if="wrong >= 4"><circle cx="54" cy="36" r="2.2" fill="#131722" /><circle cx="66" cy="36" r="2.2" fill="#131722" /></g>
          <polygon v-if="wrong >= 5" points="60,41 74,44 60,46" fill="#E8611B" />
          <g v-if="wrong >= 6" stroke="#7A4E2D" stroke-width="3" stroke-linecap="round"><line x1="40" y1="74" x2="18" y2="60" /><line x1="80" y1="74" x2="102" y2="60" /></g>
          <g v-if="wrong >= 7"><rect x="46" y="18" width="28" height="10" fill="#131722" /><rect x="40" y="27" width="40" height="4" fill="#131722" /></g>
        </svg>
        <div class="state">
          <div v-if="!W" class="w-muted">{{ t('widgets.wordGuess.empty') }}</div>
          <div v-else class="blanks" :aria-label="letters.map((ch, i) => (shown(i) ? ch : '_')).join(' ')">
            <span v-for="(ch, i) in letters" :key="i" class="slot" :class="{ shown: shown(i), missed: lost && isLetter(i) && !s.guessed.includes(base(ch)) }">{{ shown(i) ? ch : '' }}</span>
          </div>
          <div class="msg" aria-live="polite">{{ won ? t('widgets.wordGuess.won', { word: W }) : lost ? t('widgets.wordGuess.lost', { word: W }) : W ? t('widgets.wordGuess.left', { n: PIECES - wrong }) : '' }}</div>
        </div>
      </div>
      <div class="keys">
        <button v-for="ch in ABC" :key="ch" class="key" :class="{ hit: s.guessed.includes(ch) && B.includes(ch), miss: s.guessed.includes(ch) && !B.includes(ch) }"
          :disabled="!W || won || lost || s.guessed.includes(ch)" :aria-label="t('widgets.wordGuess.letter', { letter: ch })" @click="guess(ch)">{{ ch }}</button>
      </div>
      <div class="w-row">
        <button class="w-btn primary" @click="ask">{{ t('widgets.wordGuess.newWord') }}</button>
        <button class="w-btn" @click="fromList">{{ t('widgets.wordGuess.fromList') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.wordGuess.editList') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.wg { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 2cqmin; }
.top { flex: 1; min-height: 0; display: flex; align-items: center; gap: 3cqmin; }
.snowman { height: 100%; max-width: 32%; flex: none; }
.state { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2cqmin; }
.blanks { display: flex; flex-wrap: wrap; gap: 1.2cqmin; }
.slot { min-width: 1.1em; padding-bottom: .1em; border-bottom: .5cqmin solid #131722; text-align: center; font: 800 clamp(16px, 9cqmin, 80px)/1.1 var(--font-head); color: var(--ink); }
.slot.missed { color: var(--red-ink, #B42318); }
.msg { font: 700 clamp(11px, 4.4cqmin, 26px)/1.25 var(--font); color: var(--muted); }
.keys { display: grid; grid-template-columns: repeat(13, 1fr); gap: .8cqmin; flex: none; }
.key { padding: .45em 0; border-radius: .5em; border: 1px solid var(--line-strong); background: var(--surface); font: 800 clamp(10px, 3.6cqmin, 22px)/1 var(--font-head); color: var(--ink); }
.key.hit { background: var(--green-soft); border-color: var(--green); color: var(--green-ink); }
.key.miss { background: var(--cloud); color: var(--muted); text-decoration: line-through; }
.key:disabled { cursor: default; }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
