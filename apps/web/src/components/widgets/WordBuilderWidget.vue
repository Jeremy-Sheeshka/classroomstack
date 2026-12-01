<script setup>
// Word builder: letter tiles (vowels red, consonants blue, digraphs green) to drag onto the mat and
// build words, "Line up" to tidy them, and "Mix up a word" for students to unscramble. Sound boxes
// mode draws Elkonin boxes: drop a counter or letter in a box for each sound. "Read it" uses a voice
// built into the computer, when there is one.
import { ref, computed, onMounted } from 'vue';
import { shuffle } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import FitStage from '../../kit/FitStage.vue';
import { usePieces } from '../../kit/pieces.js';
import { speak, canSpeak } from '../../kit/speech.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const W = 1000, H = 600, TRAY_Y = 384, MAT_H = TRAY_Y; // the tray's third row ends at 598, inside the stage
const ROW1 = 'abcdefghijklm'.split(''), ROW2 = 'nopqrstuvwxyz'.split('');
const DIGRAPHS = ['sh', 'ch', 'th', 'wh', 'ck', 'ng', 'qu'];
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
const sizeOf = (k) => (k === 'dot' ? { w: 46, h: 46 } : k.length > 1 ? { w: 78, h: 64 } : { w: 58, h: 64 });
const colour = (k) => (k === 'dot' ? '#E0A106' : k.length > 1 ? '#12A05A' : VOWELS.has(k) ? '#D9363E' : '#2B5CE6');

// Tray places.
const TRAY = (() => {
  const at = {};
  const row = (keys, y, step) => { const width = keys.length * step - 8; let x = (W - width) / 2; for (const k of keys) { at[k] = { x, y }; x += step; } };
  row(ROW1, TRAY_Y + 10, 66);
  row(ROW2, TRAY_Y + 80, 66);
  row([...DIGRAPHS, 'dot'], TRAY_Y + 150, 88);
  at.dot = { ...at.dot, y: TRAY_Y + 159 };
  return at;
})();

const s = useWidgetState(props, { pieces: [], mode: 'tiles', caps: false, boxCount: 3 });
const stage = ref(null);
const boxes = computed(() => {
  const n = Math.max(2, Math.min(6, s.boxCount | 0)), size = 112, gap = 18;
  const x0 = (W - (n * size + (n - 1) * gap)) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (size + gap), y: 120, size }));
});
const label = (k) => (k === 'dot' ? '' : s.caps ? (k === 'qu' ? 'Qu' : k.charAt(0).toUpperCase() + k.slice(1)) : k);

function place(p) {
  const { w, h } = sizeOf(p.kind);
  if (s.mode === 'boxes') { // snap into a sound box when dropped on one
    const cx = p.x + w / 2, cy = p.y + h / 2;
    const b = boxes.value.find((b) => cx >= b.x && cx <= b.x + b.size && cy >= b.y && cy <= b.y + b.size);
    if (b) return { ...p, x: Math.round(b.x + (b.size - w) / 2), y: Math.round(b.y + (b.size - h) / 2) };
  }
  return { ...p, x: Math.max(4, Math.min(W - w - 4, p.x)), y: Math.max(4, Math.min(MAT_H - h - 4, p.y)) };
}
function nextFree(kind, list) {
  const { w, h } = sizeOf(kind);
  if (s.mode === 'boxes') { // the first empty box
    const b = boxes.value.find((b) => !list.some((p) => p.x >= b.x && p.x < b.x + b.size && p.y >= b.y && p.y < b.y + b.size));
    if (b) return { x: b.x + (b.size - w) / 2, y: b.y + (b.size - h) / 2 };
  }
  const row = list.filter((p) => p.y > 130 && p.y < 230); // build along one line, left to right
  const right = row.reduce((m, p) => Math.max(m, p.x + sizeOf(p.kind).w), 70);
  return { x: Math.min(W - w - 8, right + 8), y: 160 + (64 - h) / 2 };
}
const addAt = (kind, list) => { const at = nextFree(kind, list); return [...list, pieces.add(kind, at.x, at.y)]; };
const pieces = usePieces(s, stage, { size: sizeOf, place, onTap: (k) => pieces.set(addAt(k, s.pieces)) });

const word = computed(() => s.pieces.filter((p) => p.kind !== 'dot').sort((a, b) => a.x - b.x).map((p) => label(p.kind)).join(''));
function lineUp() {
  const tiles = [...s.pieces].sort((a, b) => a.x - b.x);
  const width = tiles.reduce((n, p) => n + sizeOf(p.kind).w + 8, -8);
  let x = Math.max(8, (W - width) / 2);
  pieces.set(tiles.map((p) => { const out = { ...p, x: Math.round(x), y: 160 + (64 - sizeOf(p.kind).h) / 2 }; x += sizeOf(p.kind).w + 8; return out; }));
}
function mixUp() {
  const w = (window.prompt(t('widgets.words.wordPrompt')) || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 12);
  if (!w) return;
  const letters = shuffle(w.split(''));
  const width = letters.length * 66 - 8;
  let x = (W - width) / 2;
  pieces.set(letters.map((k, i) => { const p = pieces.add(k, x, 150 + (i % 2) * 40); x += 66; return p; }));
}
const voice = ref(false);
onMounted(() => {
  voice.value = canSpeak();
  if (!voice.value && typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener('voiceschanged', () => { voice.value = canSpeak(); }, { once: true });
});
const drag = pieces.drag;
</script>

<template>
  <div class="wb">
    <div class="bar">
      <select v-model="s.mode" class="w-input" :aria-label="t('widgets.common.mode')">
        <option value="tiles">{{ t('widgets.words.modes.tiles') }}</option>
        <option value="boxes">{{ t('widgets.words.modes.boxes') }}</option>
      </select>
      <label v-if="s.mode === 'boxes'" class="field">{{ t('widgets.words.boxes') }}
        <select v-model.number="s.boxCount" class="w-input" :aria-label="t('widgets.words.boxes')"><option v-for="n in [2, 3, 4, 5, 6]" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <span class="readout" aria-live="polite">{{ word ? t('widgets.words.built', { word }) : t('widgets.words.empty') }}</span>
      <button class="w-btn" :disabled="!word || !voice" :title="voice ? '' : t('widgets.words.noVoice')" @click="speak(word)">🔊 {{ t('widgets.words.readIt') }}</button>
      <button class="w-btn" :disabled="!s.pieces.length" @click="lineUp">{{ t('widgets.words.lineUp') }}</button>
      <button class="w-btn" @click="mixUp">{{ t('widgets.words.mixUp') }}</button>
      <button class="w-btn" :aria-pressed="s.caps" @click="s.caps = !s.caps">{{ t('widgets.words.caps') }}</button>
      <button class="w-btn" :disabled="!pieces.canUndo.value" @click="pieces.undo()">{{ t('widgets.common.undo') }}</button>
      <button class="w-btn" :disabled="!s.pieces.length" @click="pieces.set([])">{{ t('widgets.common.clear') }}</button>
    </div>
    <div class="stage">
      <FitStage ref="stage" :width="W" :height="H">
        <svg :width="W" :height="MAT_H" class="mat" role="img" :aria-label="t('widgets.words.mat')">
          <rect :width="W" :height="MAT_H" fill="#FBFAF4" />
          <line x1="40" :x2="W - 40" y1="232" y2="232" stroke="#D8D2BD" stroke-width="2" stroke-dasharray="10 8" />
          <rect v-for="(b, i) in (s.mode === 'boxes' ? boxes : [])" :key="'b' + i" :x="b.x" :y="b.y" :width="b.size" :height="b.size" rx="10" fill="#fff" stroke="#9AA4B6" stroke-width="3" />
          <g v-for="p in s.pieces" :key="p.id" :transform="`translate(${p.x} ${p.y})`" class="piece" :class="{ lifted: drag && drag.id === p.id }" @pointerdown="pieces.pick($event, p)">
            <circle v-if="p.kind === 'dot'" cx="23" cy="23" r="21" :fill="colour('dot')" stroke="rgba(0,0,0,.2)" stroke-width="2" />
            <template v-else>
              <rect :width="sizeOf(p.kind).w" :height="sizeOf(p.kind).h" rx="9" :fill="colour(p.kind)" stroke="rgba(0,0,0,.18)" stroke-width="2" />
              <text :x="sizeOf(p.kind).w / 2" y="44" text-anchor="middle" class="tile-text">{{ label(p.kind) }}</text>
            </template>
          </g>
        </svg>
        <div class="tray" data-trash role="group" :aria-label="t('widgets.words.tray')" :style="{ top: TRAY_Y + 'px', height: H - TRAY_Y + 'px' }">
          <button v-for="k in [...ROW1, ...ROW2, ...DIGRAPHS, 'dot']" :key="k" class="tray-item" :class="{ dot: k === 'dot' }"
            :style="{ left: TRAY[k].x + 'px', top: TRAY[k].y - TRAY_Y + 'px', width: sizeOf(k).w + 'px', height: sizeOf(k).h + 'px', background: colour(k) }"
            :aria-label="t('widgets.words.add', { letter: k === 'dot' ? t('widgets.words.counter') : label(k) })"
            @pointerdown="pieces.fromTray($event, k)" @keydown.enter.prevent="pieces.set(addAt(k, s.pieces))" @keydown.space.prevent="pieces.set(addAt(k, s.pieces))">{{ label(k) }}</button>
        </div>
        <div v-if="drag" class="ghost" :class="{ dot: drag.kind === 'dot' }" :style="{ left: drag.x + 'px', top: drag.y + 'px', width: sizeOf(drag.kind).w + 'px', height: sizeOf(drag.kind).h + 'px', background: colour(drag.kind) }">{{ label(drag.kind) }}</div>
      </FitStage>
    </div>
  </div>
</template>

<style scoped>
.wb { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 18px); min-height: 2em; padding: .3em .6em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3.2cqmin, 18px)/1 var(--font); color: var(--muted); }
.readout { flex: 1 1 10em; font: 800 clamp(12px, 4.4cqmin, 28px)/1.2 var(--font-head); color: var(--ink); }
.stage { flex: 1; min-height: 0; border-radius: 1.2cqmin; overflow: hidden; border: 1px solid var(--line); }
.mat { position: absolute; left: 0; top: 0; }
.piece { cursor: grab; }
.piece.lifted { opacity: .25; }
.tile-text { font: 800 36px var(--font-head); fill: #fff; }
.tray { position: absolute; left: 0; width: 1000px; background: #ECEAE0; border-top: 2px dashed #C9C2A8; }
.tray-item, .ghost { position: absolute; display: grid; place-items: center; border: 2px solid rgba(0,0,0,.18); border-radius: 9px; color: #fff; font: 800 34px/1 var(--font-head); padding: 0; cursor: grab; }
.tray-item.dot, .ghost.dot { border-radius: 50%; }
.tray-item:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
.ghost { pointer-events: none; box-shadow: 0 6px 14px rgba(0,0,0,.25); }
</style>
