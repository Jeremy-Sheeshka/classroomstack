<script setup>
// Alphabet cards: one big letter at a time (Aa, a word and a picture), or all 26 at once. Mix them up
// for practice, or hide the picture so the letter does the work.
import { computed } from 'vue';
import { shuffle } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const WORDS = tl('widgets.alphabet.words');
const EMOJI = tl('widgets.alphabet.emoji');
const s = useWidgetState(props, { view: 'one', pos: 0, order: [], picture: true });
const order = computed(() => (s.order.length === 26 ? s.order : ABC.map((_, i) => i)));
const i = computed(() => order.value[((s.pos % 26) + 26) % 26]);
const go = (d) => { s.pos = (s.pos + d + 26) % 26; };
const mix = () => { Object.assign(s, { order: shuffle(ABC.map((_, k) => k)), pos: 0 }); };
const inOrder = () => { Object.assign(s, { order: [], pos: 0 }); };
</script>

<template>
  <div class="ab w-fill">
    <div class="bar">
      <button class="w-btn opt" :class="{ on: s.view === 'one' }" :aria-pressed="s.view === 'one'" @click="s.view = 'one'">{{ t('widgets.alphabet.one') }}</button>
      <button class="w-btn opt" :class="{ on: s.view === 'grid' }" :aria-pressed="s.view === 'grid'" @click="s.view = 'grid'">{{ t('widgets.alphabet.grid') }}</button>
      <button class="w-btn" @click="s.picture = !s.picture">{{ s.picture ? t('widgets.alphabet.hidePicture') : t('widgets.alphabet.showPicture') }}</button>
      <button class="w-btn" @click="s.order.length ? inOrder() : mix()">{{ s.order.length ? t('widgets.alphabet.inOrder') : t('widgets.alphabet.shuffle') }}</button>
    </div>
    <template v-if="s.view === 'one'">
      <div class="card" role="img" :aria-label="t('widgets.alphabet.card', { letter: ABC[i], word: WORDS[i] })">
        <span class="letters">{{ ABC[i] }}{{ ABC[i].toLowerCase() }}</span>
        <span v-if="s.picture" class="pic" aria-hidden="true">{{ EMOJI[i] }}</span>
        <span class="word">{{ WORDS[i] }}</span>
      </div>
      <div class="w-row">
        <button class="w-btn round" :aria-label="t('widgets.alphabet.previous')" @click="go(-1)">‹</button>
        <button class="w-btn round" :aria-label="t('widgets.alphabet.next')" @click="go(1)">›</button>
      </div>
    </template>
    <div v-else class="grid">
      <button v-for="(k, n) in order" :key="k" class="mini" :aria-label="t('widgets.alphabet.card', { letter: ABC[k], word: WORDS[k] })" @click="s.pos = n; s.view = 'one'">
        <span class="ml">{{ ABC[k] }}{{ ABC[k].toLowerCase() }}</span>
        <span v-if="s.picture" class="mp" aria-hidden="true">{{ EMOJI[k] }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.bar { display: flex; flex-wrap: wrap; gap: 1cqmin; justify-content: center; }
.bar .w-btn { font-size: clamp(10px, 3.2cqmin, 18px); }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.card { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1cqmin; }
.letters { font: 800 clamp(30px, 30cqmin, 260px)/1 var(--font-head); color: var(--signal-ink); letter-spacing: .02em; }
.pic { font-size: clamp(24px, 18cqmin, 160px); line-height: 1; }
.word { font: 700 clamp(14px, 8cqmin, 64px)/1 var(--font); color: var(--ink); }
.grid { flex: 1; min-height: 0; width: 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(max(56px, 13cqmin), 1fr)); gap: 1cqmin; align-content: start; overflow: auto; }
.mini { display: flex; flex-direction: column; align-items: center; padding: .4em .2em; border-radius: .6em; border: 1px solid var(--line); background: var(--surface); }
.ml { font: 800 clamp(12px, 5cqmin, 34px)/1 var(--font-head); color: var(--signal-ink); }
.mp { font-size: clamp(12px, 4.6cqmin, 30px); }
</style>
