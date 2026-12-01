<script setup>
// Read aloud: text read by this computer's own voice (never one that sends the words away; see
// kit/speech.js), each word lit up as it's read. Slower or faster; English or French; tap a word to
// start from there. Pause, go on, or stop.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { localVoice } from '../../kit/speech.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { text: t('widgets.readAloud.sample'), lang: 'auto', rate: 0.85 });

const lang = computed(() => (s.lang === 'auto' ? currentLocale() : s.lang));
// the text as words (with their places in it) and the spaces between
const parts = computed(() => {
  const out = [];
  const re = /\S+/g;
  let m, last = 0;
  while ((m = re.exec(s.text))) {
    if (m.index > last) out.push({ gap: s.text.slice(last, m.index) });
    out.push({ word: m[0], at: m.index, end: m.index + m[0].length });
    last = m.index + m[0].length;
  }
  if (last < s.text.length) out.push({ gap: s.text.slice(last) });
  return out;
});

const voice = ref(null);
const state = ref('idle'); // idle | speaking | paused
const at = ref(-1); // where the word being read starts in the text
const findVoice = () => { voice.value = localVoice(lang.value); };
onMounted(() => { findVoice(); if (typeof speechSynthesis !== 'undefined' && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', findVoice); });
onUnmounted(() => {
  if (typeof speechSynthesis === 'undefined') return;
  if (speechSynthesis.removeEventListener) speechSynthesis.removeEventListener('voiceschanged', findVoice);
  if (state.value !== 'idle') speechSynthesis.cancel();
});

function readFrom(start = 0) {
  findVoice();
  if (!voice.value || !s.text.trim()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(s.text.slice(start));
  u.voice = voice.value;
  u.lang = voice.value.lang;
  u.rate = s.rate;
  u.onboundary = (e) => { if (e.name === 'word' || e.name === undefined) at.value = start + e.charIndex; };
  u.onend = () => { if (state.value !== 'idle') { state.value = 'idle'; at.value = -1; } };
  u.onerror = u.onend;
  state.value = 'speaking';
  at.value = start;
  speechSynthesis.speak(u);
}
function pause() { speechSynthesis.pause(); state.value = 'paused'; }
function resume() { speechSynthesis.resume(); state.value = 'speaking'; }
function stop() { state.value = 'idle'; at.value = -1; speechSynthesis.cancel(); }
const lit = (p) => at.value >= p.at && at.value < p.end;

const editing = ref(false);
const draft = ref('');
function edit() { stop(); draft.value = s.text; editing.value = true; }
function save() { s.text = draft.value.slice(0, 4000); editing.value = false; }
</script>

<template>
  <div class="ra">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.readAloud.textLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="text" :lang="lang">
        <template v-for="(p, i) in parts" :key="i">
          <span v-if="p.gap" class="gap">{{ p.gap }}</span>
          <button v-else class="word" :class="{ lit: lit(p) }" :aria-current="lit(p) ? 'true' : undefined" :title="t('widgets.readAloud.fromHere')" @click="readFrom(p.at)">{{ p.word }}</button>
        </template>
      </div>
      <p v-if="!voice" class="w-muted" role="status">{{ t('widgets.readAloud.noVoice') }}</p>
      <div class="w-row bar">
        <button v-if="state === 'idle'" class="w-btn primary" :disabled="!voice" @click="readFrom(0)">🔊 {{ t('widgets.readAloud.read') }}</button>
        <button v-else-if="state === 'speaking'" class="w-btn primary" @click="pause">⏸ {{ t('widgets.readAloud.pause') }}</button>
        <button v-else class="w-btn primary" @click="resume">▶ {{ t('widgets.readAloud.resume') }}</button>
        <button class="w-btn" :disabled="state === 'idle'" @click="stop">⏹ {{ t('widgets.readAloud.stop') }}</button>
        <select v-model.number="s.rate" class="w-input" :aria-label="t('widgets.readAloud.speed')">
          <option :value="0.6">{{ t('widgets.readAloud.slow') }}</option>
          <option :value="0.85">{{ t('widgets.readAloud.normal') }}</option>
          <option :value="1.1">{{ t('widgets.readAloud.fast') }}</option>
        </select>
        <select v-model="s.lang" class="w-input" :aria-label="t('widgets.readAloud.language')" @change="findVoice">
          <option value="auto">{{ t('widgets.readAloud.auto') }}</option>
          <option value="en-CA">English</option>
          <option value="fr-CA">Français</option>
        </select>
        <button class="w-btn" @click="edit">{{ t('widgets.readAloud.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ra { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; }
.text { flex: 1; min-height: 0; overflow: auto; font: 600 clamp(14px, 6.4cqmin, 52px)/1.45 var(--font); color: var(--ink); white-space: pre-wrap; }
.word { font: inherit; color: inherit; background: none; border: none; padding: 0 .04em; border-radius: .2em; cursor: pointer; }
.word:hover { background: var(--cloud); }
.word.lit { background: #FFE58A; box-shadow: 0 0 0 .08em #FFE58A; }
.bar { flex: none; justify-content: flex-start; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.6cqmin, 20px); }
.edit { flex: 1; min-height: 0; resize: none; font-size: clamp(12px, 4.4cqmin, 24px); }
</style>
