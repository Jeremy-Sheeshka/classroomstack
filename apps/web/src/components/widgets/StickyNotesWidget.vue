<script setup>
// Sticky notes: a board of notes to brainstorm, sort ideas or leave reminders. Add a note, write on it,
// change its colour, drag it by its top strip (or move it with the arrow keys there), and tidy them all
// into rows.
import { ref } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#FFF3A6', '#FFD6E0', '#CDEBFF', '#D7F5D0', '#FFE0B8'];
const W = 28, H = 30; // a note's size, as a share of the board (%)
const sample = tl('widgets.stickyNotes.sample').map((text, i) => ({ id: 'n' + i, text, colour: COLOURS[i % COLOURS.length], x: 3 + i * 33, y: 8 + (i % 2) * 12 }));
const s = useWidgetState(props, { notes: sample });

const clamp = (v, max) => Math.max(0, Math.min(max, v));
let next = Date.now();
function add() {
  const k = s.notes.length;
  s.notes = [...s.notes, { id: 'n' + next++, text: '', colour: COLOURS[k % COLOURS.length], x: clamp(4 + ((k * 13) % 66), 100 - W), y: clamp(6 + ((k * 17) % 60), 100 - H) }].slice(0, 40);
}
function remove(id) { s.notes = s.notes.filter((n) => n.id !== id); }
function recolour(n) { n.colour = COLOURS[(COLOURS.indexOf(n.colour) + 1) % COLOURS.length]; }
function tidy() {
  const cols = 3;
  s.notes = s.notes.map((n, i) => ({ ...n, x: 2 + (i % cols) * 33, y: clamp(3 + Math.floor(i / cols) * (H + 3), 100 - H) }));
}

// dragging: the note follows the pointer here, and is saved where it's let go
const moving = ref(null); // { id, x, y }
let drag = null;
function grab(e, n) {
  e.preventDefault();
  e.stopPropagation(); // the note moves, not the whole tool
  const area = e.currentTarget.closest('.area').getBoundingClientRect();
  drag = { area, dx: e.clientX - (area.left + (n.x / 100) * area.width), dy: e.clientY - (area.top + (n.y / 100) * area.height) };
  moving.value = { id: n.id, x: n.x, y: n.y };
  e.currentTarget.setPointerCapture(e.pointerId);
}
function move(e) {
  if (!drag || !moving.value) return;
  moving.value = { ...moving.value, x: clamp(((e.clientX - drag.dx - drag.area.left) / drag.area.width) * 100, 100 - W), y: clamp(((e.clientY - drag.dy - drag.area.top) / drag.area.height) * 100, 100 - H) };
}
function drop() {
  if (moving.value) { const m = moving.value; s.notes = s.notes.map((n) => (n.id === m.id ? { ...n, x: Math.round(m.x * 10) / 10, y: Math.round(m.y * 10) / 10 } : n)); }
  drag = null;
  moving.value = null;
}
function key(e, n) {
  const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
  if (!d) return;
  e.preventDefault();
  s.notes = s.notes.map((x) => (x.id === n.id ? { ...x, x: clamp(x.x + d[0], 100 - W), y: clamp(x.y + d[1], 100 - H) } : x));
}
const at = (n) => (moving.value && moving.value.id === n.id ? moving.value : n);
</script>

<template>
  <div class="sn">
    <div class="area" @pointermove="move" @pointerup="drop" @pointercancel="drop">
      <div v-for="(n, i) in s.notes" :key="n.id" class="note" :class="{ lifted: moving && moving.id === n.id }" :style="{ left: at(n).x + '%', top: at(n).y + '%', width: W + '%', height: H + '%', background: n.colour }" role="group" :aria-label="t('widgets.stickyNotes.note', { n: i + 1 })">
        <div class="strip">
          <div class="grip" role="button" tabindex="0" :aria-label="t('widgets.stickyNotes.move', { n: i + 1 })" @pointerdown="grab($event, n)" @keydown="key($event, n)"></div>
          <button class="mini" :aria-label="t('widgets.stickyNotes.colour', { n: i + 1 })" @pointerdown.stop @click="recolour(n)">🎨</button>
          <button class="mini" :aria-label="t('widgets.stickyNotes.remove', { n: i + 1 })" @pointerdown.stop @click="remove(n.id)">×</button>
        </div>
        <textarea v-model="n.text" class="text" maxlength="200" :aria-label="t('widgets.stickyNotes.text', { n: i + 1 })" :placeholder="t('widgets.stickyNotes.placeholder')"></textarea>
      </div>
      <p v-if="!s.notes.length" class="w-muted empty">{{ t('widgets.stickyNotes.empty') }}</p>
    </div>
    <div class="w-row bar">
      <button class="w-btn primary" :disabled="s.notes.length >= 40" @click="add">+ {{ t('widgets.stickyNotes.add') }}</button>
      <button class="w-btn" :disabled="s.notes.length < 2" @click="tidy">{{ t('widgets.stickyNotes.tidy') }}</button>
      <button class="w-btn" :disabled="!s.notes.length" @click="s.notes = []">{{ t('widgets.common.clear') }}</button>
    </div>
  </div>
</template>

<style scoped>
.sn { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2cqmin; }
.area { position: relative; flex: 1; min-height: 0; border-radius: 1.5cqmin; background: var(--cloud); overflow: hidden; }
.note { position: absolute; display: flex; flex-direction: column; border-radius: .6cqmin; box-shadow: 0 .6cqmin 1.4cqmin rgba(0, 0, 0, .16); transform: rotate(-.6deg); }
.note:nth-child(2n) { transform: rotate(.8deg); }
.note.lifted { transform: rotate(0) scale(1.03); box-shadow: 0 1.4cqmin 3cqmin rgba(0, 0, 0, .25); z-index: 2; }
.strip { flex: none; height: max(18px, 5cqmin); display: flex; gap: .3em; padding: 0 .3em 0 0; background: rgba(0, 0, 0, .05); border-radius: .6cqmin .6cqmin 0 0; }
.grip { flex: 1; cursor: grab; touch-action: none; border-radius: inherit; }
.grip:focus-visible { outline: 3px solid var(--signal); }
.mini { font-size: clamp(9px, 2.8cqmin, 16px); line-height: 1; background: none; border: none; cursor: pointer; padding: 0 .2em; color: var(--ink); }
.text { flex: 1; min-height: 0; resize: none; border: none; background: transparent; padding: .4em .5em; font: 700 clamp(10px, 3.6cqmin, 26px)/1.2 var(--font); color: #2a2a2a; outline: none; }
.empty { position: absolute; inset: 0; display: grid; place-items: center; }
.bar { flex: none; justify-content: flex-start; }
.bar .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
</style>
