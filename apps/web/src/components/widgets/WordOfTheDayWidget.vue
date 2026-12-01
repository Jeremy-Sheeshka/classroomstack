<script setup>
// Word of the day: a new word each school day from the teacher's list (or the starter list), with its
// syllables, part of speech, meaning and an example. Hide the meaning to guess it first, and count how
// many times the class uses the word today.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { lines } from '../../kit/lines.js';
import { today } from '../../kit/day.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { list: t('widgets.wotd.sample'), offset: 0, uses: { day: '', n: 0 }, showMeaning: true });
const entries = computed(() => lines(s.list, { max: 400, length: 600 }).map((line) => {
  const [word = '', syllables = '', part = '', meaning = '', example = ''] = line.split('|').map((x) => x.trim());
  return { word, syllables: syllables || word, part, meaning, example };
}).filter((e) => e.word));
// One word per day, counted from a fixed date, so every screen with this widget agrees.
const dayNumber = computed(() => Math.floor(Date.parse(today() + 'T12:00:00Z') / 86400000));
const index = computed(() => { const n = entries.value.length; return n ? (((dayNumber.value + s.offset) % n) + n) % n : 0; });
const entry = computed(() => entries.value[index.value] || null);
const usedToday = computed(() => (s.uses.day === today() ? s.uses.n : 0));
function addUse() { s.uses = { day: today(), n: usedToday.value + 1 }; playSound('pop', { volume: 0.5 }); }

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.list; editing.value = true; }
function save() { Object.assign(s, { list: draft.value, offset: 0 }); editing.value = false; }
</script>

<template>
  <div class="wd">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.wotd.listLabel')" :placeholder="t('widgets.wotd.listLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.wotd.saveList') }}</button></div>
    </template>
    <template v-else-if="entry">
      <div class="label">{{ t('widgets.wotd.today') }}</div>
      <div class="word">{{ entry.word }}</div>
      <div class="sub"><span class="syll">{{ entry.syllables }}</span><span v-if="entry.part" class="part">{{ entry.part }}</span></div>
      <div v-if="s.showMeaning" class="meaning">{{ entry.meaning }}</div>
      <div v-if="s.showMeaning && entry.example" class="example">“{{ entry.example }}”</div>
      <div class="uses" aria-live="polite">{{ t('widgets.wotd.usedLabel', { n: usedToday }) }}</div>
      <div class="w-row">
        <button class="w-btn primary" @click="addUse">{{ t('widgets.wotd.addUse') }}</button>
        <button class="w-btn" @click="s.showMeaning = !s.showMeaning">{{ s.showMeaning ? t('widgets.wotd.hideMeaning') : t('widgets.wotd.showMeaning') }}</button>
        <button class="w-btn round" :aria-label="t('widgets.wotd.previous')" @click="s.offset -= 1">‹</button>
        <button class="w-btn round" :aria-label="t('widgets.wotd.next')" @click="s.offset += 1">›</button>
        <button class="w-btn" @click="edit">{{ t('widgets.wotd.editList') }}</button>
      </div>
    </template>
    <button v-else class="w-btn primary" @click="edit">{{ t('widgets.wotd.editList') }}</button>
  </div>
</template>

<style scoped>
.wd { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.2cqmin; padding: 2.4cqmin; text-align: center; }
.label { font: 800 clamp(9px, 3cqmin, 18px)/1 var(--font-head); text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
.word { font: 800 clamp(22px, 14cqmin, 120px)/1 var(--font-head); color: var(--signal-ink); overflow-wrap: anywhere; }
.sub { display: flex; gap: 1em; align-items: baseline; font: 600 clamp(11px, 4cqmin, 26px)/1.2 var(--font); color: var(--ink); }
.part { font-style: italic; color: var(--muted); }
.meaning { font: 700 clamp(12px, 4.6cqmin, 32px)/1.3 var(--font); color: var(--ink); max-width: 92%; }
.example { font: 500 clamp(11px, 3.8cqmin, 26px)/1.35 var(--font); color: var(--muted); max-width: 92%; font-style: italic; }
.uses { font: 700 clamp(10px, 3.2cqmin, 19px)/1 var(--font); color: var(--green-ink); }
.w-row .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.edit { flex: 1; width: 100%; min-height: 0; resize: none; font-size: 14px; }
</style>
