<script setup>
// Note-reading quiz: a note on the treble or bass staff; the class names it (letters or do re mi).
// On the staff only, or with ledger lines. A right answer moves on by itself; a wrong one shows the
// right name. The note can be played, and the score and streak are kept.
import { computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { noteAt, freqOf, ledgersFor, nextPosition, LETTERS } from '../../kit/data/notes.js';
import { tone, playSound } from '../../kit/audio.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
// do re mi … in the teacher's language (ré and si in French)
const SOLFEGE = Object.fromEntries(['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((l, i) => [l, tl('widgets.xylophone.solfege')[i]]));
const s = useWidgetState(props, { clef: 'treble', range: 'staff', names: currentLocale() === 'fr-CA' ? 'solfege' : 'letters', sound: true, pos: 4, cur: 'treble', answered: '', right: 0, tries: 0, streak: 0, best: 0 });
let timer = null;
onUnmounted(() => clearTimeout(timer));

const note = computed(() => noteAt(s.cur, s.pos));
const nameOf = (letter) => (s.names === 'solfege' ? SOLFEGE[letter] : letter);
const Y = (p) => 180 - p * 10;
const ledgers = computed(() => ledgersFor(s.pos));
const correct = computed(() => s.answered === note.value.letter);

function play() { tone(freqOf(note.value), { dur: 1.1, type: 'triangle', gain: 0.22 }); }
function next() {
  clearTimeout(timer);
  const cur = s.clef === 'both' ? (Math.random() < 0.5 ? 'treble' : 'bass') : s.clef;
  Object.assign(s, { cur, pos: nextPosition(s.range, cur === s.cur ? s.pos : null), answered: '' });
}
function answer(letter) {
  if (s.answered) return;
  const ok = letter === note.value.letter;
  const streak = ok ? s.streak + 1 : 0;
  Object.assign(s, { answered: letter, tries: s.tries + 1, right: s.right + (ok ? 1 : 0), streak, best: Math.max(s.best, streak) });
  if (s.sound) play(); else playSound(ok ? 'pop' : 'beep', { volume: ok ? 0.5 : 0.15 });
  if (ok) timer = setTimeout(next, 1100);
}
function setOption(key, v) { s[key] = v; next(); }
function resetScore() { Object.assign(s, { right: 0, tries: 0, streak: 0 }); }
if (s.clef !== 'both' && s.cur !== s.clef) s.cur = s.clef;
</script>

<template>
  <div class="nr">
    <div class="bar">
      <select :value="s.clef" class="w-input" :aria-label="t('widgets.notes.clef')" @change="setOption('clef', $event.target.value)"><option v-for="c in ['treble', 'bass', 'both']" :key="c" :value="c">{{ t('widgets.notes.clefs.' + c) }}</option></select>
      <select :value="s.range" class="w-input" :aria-label="t('widgets.notes.range')" @change="setOption('range', $event.target.value)"><option v-for="r in ['staff', 'ledger']" :key="r" :value="r">{{ t('widgets.notes.ranges.' + r) }}</option></select>
      <select v-model="s.names" class="w-input" :aria-label="t('widgets.notes.namesLabel')"><option value="letters">{{ t('widgets.notes.letters') }}</option><option value="solfege">{{ t('widgets.notes.solfege') }}</option></select>
      <label class="field"><input v-model="s.sound" type="checkbox" /> {{ t('widgets.notes.sound') }}</label>
    </div>
    <svg class="staff" viewBox="0 0 600 280" role="img" :aria-label="s.answered ? t('widgets.notes.noteIs', { name: nameOf(note.letter) }) : t('widgets.notes.whatNote', { clef: t('widgets.notes.staffs.' + s.cur) })">
      <g stroke="#131722" stroke-width="2.5"><line v-for="k in 5" :key="k" x1="10" x2="590" :y1="80 + k * 20" :y2="80 + k * 20" /></g>
      <g v-if="s.cur === 'treble'">
        <path fill="none" stroke="#131722" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M 50 164 C 44 164, 40 158, 44 152 C 49 145, 62 147, 64 157 C 66 170, 54 180, 42 178 C 26 175, 22 156, 32 142 C 42 128, 56 118, 62 102 C 68 86, 66 64, 58 60 C 50 56, 44 72, 46 92 L 54 206 C 55 218, 46 226, 36 220" />
        <circle cx="38" cy="214" r="7" fill="#131722" />
      </g>
      <g v-else>
        <circle cx="30" cy="120" r="8" fill="#131722" />
        <path fill="none" stroke="#131722" stroke-width="6" stroke-linecap="round" d="M 26 118 C 24 100, 44 94, 56 102 C 70 112, 66 138, 50 152 C 40 162, 28 168, 20 172" />
        <circle cx="76" cy="110" r="4.5" fill="#131722" /><circle cx="76" cy="130" r="4.5" fill="#131722" />
      </g>
      <line v-for="p in ledgers" :key="p" x1="268" x2="332" :y1="Y(p)" :y2="Y(p)" stroke="#131722" stroke-width="2.5" />
      <ellipse cx="300" :cy="Y(s.pos)" rx="16" ry="11" :transform="`rotate(-20 300 ${Y(s.pos)})`" fill="none" :stroke="s.answered ? (correct ? '#12A05A' : '#D7261B') : '#131722'" stroke-width="6" />
      <text v-if="s.answered" x="300" y="268" text-anchor="middle" class="name" :fill="correct ? '#0B6B3C' : '#B42318'">{{ nameOf(note.letter) }}</text>
    </svg>
    <div class="feedback" aria-live="polite">{{ !s.answered ? t('widgets.notes.ask') : correct ? t('widgets.notes.right', { name: nameOf(note.letter) }) : t('widgets.notes.wrong', { name: nameOf(note.letter) }) }}</div>
    <div class="answers" role="group" :aria-label="t('widgets.notes.answers')">
      <button v-for="l in LETTERS" :key="l" class="w-btn key" :class="{ ok: s.answered && l === note.letter, no: s.answered === l && l !== note.letter }" :disabled="!!s.answered" @click="answer(l)">{{ nameOf(l) }}</button>
    </div>
    <div class="w-row foot">
      <button v-if="s.answered && !correct" class="w-btn primary" @click="next">{{ t('widgets.notes.next') }}</button>
      <button class="w-btn" @click="play">🔊 {{ t('widgets.notes.hear') }}</button>
      <span class="w-muted">{{ t('widgets.notes.score', { right: s.right, tries: s.tries }) }} · {{ t('widgets.notes.streak', { n: s.streak, best: s.best }) }}</span>
      <button class="w-btn" :disabled="!s.tries" @click="resetScore">{{ t('widgets.notes.resetScore') }}</button>
    </div>
  </div>
</template>

<style scoped>
.nr { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 1.2cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1cqmin; flex: none; }
.bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.8cqmin, 16px)/1 var(--font); color: var(--muted); }
.staff { flex: 1 1 0; min-height: 0; width: 100%; }
.name { font: 800 30px var(--font-head); }
.feedback { flex: none; font: 800 clamp(12px, 4.4cqmin, 28px)/1.2 var(--font-head); color: var(--ink); }
.answers { flex: none; display: flex; gap: 1cqmin; }
.key { min-width: 2.4em; font: 800 clamp(12px, 4.4cqmin, 28px)/1 var(--font-head); padding: .4em .5em; }
.key.ok { background: var(--green-soft); border-color: var(--green); color: var(--green-ink); opacity: 1; }
.key.no { background: #FDECEA; border-color: #D7261B; color: #B42318; opacity: 1; }
.foot { flex: none; }
.foot .w-btn, .foot .w-muted { font-size: clamp(10px, 2.8cqmin, 16px); }
</style>
