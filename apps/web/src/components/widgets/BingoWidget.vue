<script setup>
// Bingo caller: numbers 1–75, your own words, or pictures. Call at random, read it aloud with this
// computer's own voice, see everything called so far, and print a set of cards for the class.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { parseNames } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { LETTERS, NUMBERS, numberLabel, nextCall, numberCard, wordCard } from '../../kit/data/bingo.js';
import { speak, canSpeak } from '../../kit/speech.js';
import { playSound } from '../../kit/audio.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { mode: 'numbers', words: t('widgets.bingo.wordsSample'), called: [], cards: 30, autoSay: false });
const words = computed(() => parseNames(s.words).slice(0, 200));
// pictures: "🍎 apple" (an emoji, then its name, for reading aloud and the cards)
const PICTURES = tl('widgets.bingo.pictures').map((line) => { const at = line.indexOf(' '); return { emoji: line.slice(0, at), name: line.slice(at + 1) }; });
const nameOf = new Map(PICTURES.map((p) => [p.emoji, p.name]));
const pool = computed(() => (s.mode === 'numbers' ? NUMBERS : s.mode === 'pictures' ? PICTURES.map((p) => p.emoji) : words.value));
const called = computed(() => { const inPool = new Set(pool.value); return s.called.filter((x) => inPool.has(x)); });
const calledSet = computed(() => new Set(called.value));
const last = computed(() => (called.value.length ? called.value[called.value.length - 1] : null));
const label = (x) => (typeof x === 'number' ? numberLabel(x) : nameOf.get(x) || x);
const finished = computed(() => called.value.length >= pool.value.length);

const voice = ref(false);
const onVoices = () => { voice.value = canSpeak(); };
onMounted(() => { voice.value = canSpeak(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener('voiceschanged', onVoices); });
onUnmounted(() => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.removeEventListener('voiceschanged', onVoices); });

function call() {
  const next = nextCall(pool.value, called.value);
  if (next === null) return;
  s.called = [...called.value, next];
  playSound('pop', { volume: 0.5 });
  if (s.autoSay && voice.value) speak(label(next));
}
function newGame() {
  if (called.value.length && !window.confirm(t('widgets.bingo.confirmNew'))) return;
  s.called = [];
}
function setMode(mode) { if (mode !== s.mode) Object.assign(s, { mode, called: [] }); }

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.words; editing.value = true; }
function save() { Object.assign(s, { words: draft.value, called: [] }); editing.value = false; }

const canPrint = computed(() => s.mode !== 'words' || words.value.length >= 24);
function printCards() {
  const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const cards = Array.from({ length: s.cards }, () => (s.mode === 'numbers' ? numberCard() : wordCard(pool.value)));
  const cell = (x) => (s.mode === 'pictures' ? `<td class="pic">${esc(x)}<small>${esc(nameOf.get(x) || '')}</small></td>` : `<td>${esc(x)}</td>`);
  const body = cards.map((card) => `<section class="card"><table><tr>${[...LETTERS].map((l) => `<th>${l}</th>`).join('')}</tr>${card.map((row) => `<tr>${row.map((x) => (x === null ? `<td class="free">${esc(t('widgets.bingo.free'))}</td>` : cell(x))).join('')}</tr>`).join('')}</table></section>`).join('');
  const win = window.open('', '_blank');
  if (!win) return;
  const small = s.mode === 'words' ? 'td{font-size:15px;font-weight:700}' : s.mode === 'pictures' ? 'td.pic{font-size:44px;line-height:1}td.pic small{display:block;font-size:12px;font-weight:600}' : '';
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(t('widgets.bingo.title'))}</title><style>@page{size:letter;margin:12mm}body{font-family:sans-serif;margin:0}.card{break-inside:avoid;height:122mm;box-sizing:border-box;padding:4mm 0}.card:nth-child(2n){break-after:page}table{border-collapse:collapse;width:100%;table-layout:fixed;height:100%}th{font-size:30px;padding:2mm 0;background:#131722;color:#fff}td{border:2px solid #131722;text-align:center;vertical-align:middle;font-size:28px;font-weight:800;padding:1mm;overflow-wrap:anywhere}td.free{font-size:14px;background:#eee}${small}</style>${body}`);
  win.document.close();
  win.print();
}
</script>

<template>
  <div class="bg">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.bingo.wordsLabel')" :placeholder="t('widgets.bingo.wordsLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.bingo.saveWords') }}</button></div>
    </template>
    <template v-else>
      <div class="bar">
        <select :value="s.mode" class="w-input" :aria-label="t('widgets.bingo.title')" @change="setMode($event.target.value)"><option v-for="m in ['numbers', 'words', 'pictures']" :key="m" :value="m">{{ t('widgets.bingo.modes.' + m) }}</option></select>
        <button v-if="s.mode === 'words'" class="w-btn" @click="edit">{{ t('widgets.bingo.editWords') }}</button>
        <label class="field">{{ t('widgets.bingo.cards') }}
          <select v-model.number="s.cards" class="w-input" :aria-label="t('widgets.bingo.cards')"><option v-for="n in [10, 20, 30, 40]" :key="n" :value="n">{{ n }}</option></select>
        </label>
        <button class="w-btn" :disabled="!canPrint" :title="canPrint ? '' : t('widgets.bingo.notEnough')" @click="printCards">{{ t('widgets.bingo.print') }}</button>
        <label v-if="voice" class="field check"><input v-model="s.autoSay" type="checkbox" /> {{ t('widgets.bingo.autoSay') }}</label>
      </div>
      <div class="main">
        <div class="caller">
          <div class="ball" :class="{ empty: last === null }" aria-live="polite">
            <template v-if="last !== null"><span class="small">{{ t('widgets.bingo.last') }}</span><span class="call"><template v-if="typeof last === 'number'"><span class="call-letter">{{ LETTERS[Math.floor((last - 1) / 15)] }}</span> {{ last }}</template><template v-else-if="s.mode === 'pictures'"><span class="pic-big">{{ last }}</span><span class="small pic-name">{{ label(last) }}</span></template><template v-else>{{ last }}</template></span></template>
            <span v-else class="small">{{ t('widgets.bingo.start') }}</span>
          </div>
          <button class="w-btn primary big" :disabled="finished" @click="call">{{ finished ? t('widgets.bingo.allCalled') : t('widgets.bingo.call') }}</button>
          <div class="w-row">
            <button v-if="voice && last !== null" class="w-btn" @click="speak(label(last))">🔊 {{ t('widgets.bingo.say') }}</button>
            <button class="w-btn" @click="newGame">{{ t('widgets.bingo.newGame') }}</button>
          </div>
          <div class="w-muted">{{ t('widgets.bingo.called', { n: called.length }) }}</div>
        </div>
        <div v-if="s.mode === 'numbers'" class="numbers" role="list" :aria-label="t('widgets.bingo.board')">
          <template v-for="(l, c) in LETTERS" :key="l">
            <span class="letter" aria-hidden="true">{{ l }}</span>
            <span v-for="n in 15" :key="n" role="listitem" class="num" :class="{ on: calledSet.has(c * 15 + n), last: last === c * 15 + n }">{{ c * 15 + n }}</span>
          </template>
        </div>
        <div v-else-if="s.mode === 'pictures'" class="words pictures" role="list" :aria-label="t('widgets.bingo.board')">
          <span v-for="p in PICTURES" :key="p.emoji" role="listitem" class="word pic" :class="{ on: calledSet.has(p.emoji), last: last === p.emoji }" :aria-label="p.name" :title="p.name">{{ p.emoji }}</span>
        </div>
        <div v-else class="words" role="list" :aria-label="t('widgets.bingo.board')">
          <span v-for="w in words" :key="w" role="listitem" class="word" :class="{ on: calledSet.has(w), last: last === w }">{{ w }}</span>
        </div>
      </div>
      <p v-if="s.mode === 'words' && !canPrint" class="w-muted note">{{ t('widgets.bingo.notEnough') }}</p>
    </template>
  </div>
</template>

<style scoped>
.bg { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.4cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.8cqmin, 16px)/1 var(--font); color: var(--muted); }
.main { flex: 1; min-height: 0; display: flex; gap: 2cqmin; }
.caller { flex: 0 0 34%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.6cqmin; text-align: center; }
.ball { width: min(100%, 34cqh); aspect-ratio: 1; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .2em; background: radial-gradient(circle at 35% 30%, #fff, #FFE58A 60%, #F2B705); box-shadow: 0 .8cqmin 1.6cqmin rgba(0, 0, 0, .15); padding: 6%; }
.ball.empty { background: var(--cloud); box-shadow: none; }
.small { font: 700 clamp(9px, 2.6cqmin, 16px)/1.2 var(--font); color: var(--muted); }
.call { font: 800 clamp(16px, 9cqmin, 84px)/1 var(--font-head); color: var(--ink); overflow-wrap: anywhere; }
.call-letter { display: inline-grid; place-items: center; width: 1.25em; height: 1.25em; border-radius: 50%; background: #131722; color: #fff; font-size: .55em; vertical-align: .25em; }
.big { font-size: clamp(12px, 4.4cqmin, 26px); padding: .5em 1.1em; }
.caller .w-row .w-btn { font-size: clamp(10px, 2.8cqmin, 16px); }
.numbers { flex: 1; min-width: 0; display: grid; grid-template-columns: auto repeat(15, 1fr); gap: .5cqmin; align-content: center; }
.letter { display: grid; place-items: center; padding: 0 .5em; background: #131722; color: #fff; border-radius: .5cqmin; font: 800 clamp(10px, 3.6cqmin, 24px)/1 var(--font-head); }
.num { display: grid; place-items: center; aspect-ratio: 1; border-radius: 50%; background: var(--cloud); color: var(--muted); font: 700 clamp(8px, 2.4cqmin, 17px)/1 var(--font); }
.num.on, .word.on { background: #2B5CE6; color: #fff; }
.num.last, .word.last { background: #F2B705; color: #131722; }
.words { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: .8cqmin; align-content: center; overflow: auto; }
.word { padding: .3em .6em; border-radius: 999px; background: var(--cloud); color: var(--muted); font: 700 clamp(9px, 2.8cqmin, 18px)/1.1 var(--font); }
.note { flex: none; }
.pic-big { display: block; font-size: 1.4em; line-height: 1; }
.pic-name { display: block; margin-top: .3em; }
.pictures { justify-content: center; }
.word.pic { font-size: clamp(14px, 5cqmin, 34px); padding: .15em .3em; line-height: 1.1; }
.word.pic:not(.on):not(.last) { filter: grayscale(.6); opacity: .55; }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
