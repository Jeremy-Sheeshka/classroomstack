<script setup>
// French words: themed word cards (colours, numbers, days, months, animals, weather, greetings, the
// classroom, family, clothes) in the French used in Canada, or the teacher's own list. Cards show the
// picture, the French and (if wanted) the English; the quiz asks which French word goes with the
// picture. Words are read aloud with a French voice on this computer when it has one.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { SETS, SET_IDS, isColour, parseWords, choicesFor } from '../../kit/data/french.js';
import { speak, canSpeak } from '../../kit/speech.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { set: 'couleurs', own: 'le chat | the cat | 🐱\nla pomme | the apple | 🍎\nle soleil | the sun | ☀️\nla neige | the snow | ❄️', mode: 'cards', pos: 0, english: true, quiz: { answer: '', choices: [], picked: '' }, right: 0, tries: 0 });
const words = computed(() => (s.set === 'own' ? parseWords(s.own) : SETS[s.set] || SETS.couleurs));
const index = computed(() => (words.value.length ? ((s.pos % words.value.length) + words.value.length) % words.value.length : 0));
const word = computed(() => words.value[index.value] || null);
const go = (d) => { s.pos = index.value + d; };

const voice = ref(false);
const onVoices = () => { voice.value = canSpeak('fr-CA'); };
onMounted(() => { onVoices(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener('voiceschanged', onVoices); });
onUnmounted(() => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.removeEventListener('voiceschanged', onVoices); });
const say = (text) => speak(text, { lang: 'fr-CA', rate: 0.8 });

// Quiz
const answer = computed(() => words.value.find((x) => x.fr === s.quiz.answer) || null);
const choices = computed(() => s.quiz.choices.map((fr) => words.value.find((x) => x.fr === fr)).filter(Boolean));
function nextQuestion() {
  const pool = words.value.filter((x) => x.fr !== s.quiz.answer);
  if (words.value.length < 2) return;
  const a = pool[Math.floor(Math.random() * pool.length)];
  s.quiz = { answer: a.fr, choices: choicesFor(words.value, a).map((x) => x.fr), picked: '' };
}
function pick(fr) {
  if (s.quiz.picked) return;
  const ok = fr === s.quiz.answer;
  s.quiz = { ...s.quiz, picked: fr };
  Object.assign(s, { tries: s.tries + 1, right: s.right + (ok ? 1 : 0) });
  playSound(ok ? 'pop' : 'beep', { volume: ok ? 0.5 : 0.15 });
  if (voice.value) say(s.quiz.answer);
}
function setMode(m) { s.mode = m; if (m === 'quiz' && !answer.value) nextQuestion(); }
function setSet(v) { Object.assign(s, { set: v, pos: 0, quiz: { answer: '', choices: [], picked: '' } }); if (s.mode === 'quiz') nextQuestion(); }

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.own; editing.value = true; }
function save() { s.own = draft.value; editing.value = false; setSet('own'); }
</script>

<template>
  <div class="fw">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.french.ownLabel')" :placeholder="t('widgets.french.ownLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.french.saveOwn') }}</button></div>
    </template>
    <template v-else>
      <div class="bar">
        <select :value="s.set" class="w-input" :aria-label="t('widgets.french.set')" @change="setSet($event.target.value)">
          <option v-for="id in SET_IDS" :key="id" :value="id">{{ t('widgets.french.sets.' + id) }}</option>
          <option value="own">{{ t('widgets.french.sets.own') }}</option>
        </select>
        <button v-for="m in ['cards', 'quiz']" :key="m" class="w-btn opt" :class="{ on: s.mode === m }" :aria-pressed="s.mode === m" @click="setMode(m)">{{ t('widgets.french.modes.' + m) }}</button>
        <label v-if="s.mode === 'cards'" class="field"><input v-model="s.english" type="checkbox" /> {{ t('widgets.french.english') }}</label>
        <button v-if="s.set === 'own'" class="w-btn" @click="edit">{{ t('widgets.french.editOwn') }}</button>
      </div>
      <template v-if="s.mode === 'cards' && word">
        <div class="card" lang="fr-CA">
          <span v-if="isColour(word.pic)" class="swatch" :style="{ background: word.pic }" aria-hidden="true"></span>
          <span v-else-if="word.pic" class="pic" aria-hidden="true">{{ word.pic }}</span>
          <span class="fr">{{ word.fr }}</span>
          <span v-if="s.english" class="en" lang="en-CA">{{ word.en }}</span>
        </div>
        <div class="w-row">
          <button class="w-btn round" :aria-label="t('widgets.french.previous')" @click="go(-1)">‹</button>
          <span class="w-muted">{{ index + 1 }} / {{ words.length }}</span>
          <button class="w-btn round" :aria-label="t('widgets.french.next')" @click="go(1)">›</button>
          <button v-if="voice" class="w-btn" @click="say(word.fr)">🔊 {{ t('widgets.french.hear') }}</button>
        </div>
      </template>
      <template v-else-if="s.mode === 'quiz' && answer">
        <div class="prompt">
          <span v-if="isColour(answer.pic)" class="swatch sm" :style="{ background: answer.pic }" aria-hidden="true"></span>
          <span v-else class="pic" aria-hidden="true">{{ answer.pic }}</span>
          <span class="en" lang="en-CA">{{ answer.en }}</span>
        </div>
        <div class="choices" role="group" :aria-label="t('widgets.french.which')" lang="fr-CA">
          <button v-for="c in choices" :key="c.fr" class="choice" :class="{ ok: s.quiz.picked && c.fr === s.quiz.answer, no: s.quiz.picked === c.fr && c.fr !== s.quiz.answer }" :disabled="!!s.quiz.picked" @click="pick(c.fr)">{{ c.fr }}</button>
        </div>
        <div class="w-row">
          <span class="feedback" aria-live="polite">{{ !s.quiz.picked ? t('widgets.french.which') : s.quiz.picked === s.quiz.answer ? t('widgets.french.right') : t('widgets.french.wrong', { word: s.quiz.answer }) }}</span>
          <button class="w-btn primary" :disabled="!s.quiz.picked" @click="nextQuestion">{{ t('widgets.french.nextQuestion') }}</button>
          <span class="w-muted">{{ t('widgets.french.score', { right: s.right, tries: s.tries }) }}</span>
        </div>
      </template>
      <p v-else class="w-muted">{{ t('widgets.french.empty') }}</p>
    </template>
  </div>
</template>

<style scoped>
.fw { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 1.4cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.9cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.9cqmin, 17px)/1 var(--font); color: var(--muted); }
.card, .prompt { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.2cqmin; text-align: center; }
.pic { font-size: clamp(28px, 22cqmin, 180px); line-height: 1; }
.swatch { width: clamp(40px, 26cqmin, 220px); aspect-ratio: 1; border-radius: 2cqmin; border: 2px solid var(--line-strong); }
.swatch.sm { width: clamp(30px, 18cqmin, 150px); }
.fr { font: 800 clamp(18px, 11cqmin, 96px)/1.1 var(--font-head); color: var(--signal-ink); }
.en { font: 600 clamp(12px, 5cqmin, 40px)/1.2 var(--font); color: var(--muted); }
.choices { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.2cqmin; width: 100%; flex: none; }
.choice { padding: .5em .6em; border-radius: 1.2cqmin; border: 2px solid var(--line-strong); background: var(--surface); font: 800 clamp(12px, 5cqmin, 36px)/1.1 var(--font-head); color: var(--ink); }
.choice.ok { background: var(--green-soft); border-color: var(--green); color: var(--green-ink); opacity: 1; }
.choice.no { background: #FDECEA; border-color: #D7261B; color: #B42318; opacity: 1; }
.feedback { font: 700 clamp(11px, 3.6cqmin, 22px)/1.2 var(--font); color: var(--ink); }
.w-row .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.edit { flex: 1; width: 100%; min-height: 0; resize: none; }
</style>
