<script setup>
// Word guess: a secret word as blanks; the class guesses letters. Each wrong guess adds a piece to a
// snowman (seven pieces); fill in the word before the snowman is finished. It opens ready to play, with
// a word from one of its themes and that theme as the clue; the teacher can type their own secret word
// (it's hidden as they type) or keep a list of their own.
import { ref, computed, inject, onMounted } from 'vue';
import { parseNames } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const classFacing = inject('classFacing', false);
const PIECES = 7;
const THEMES = ['animals', 'science', 'weather', 'canada', 'school', 'own'];
// clue: the theme the word came from ('' for the teacher's own word), shown in the current language
const s = useWidgetState(props, { word: '', guessed: [], list: t('widgets.wordGuess.sample'), theme: 'animals', clue: '' });
const clueText = computed(() => (THEMES.includes(s.clue) && s.clue !== 'own' ? t('widgets.wordGuess.themes.' + s.clue + '.clue') : ''));
const root = ref(null);
const W = computed(() => s.word.toUpperCase());
const letters = computed(() => [...W.value]);
// guesses match the letter without its accent: E finds É, È and Ê (French words work like any other)
const base = (ch) => ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
const B = computed(() => letters.value.map(base).join(''));
const isLetter = (i) => /[A-Z]/.test(base(letters.value[i]));
const shown = (i) => !isLetter(i) || s.guessed.includes(base(letters.value[i])) || lost.value;
const wrong = computed(() => s.guessed.filter((g) => !B.value.includes(g)).length);
const won = computed(() => !!W.value && letters.value.every((_, i) => !isLetter(i) || s.guessed.includes(base(letters.value[i]))));
const lost = computed(() => wrong.value >= PIECES && !won.value);
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
// what a screen reader hears for the blanks: "7 letters: blank, A, blank, …"
const spoken = computed(() => t('widgets.wordGuess.spoken', { n: letters.value.filter((_, i) => isLetter(i)).length, letters: letters.value.map((ch, i) => (!isLetter(i) ? (ch === ' ' ? t('widgets.wordGuess.space') : ch) : shown(i) ? ch : t('widgets.wordGuess.blank'))).join(', ') }));
const uid = 'wg-' + (props.widget?.id || 'solo');

function guess(ch) {
  if (!W.value || won.value || lost.value || s.guessed.includes(ch)) return;
  s.guessed = [...s.guessed, ch];
  playSound(B.value.includes(ch) ? 'pop' : 'beep', { volume: 0.4 });
  if (won.value) celebrate(root.value);
}
function setWord(w, clue = '') {
  const clean = (w || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  if (clean) Object.assign(s, { word: clean, guessed: [], clue });
}
const themeWords = (theme) => (theme === 'own' ? parseNames(s.list) : tl('widgets.wordGuess.themes.' + theme + '.words'));
function newWord() {
  const theme = THEMES.includes(s.theme) ? s.theme : 'animals';
  const all = themeWords(theme);
  const words = all.filter((w) => w.toUpperCase() !== W.value);
  const pool = words.length ? words : all;
  if (!pool.length) { editing.value = theme === 'own'; return; }
  setWord(pool[Math.floor(Math.random() * pool.length)], theme === 'own' ? '' : theme);
}
function chooseTheme(theme) { s.theme = theme; newWord(); }
// ready to play the moment it opens (the projector window only shows what the teacher's window chose)
onMounted(() => { if (!s.word && !classFacing.value) newWord(); });

// the teacher's own secret word, typed where the class can't read it
const typing = ref(false);
const secret = ref('');
const secretEl = ref(null);
function startTyping() { secret.value = ''; typing.value = true; requestAnimationFrame(() => secretEl.value?.focus()); }
function useSecret() { if (secret.value.trim()) { setWord(secret.value); typing.value = false; secret.value = ''; } }

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.list; editing.value = true; }
function save() { s.list = draft.value; editing.value = false; if (s.theme === 'own') newWord(); }
</script>

<template>
  <div ref="root" class="wg">
    <template v-if="editing">
      <label class="w-muted edit-label" :for="uid + '-list'">{{ t('widgets.wordGuess.listLabel') }}</label>
      <textarea :id="uid + '-list'" v-model="draft" class="w-input edit"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.wordGuess.saveList') }}</button></div>
    </template>
    <template v-else>
      <div class="top">
        <svg class="snowman" viewBox="0 0 140 180" role="img" :aria-label="t('widgets.wordGuess.left', { n: Math.max(0, PIECES - wrong) })">
          <defs>
            <radialGradient :id="uid + '-snow'" cx="38%" cy="32%" r="75%">
              <stop offset="0" stop-color="#FFFFFF" />
              <stop offset=".62" stop-color="#F4F8FC" />
              <stop offset="1" stop-color="#CBD9EA" />
            </radialGradient>
            <linearGradient :id="uid + '-sky'" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#DCEAF8" /><stop offset="1" stop-color="#F3F8FD" />
            </linearGradient>
            <linearGradient :id="uid + '-carrot'" x1="0" x2="1">
              <stop offset="0" stop-color="#F28A2E" /><stop offset="1" stop-color="#D9561A" />
            </linearGradient>
          </defs>
          <!-- a winter sky, the snowy ground, and a few flakes falling -->
          <rect x="0" y="0" width="140" height="180" rx="12" :fill="'url(#' + uid + '-sky)'" />
          <g class="flakes" fill="#FFFFFF" stroke="#C3D4E8" stroke-width=".6">
            <circle cx="16" cy="22" r="2" /><circle cx="122" cy="14" r="2.4" /><circle cx="108" cy="58" r="1.6" />
            <circle cx="24" cy="78" r="1.8" /><circle cx="128" cy="102" r="1.6" /><circle cx="10" cy="128" r="2" />
          </g>
          <path d="M0 166 C 34 150, 106 150, 140 166 L140 168 Q140 180 128 180 L12 180 Q0 180 0 168 Z" fill="#FFFFFF" />
          <path d="M0 166 C 34 154, 106 154, 140 166" fill="none" stroke="#D3DFEC" stroke-width="1.5" />
          <g class="piece" v-if="wrong >= 1"><circle cx="70" cy="136" r="33" :fill="'url(#' + uid + '-snow)'" /></g>
          <g class="piece" v-if="wrong >= 2">
            <circle cx="70" cy="87" r="24" :fill="'url(#' + uid + '-snow)'" />
            <circle cx="70" cy="80" r="2.6" fill="#2A2E37" /><circle cx="70" cy="91" r="2.6" fill="#2A2E37" /><circle cx="70" cy="102" r="2.4" fill="#2A2E37" />
          </g>
          <g class="piece" v-if="wrong >= 3"><circle cx="70" cy="49" r="18" :fill="'url(#' + uid + '-snow)'" /></g>
          <g class="piece" v-if="wrong >= 4" fill="#2A2E37">
            <circle cx="63.5" cy="44" r="2.3" /><circle cx="76.5" cy="44" r="2.3" />
            <circle cx="62" cy="55" r="1.3" /><circle cx="66" cy="57.6" r="1.3" /><circle cx="70" cy="58.4" r="1.3" /><circle cx="74" cy="57.6" r="1.3" /><circle cx="78" cy="55" r="1.3" />
          </g>
          <g class="piece" v-if="wrong >= 5"><path d="M70 48.5 L88 51.5 L70 53.5 Z" :fill="'url(#' + uid + '-carrot)'" /></g>
          <g class="piece" v-if="wrong >= 6" stroke="#7A4E2D" stroke-width="2.6" stroke-linecap="round" fill="none">
            <path d="M48 84 L22 68 M30 73 L24 62 M30 73 L19 74" />
            <path d="M92 84 L118 68 M110 73 L116 62 M110 73 L121 74" />
            <path d="M52 66 Q70 74 88 66" stroke="#D93A3A" stroke-width="5.5" />
            <path d="M82 68 L86 82" stroke="#D93A3A" stroke-width="5" />
          </g>
          <g class="piece" v-if="wrong >= 7">
            <rect x="57" y="14" width="26" height="20" rx="2" fill="#23272F" />
            <rect x="57" y="28" width="26" height="4.5" fill="#D93A3A" />
            <rect x="50" y="32" width="40" height="4.5" rx="2" fill="#23272F" />
          </g>
        </svg>
        <div class="state">
          <div v-if="W && clueText" class="clue">{{ t('widgets.wordGuess.clue', { clue: clueText }) }}</div>
          <div v-if="!W" class="w-muted">{{ t('widgets.wordGuess.empty') }}</div>
          <div v-else class="blanks" role="img" :aria-label="spoken">
            <span v-for="(ch, i) in letters" :key="i" class="slot" :class="{ shown: shown(i), sep: !isLetter(i), missed: lost && isLetter(i) && !s.guessed.includes(base(ch)) }">{{ shown(i) ? ch : '' }}</span>
          </div>
          <div class="msg" :class="{ won, lost }" aria-live="polite">{{ won ? t('widgets.wordGuess.won', { word: W }) : lost ? t('widgets.wordGuess.lost', { word: W }) : W ? t('widgets.wordGuess.left', { n: PIECES - wrong }) : '' }}</div>
        </div>
      </div>
      <div class="keys">
        <button v-for="ch in ABC" :key="ch" class="key" :class="{ hit: s.guessed.includes(ch) && B.includes(ch), miss: s.guessed.includes(ch) && !B.includes(ch) }"
          :disabled="!W || won || lost || s.guessed.includes(ch)" :aria-label="t('widgets.wordGuess.letter', { letter: ch })" @click="guess(ch)">{{ ch }}</button>
      </div>
      <form v-if="typing && !classFacing" class="w-row controls" @submit.prevent="useSecret">
        <input ref="secretEl" v-model="secret" class="w-input secret" type="password" autocomplete="off" maxlength="24" :aria-label="t('widgets.wordGuess.secretLabel')" :placeholder="t('widgets.wordGuess.secretShort')" />
        <button class="w-btn primary" type="submit" :disabled="!secret.trim()">{{ t('widgets.wordGuess.start') }}</button>
        <button class="w-btn" type="button" @click="typing = false">{{ t('widgets.common.cancel') }}</button>
      </form>
      <div v-else-if="!classFacing" class="w-row controls">
        <select class="w-input theme" :value="s.theme" :aria-label="t('widgets.wordGuess.theme')" @change="chooseTheme($event.target.value)">
          <option v-for="th in THEMES" :key="th" :value="th">{{ t('widgets.wordGuess.themes.' + th + '.name') }}</option>
        </select>
        <button class="w-btn primary" @click="newWord">{{ t('widgets.wordGuess.newWord') }}</button>
        <button class="w-btn" @click="startTyping">{{ t('widgets.wordGuess.typeWord') }}</button>
        <button v-if="s.theme === 'own'" class="w-btn" @click="edit">{{ t('widgets.wordGuess.editList') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.wg { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 2cqmin 2.4cqmin; }
.top { flex: 1; min-height: 0; display: flex; align-items: center; gap: 3cqmin; }
.snowman { height: 100%; max-width: 30%; flex: none; }
.piece { animation: wg-drop .45s cubic-bezier(.3, 1.4, .5, 1) both; transform-box: fill-box; transform-origin: center bottom; }
@keyframes wg-drop { from { opacity: 0; transform: translateY(-18%) scale(.9); } }
.state { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2cqmin; }
.clue { align-self: flex-start; padding: .3em .8em; border-radius: 999px; background: var(--cloud); color: var(--muted); font: 700 clamp(10px, 3.6cqmin, 22px)/1.2 var(--font); }
.blanks { display: flex; flex-wrap: wrap; gap: 1.2cqmin; }
.slot { min-width: 1.05em; padding-bottom: .08em; border-bottom: .55cqmin solid #131722; text-align: center; font: 800 clamp(16px, 8.6cqmin, 80px)/1.1 var(--font-head); color: var(--ink); }
.slot.sep { min-width: .45em; border-bottom-color: transparent; }
.slot.missed { color: var(--red-ink, #B42318); }
.msg { font: 700 clamp(11px, 4.2cqmin, 26px)/1.25 var(--font); color: var(--muted); }
.msg.won { color: var(--green-ink); }
.keys { display: grid; grid-template-columns: repeat(13, 1fr); gap: .8cqmin; flex: none; }
.key { padding: .5em 0; border-radius: .5em; border: 1px solid var(--line-strong); background: var(--surface); font: 800 clamp(10px, 3.6cqmin, 22px)/1 var(--font-head); color: var(--ink); }
.key:hover:not(:disabled) { background: var(--cloud); }
.key.hit { background: var(--green-soft); border-color: var(--green); color: var(--green-ink); }
.key.miss { background: var(--cloud); color: var(--muted); text-decoration: line-through; }
.key:disabled { cursor: default; }
.controls { flex-wrap: wrap; justify-content: center; }
.controls .w-btn, .controls .w-input { font-size: clamp(10px, 3.2cqmin, 17px); }
.theme { width: auto; max-width: 34%; }
.secret { width: auto; flex: 0 1 16em; min-width: 8em; }
.edit-label { font-size: clamp(10px, 3cqmin, 16px); }
.edit { flex: 1; min-height: 0; resize: none; }
@media (prefers-reduced-motion: reduce) { .piece { animation: none; } }
</style>
