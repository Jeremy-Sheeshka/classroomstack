<script setup>
// Flashcards: your own cards ("front | back", one per line), the Dolch sight words, or math facts.
// Tap to turn a card over; "Got it" puts it in the known pile and "Practise the rest" skips those.
// Timed: each card turns over by itself, then the next comes, every few seconds.
import { ref, computed, watch, onUnmounted } from 'vue';
import { shuffle } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import FlipCard from '../../kit/FlipCard.vue';
import { DOLCH } from '../../kit/data/dolch.js';
import { factsDeck } from '../../kit/data/facts.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { source: 'own', own: t('widgets.flashcards.sample'), factsMin: 1, factsMax: 10, order: [], index: 0, flipped: false, known: [], restOnly: false, pace: 5 });

const SOURCES = [
  { id: 'own', label: t('widgets.flashcards.decks.own') },
  ...Object.entries(DOLCH).map(([k, v]) => ({ id: 'dolch:' + k, label: t('widgets.flashcards.dolch', { level: v.label }) })),
  ...['add', 'sub', 'mul', 'div'].map((op) => ({ id: 'facts:' + op, label: `${t('widgets.flashcards.decks.facts')}: ${t('widgets.flashcards.ops.' + op)}` })),
];

const cards = computed(() => {
  const [kind, key] = s.source.split(':');
  if (kind === 'dolch' && DOLCH[key]) return DOLCH[key].words.map((w) => ({ front: w, back: '' }));
  if (kind === 'facts') return factsDeck({ op: key, min: Math.max(0, s.factsMin | 0), max: Math.min(20, Math.max(s.factsMin | 0, s.factsMax | 0)) });
  return s.own.split('\n').map((line) => {
    const [front, ...rest] = line.split(/\s*[|\t]\s*/);
    return { front: (front || '').trim(), back: rest.join(' | ').trim() };
  }).filter((c) => c.front);
});
const keyOf = (c) => c.front + '|' + c.back;
const order = computed(() => (s.order.length === cards.value.length ? s.order : cards.value.map((_, i) => i)));
const deck = computed(() => order.value.map((i) => cards.value[i]).filter((c) => c && (!s.restOnly || !s.known.includes(keyOf(c)))));
const index = computed(() => Math.min(s.index, Math.max(0, deck.value.length - 1)));
const card = computed(() => deck.value[index.value] || null);

// A different deck starts fresh.
watch(() => s.source, () => Object.assign(s, { order: [], index: 0, flipped: false, known: [], restOnly: false }));

function go(step) {
  if (!deck.value.length) return;
  s.index = (index.value + step + deck.value.length) % deck.value.length;
  s.flipped = false;
}
function flip() { if (card.value && card.value.back) s.flipped = !s.flipped; else go(1); }
function gotIt() {
  if (!card.value) return;
  const k = keyOf(card.value);
  if (!s.known.includes(k)) s.known = [...s.known, k];
  if (s.restOnly) { s.flipped = false; s.index = Math.min(index.value, deck.value.length - 1); } else go(1);
}
function reshuffle() { Object.assign(s, { order: shuffle(cards.value.map((_, i) => i)), index: 0, flipped: false }); }
function practiseRest(on) { Object.assign(s, { restOnly: on, index: 0, flipped: false }); }
function startOver() { Object.assign(s, { known: [], restOnly: false, index: 0, flipped: false }); }

// timed: turn the card over, then the next one (playing isn't saved: it stops on a reload)
const playing = ref(false);
let timer = null;
function tick() { if (!card.value) { stop(); return; } if (card.value.back && !s.flipped) s.flipped = true; else go(1); }
function play() { stop(); playing.value = true; timer = setInterval(tick, Math.max(1, s.pace) * 1000); }
function stop() { clearInterval(timer); timer = null; playing.value = false; }
onUnmounted(stop);
watch(() => s.pace, () => { if (playing.value) play(); });

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.own; editing.value = true; }
function save() { Object.assign(s, { own: draft.value, source: 'own', order: [], index: 0, flipped: false, known: [] }); editing.value = false; }
</script>

<template>
  <div class="fc">
    <template v-if="editing">
      <p class="w-muted">{{ t('widgets.flashcards.editHelp') }}</p>
      <textarea v-model="draft" class="w-input cards-edit" :aria-label="t('widgets.flashcards.cardsLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.flashcards.saveCards') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="top">
        <select v-model="s.source" class="w-input" :aria-label="t('widgets.flashcards.deck')">
          <option v-for="o in SOURCES" :key="o.id" :value="o.id">{{ o.label }}</option>
        </select>
        <button v-if="s.source === 'own'" class="w-btn" @click="edit">{{ t('widgets.flashcards.edit') }}</button>
        <span class="w-muted pos">{{ deck.length ? t('widgets.flashcards.position', { n: index + 1, total: deck.length }) : '' }}</span>
      </div>
      <div class="card-wrap">
        <FlipCard v-if="card" :front="card.front" :back="card.back" :flipped="s.flipped" :label="(s.flipped ? card.back : card.front) + '. ' + t('widgets.flashcards.flip')" @flip="flip" />
        <div v-else class="w-fill done">
          <span class="w-label">{{ cards.length ? t('widgets.flashcards.allKnown') : t('widgets.flashcards.empty') }}</span>
          <button v-if="cards.length" class="w-btn primary" @click="startOver">{{ t('widgets.flashcards.all') }}</button>
        </div>
      </div>
      <div class="w-row bottom">
        <button class="w-btn round" :aria-label="t('widgets.flashcards.previous')" :disabled="deck.length < 2" @click="go(-1)">‹</button>
        <button class="w-btn" :disabled="!card" @click="go(1)">{{ t('widgets.flashcards.again') }}</button>
        <button class="w-btn primary" :disabled="!card" @click="gotIt">✓ {{ t('widgets.flashcards.gotIt') }}</button>
        <button class="w-btn round" :aria-label="t('widgets.flashcards.next')" :disabled="deck.length < 2" @click="go(1)">›</button>
      </div>
      <div class="w-row bottom small">
        <span class="w-muted">{{ t('widgets.flashcards.known', { n: s.known.length }) }}</span>
        <button class="w-btn" :disabled="cards.length < 2" @click="reshuffle">{{ t('widgets.flashcards.shuffle') }}</button>
        <button class="w-btn" :aria-pressed="playing" :disabled="!card" @click="playing ? stop() : play()">{{ playing ? '⏸ ' + t('widgets.flashcards.stopTimed') : '▶ ' + t('widgets.flashcards.timed') }}</button>
        <select v-model.number="s.pace" class="w-input" :aria-label="t('widgets.flashcards.pace')">
          <option v-for="n in [3, 5, 10]" :key="n" :value="n">{{ t('widgets.flashcards.seconds', { n }) }}</option>
        </select>
        <button v-if="!s.restOnly" class="w-btn" :disabled="!s.known.length" @click="practiseRest(true)">{{ t('widgets.flashcards.practise') }}</button>
        <button v-else class="w-btn" @click="practiseRest(false)">{{ t('widgets.flashcards.all') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.fc { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; }
.top { display: flex; align-items: center; gap: 1.6cqmin; flex: none; }
.top .w-input, .top .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); min-height: 2em; padding: .3em .6em; }
.pos { margin-left: auto; white-space: nowrap; }
.card-wrap { flex: 1; min-height: 0; container-type: size; }
.done { gap: 2cqmin; }
.bottom { flex: none; }
.small .w-btn, .small .w-input { font-size: clamp(10px, 3.6cqmin, 20px); }
.cards-edit { flex: 1; min-height: 0; resize: none; }
</style>
