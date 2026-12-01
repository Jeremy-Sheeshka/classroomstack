<script setup>
// Xylophone: eight bars from middle C in boomwhacker colours, labelled with letters, do re mi or
// numbers. Pick a song to play along: the next bar is marked, and "Play it" plays the tune first.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { mallet } from '../../kit/instruments.js';
import { BARS, SONGS, parseSong } from '../../kit/data/songs.js';
import { celebrate } from '../../kit/celebrate.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const LABELS = ['letters', 'solfege', 'numbers', 'none'];
// French classes name notes do ré mi, so that's the starting label there (the teacher can change it)
const s = useWidgetState(props, { labels: currentLocale() === 'fr-CA' ? 'solfege' : 'letters', song: '', pos: 0 });
const root = ref(null);
const lit = ref(new Set());
const demo = ref(-1); // the note "Play it" is on, or -1
let timers = [];

const song = computed(() => SONGS.find((x) => x.id === s.song) || null);
const notes = computed(() => (song.value ? parseSong(song.value.notes) : []));
const finished = computed(() => !!song.value && s.pos >= notes.value.length);
const nextBar = computed(() => (song.value && !finished.value && demo.value < 0 ? notes.value[s.pos].bar : -1));
const SOLFEGE = tl('widgets.xylophone.solfege'); // do re mi … in the teacher's language
const labelOf = (i) => (s.labels === 'letters' ? BARS[i].note.replace("'", '') : s.labels === 'solfege' ? SOLFEGE[i] : s.labels === 'numbers' ? String(i + 1) : '');

const strike = (i, at = 0) => mallet(BARS[i].freq, at);
function flash(i, ms = 160) {
  lit.value = new Set([...lit.value, i]);
  timers.push(setTimeout(() => { const n = new Set(lit.value); n.delete(i); lit.value = n; }, ms));
}
function tap(i) {
  strike(i);
  flash(i);
  if (song.value && !finished.value && demo.value < 0 && notes.value[s.pos].bar === i) {
    s.pos += 1;
    if (s.pos >= notes.value.length) celebrate(root.value);
  }
}
function stopDemo() { timers.forEach(clearTimeout); timers = []; demo.value = -1; lit.value = new Set(); }
function playIt() {
  stopDemo();
  const beat = 60 / song.value.bpm;
  let at = 0.05;
  notes.value.forEach((n, k) => {
    strike(n.bar, at);
    timers.push(setTimeout(() => { demo.value = k; flash(n.bar, Math.min(400, n.beats * beat * 900)); }, at * 1000));
    at += n.beats * beat;
  });
  timers.push(setTimeout(() => { demo.value = -1; }, at * 1000 + 200));
}
function choose(id) { stopDemo(); Object.assign(s, { song: id, pos: 0 }); }
onUnmounted(stopDemo);

function onKey(e) {
  const n = Number(e.key);
  if (n >= 1 && n <= BARS.length && !e.target.closest('select')) { e.preventDefault(); tap(n - 1); }
}
const noteName = (i) => (BARS[i].note.includes("'") ? t('widgets.xylophone.high', { note: 'C' }) : BARS[i].note);
</script>

<template>
  <div ref="root" class="xy" tabindex="0" @keydown="onKey">
    <div class="bar-top">
      <label class="field">{{ t('widgets.xylophone.song') }}
        <select :value="s.song" class="w-input" :aria-label="t('widgets.xylophone.song')" @change="choose($event.target.value)">
          <option value="">{{ t('widgets.xylophone.freePlay') }}</option>
          <option v-for="x in SONGS" :key="x.id" :value="x.id">{{ t('widgets.xylophone.songs.' + x.id) }}</option>
        </select>
      </label>
      <template v-if="song">
        <button v-if="demo < 0" class="w-btn" @click="playIt">▶ {{ t('widgets.xylophone.playIt') }}</button>
        <button v-else class="w-btn" @click="stopDemo">■ {{ t('widgets.xylophone.stop') }}</button>
        <button class="w-btn" :disabled="!s.pos" @click="stopDemo(); s.pos = 0">{{ t('widgets.xylophone.again') }}</button>
      </template>
      <label class="field">{{ t('widgets.xylophone.show') }}
        <select v-model="s.labels" class="w-input" :aria-label="t('widgets.xylophone.show')"><option v-for="l in LABELS" :key="l" :value="l">{{ t('widgets.xylophone.labels.' + l) }}</option></select>
      </label>
    </div>
    <div v-if="song" class="notes" role="list" :aria-label="t('widgets.xylophone.notes')">
      <span v-for="(n, k) in notes" :key="k" role="listitem" class="note" :class="{ done: k < s.pos, now: demo >= 0 ? demo === k : k === s.pos }" :style="{ '--c': BARS[n.bar].colour }">{{ labelOf(n.bar) }}</span>
    </div>
    <div class="w-muted status" aria-live="polite">{{ finished ? t('widgets.xylophone.done') : nextBar >= 0 ? t('widgets.xylophone.next', { note: labelOf(nextBar) || noteName(nextBar) }) : t('widgets.xylophone.help') }}</div>
    <div class="bars">
      <button v-for="(b, i) in BARS" :key="i" class="xbar" :class="{ lit: lit.has(i), next: nextBar === i }" :style="{ '--c': b.colour, height: 100 - i * 5 + '%' }"
        :aria-label="t('widgets.xylophone.bar', { note: noteName(i) })" @pointerdown.prevent.stop="tap(i)" @keydown.enter.prevent="tap(i)" @keydown.space.prevent="tap(i)">
        <span class="pin" aria-hidden="true"></span>
        <span class="lbl">{{ labelOf(i) }}</span>
        <span class="pin" aria-hidden="true"></span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.xy { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.8cqmin; outline: none; }
.xy:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); border-radius: 12px; } /* inside the widget, which clips an outline */
.bar-top { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar-top .w-btn, .bar-top .w-input { font-size: clamp(10px, 2.9cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.9cqmin, 17px)/1 var(--font); color: var(--muted); }
.notes { flex: none; display: flex; flex-wrap: wrap; gap: .6cqmin; max-height: 22cqh; overflow: auto; }
.note { min-width: 2.1em; padding: .25em .3em; border-radius: 999px; background: color-mix(in srgb, var(--c) 22%, var(--surface)); color: var(--ink); text-align: center; font: 800 clamp(9px, 2.6cqmin, 16px)/1.2 var(--font-head); }
.note.done { opacity: .35; }
.note.now { background: var(--c); color: #fff; outline: 2px solid var(--ink); }
.status { flex: none; min-height: 1.3em; }
.bars { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; gap: 1.6cqmin; touch-action: none; }
.xbar { flex: 1; max-width: 12%; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 1.4cqmin 0; border: none; border-radius: 1.4cqmin; background: var(--c); box-shadow: inset 0 -1cqmin 0 rgba(0, 0, 0, .18), 0 .6cqmin 1cqmin rgba(0, 0, 0, .12); color: #fff; }
.xbar.lit { filter: brightness(1.25); transform: translateY(.5cqmin); }
.xbar.next { outline: .8cqmin solid var(--ink); outline-offset: .5cqmin; }
.pin { width: 1.6cqmin; height: 1.6cqmin; border-radius: 50%; background: rgba(255, 255, 255, .75); box-shadow: inset 0 0 0 .3cqmin rgba(0, 0, 0, .2); }
.lbl { font: 800 clamp(12px, 5.4cqmin, 40px)/1 var(--font-head); text-shadow: 0 1px 2px rgba(0, 0, 0, .35); }
@media (prefers-reduced-motion: reduce) { .xbar.lit { transform: none; } }
</style>
