<script setup>
// Four corners: a question with four answers, one for each corner of the room; "Move!" gives the class
// a countdown to go to their corner. Or the game: everyone picks a corner, and one is called at random.
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { playSound } from '../../kit/audio.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { mode: 'opinion', question: t('widgets.fourCorners.sampleQuestion'), answers: tl('widgets.fourCorners.sampleAnswers'), seconds: 20, endsAt: null, called: null, round: 0 });
const COLOURS = ['#E23B2E', '#2B5CE6', '#E0A106', '#12A05A'];
const LETTERS = ['A', 'B', 'C', 'D'];

const now = ref(Date.now());
const tick = setInterval(() => { now.value = Date.now(); }, 250);
onUnmounted(() => clearInterval(tick));
const left = computed(() => (s.endsAt ? Math.max(0, Math.ceil((s.endsAt - now.value) / 1000)) : null));
function move() { s.endsAt = Date.now() + s.seconds * 1000; }
const timeUp = computed(() => left.value === 0);
watch(timeUp, (up) => { if (up) playSound('chime', { volume: 0.6 }); }); // not on a reload of an old one

// the game: a corner flickers, then one is called
const flicker = ref(null);
let timer = null;
onUnmounted(() => clearInterval(timer));
function call() {
  clearInterval(timer);
  let k = 0;
  timer = setInterval(() => {
    flicker.value = Math.floor(Math.random() * 4);
    if (++k >= 10) {
      clearInterval(timer);
      flicker.value = null;
      s.called = Math.floor(Math.random() * 4);
      s.round += 1;
      playSound('pop', { volume: 0.6 });
    }
  }, 110);
}
const lit = (i) => (flicker.value !== null ? flicker.value === i : s.called === i);

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = [s.question, ...s.answers].join('\n'); editing.value = true; }
function save() {
  const lines = draft.value.split('\n').map((x) => x.trim()).filter(Boolean);
  const answers = [...lines.slice(1, 5)];
  while (answers.length < 4) answers.push(LETTERS[answers.length]);
  Object.assign(s, { question: (lines[0] || '').slice(0, 200), answers: answers.map((a) => a.slice(0, 80)), endsAt: null });
  editing.value = false;
}
</script>

<template>
  <div class="fc4">
    <template v-if="editing">
      <p class="w-muted">{{ t('widgets.fourCorners.help') }}</p>
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.fourCorners.editLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="room">
        <div v-for="(a, i) in s.answers" :key="i" class="corner" :class="['c' + i, { lit: s.mode === 'game' && lit(i), dim: s.mode === 'game' && s.called !== null && flicker === null && s.called !== i }]" :style="{ '--c': COLOURS[i] }">
          <span class="letter">{{ LETTERS[i] }}</span>
          <span v-if="s.mode === 'opinion'" class="answer">{{ a }}</span>
        </div>
        <div class="middle">
          <div v-if="s.mode === 'opinion'" class="q">{{ s.question }}</div>
          <div v-if="s.mode === 'opinion' && left !== null" class="count" role="timer" :class="{ up: timeUp }">{{ timeUp ? t('widgets.fourCorners.talk') : left }}</div>
          <div v-if="s.mode === 'game'" class="called" aria-live="polite">{{ s.called !== null && flicker === null ? t('widgets.fourCorners.called', { c: LETTERS[s.called] }) : t('widgets.fourCorners.pick') }}</div>
        </div>
      </div>
      <div class="w-row bar">
        <button class="w-btn" :class="{ primary: s.mode === 'opinion' }" :aria-pressed="s.mode === 'opinion'" @click="s.mode = 'opinion'">{{ t('widgets.fourCorners.opinion') }}</button>
        <button class="w-btn" :class="{ primary: s.mode === 'game' }" :aria-pressed="s.mode === 'game'" @click="s.mode = 'game'">{{ t('widgets.fourCorners.game') }}</button>
        <template v-if="s.mode === 'opinion'">
          <button class="w-btn primary" @click="move">{{ t('widgets.fourCorners.move') }}</button>
          <select v-model.number="s.seconds" class="w-input" :aria-label="t('widgets.fourCorners.seconds')">
            <option v-for="n in [10, 20, 30, 60]" :key="n" :value="n">{{ t('widgets.fourCorners.secondsN', { n }) }}</option>
          </select>
          <button class="w-btn" @click="edit">{{ t('widgets.fourCorners.edit') }}</button>
        </template>
        <template v-else>
          <button class="w-btn primary" :disabled="flicker !== null" @click="call">🎲 {{ t('widgets.fourCorners.call') }}</button>
          <span v-if="s.round" class="w-muted">{{ t('widgets.fourCorners.round', { n: s.round }) }}</span>
          <button class="w-btn" :disabled="!s.round" @click="s.called = null; s.round = 0">{{ t('widgets.fourCorners.newGame') }}</button>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
.fc4 { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.room { position: relative; flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 1.5cqmin; }
.corner { display: flex; flex-direction: column; gap: .5cqmin; padding: 2cqmin 2.5cqmin; border-radius: 2cqmin; background: color-mix(in srgb, var(--c) 14%, var(--surface)); border: .5cqmin solid var(--c); transition: transform .2s, opacity .2s; }
.c1, .c3 { align-items: flex-end; text-align: right; }
.c2, .c3 { justify-content: flex-end; }
.corner.lit { background: var(--c); color: #fff; transform: scale(1.02); }
.corner.dim { opacity: .35; }
.letter { font: 800 clamp(16px, 9cqmin, 72px)/1 var(--font-head); color: var(--c); }
.corner.lit .letter { color: #fff; }
.answer { font: 700 clamp(11px, 4.4cqmin, 32px)/1.15 var(--font-head); color: var(--ink); max-width: 75%; overflow-wrap: anywhere; }
.middle { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 46%; display: flex; flex-direction: column; align-items: center; gap: 1cqmin; padding: 2cqmin; border-radius: 2cqmin; background: var(--surface); box-shadow: var(--shadow-md); text-align: center; }
.q { font: 800 clamp(12px, 4.8cqmin, 36px)/1.15 var(--font-head); }
.count { font: 800 clamp(16px, 9cqmin, 72px)/1 var(--font-head); color: var(--signal-ink); font-variant-numeric: tabular-nums; }
.count.up { font-size: clamp(12px, 5cqmin, 36px); color: var(--green-ink, #0F6A3C); }
.called { font: 800 clamp(12px, 5cqmin, 40px)/1.15 var(--font-head); }
.bar { flex: none; justify-content: flex-start; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 18px); }
.edit { flex: 1; min-height: 0; resize: none; }
@media (prefers-reduced-motion: reduce) { .corner { transition: none; } }
</style>
