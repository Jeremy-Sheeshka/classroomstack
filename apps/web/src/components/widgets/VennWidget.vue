<script setup>
// Venn diagram: two or three circles to sort things into, what's in both in the middle. Add words (they
// wait along the bottom), then drag each into place (or move it with the arrow keys); the counts under
// the circles follow. Name the circles by typing on them.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
// an item's x and y are where its middle is, as shares (%) of the area; the circles take its top 86%
const TRAY_Y = 93;
const trayX = (k) => 8 + (k % 6) * 16.8;
const sampleItems = tl('widgets.venn.sampleItems').map((text, i) => ({ id: 'v' + i, text, x: trayX(i), y: TRAY_Y }));
const s = useWidgetState(props, { three: false, titles: tl('widgets.venn.sampleTitles'), items: sampleItems });

// the circles, in the drawing's units (1000 × 640): centres and radius
const circles = computed(() => (s.three
  ? [{ x: 390, y: 250, r: 190 }, { x: 610, y: 250, r: 190 }, { x: 500, y: 420, r: 190 }]
  : [{ x: 390, y: 300, r: 250 }, { x: 610, y: 300, r: 250 }]));
const COLOURS = ['#2B5CE6', '#E8611B', '#12A05A'];
const inside = (it) => circles.value.map((c) => Math.hypot(it.x * 10 - c.x, (it.y / 86) * 640 - c.y) <= c.r);
const counts = computed(() => circles.value.map((_, i) => s.items.filter((it) => inside(it)[i]).length));
const both = computed(() => s.items.filter((it) => inside(it).filter(Boolean).length > 1).length);

let next = Date.now();
const draft = ref('');
function add() {
  const words = draft.value.split(',').map((x) => x.trim().slice(0, 24)).filter(Boolean);
  const start = s.items.filter((it) => it.y > 86).length;
  s.items = [...s.items, ...words.map((text, k) => ({ id: 'v' + next++, text, x: trayX(start + k), y: TRAY_Y }))].slice(0, 40);
  draft.value = '';
}
function remove(id) { s.items = s.items.filter((it) => it.id !== id); }

const moving = ref(null);
let drag = null;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function grab(e, it) {
  e.preventDefault();
  e.stopPropagation();
  const area = e.currentTarget.closest('.area').getBoundingClientRect();
  drag = { area, dx: e.clientX - (area.left + (it.x / 100) * area.width), dy: e.clientY - (area.top + (it.y / 100) * area.height) };
  moving.value = { id: it.id, x: it.x, y: it.y };
  e.currentTarget.setPointerCapture(e.pointerId);
}
function move(e) {
  if (!drag || !moving.value) return;
  moving.value = { ...moving.value, x: clamp(((e.clientX - drag.dx - drag.area.left) / drag.area.width) * 100, 4, 96), y: clamp(((e.clientY - drag.dy - drag.area.top) / drag.area.height) * 100, 3, 97) };
}
function drop() {
  if (moving.value) { const m = moving.value; s.items = s.items.map((it) => (it.id === m.id ? { ...it, x: Math.round(m.x * 10) / 10, y: Math.round(m.y * 10) / 10 } : it)); }
  drag = null;
  moving.value = null;
}
function key(e, it) {
  const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
  if (d) { e.preventDefault(); s.items = s.items.map((x) => (x.id === it.id ? { ...x, x: clamp(x.x + d[0], 4, 96), y: clamp(x.y + d[1], 3, 97) } : x)); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(it.id); }
}
const at = (it) => (moving.value && moving.value.id === it.id ? moving.value : it);
// each circle's name: above the circle, or below it for the third (above it are the other two)
const titleAt = (c, i) => (i === 2 ? { left: c.x / 10 + '%', top: ((c.y + c.r) / 640) * 86 + '%' } : { left: c.x / 10 + '%', top: (Math.max(0, c.y - c.r) / 640) * 86 + '%', transform: 'translate(-50%, -100%)' });
function setTitle(i, v) { const titles = [...s.titles]; titles[i] = v.slice(0, 30); s.titles = titles; }
const where = (it) => {
  const ins = inside(it);
  const names = ins.map((v, i) => (v ? s.titles[i] : null)).filter(Boolean);
  return names.length ? names.join(' + ') : t('widgets.venn.outside');
};
</script>

<template>
  <div class="vn">
    <div class="area" @pointermove="move" @pointerup="drop" @pointercancel="drop">
      <svg class="circles" viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true">
        <ellipse v-for="(c, i) in circles" :key="i" :cx="c.x" :cy="c.y" :rx="c.r" :ry="c.r" :fill="COLOURS[i]" fill-opacity=".14" :stroke="COLOURS[i]" stroke-width="5" />
      </svg>
      <input v-for="(c, i) in circles" :key="'t' + i" v-keep-typing class="ctitle" :value="s.titles[i]" :style="{ ...titleAt(c, i), color: COLOURS[i] }" :aria-label="t('widgets.venn.circleName', { n: i + 1 })" @change="setTitle(i, $event.target.value)" />
      <div v-for="it in s.items" :key="it.id" class="chip" :class="{ lifted: moving && moving.id === it.id }" :style="{ left: at(it).x + '%', top: at(it).y + '%' }"
        role="button" tabindex="0" :aria-label="t('widgets.venn.item', { text: it.text, where: where(it) })" @pointerdown="grab($event, it)" @keydown="key($event, it)">{{ it.text }}</div>
      <div class="tray" aria-hidden="true"></div>
    </div>
    <div class="counts" aria-live="polite">
      <span v-for="(c, i) in circles" :key="i" :style="{ color: COLOURS[i] }">{{ s.titles[i] }}: {{ counts[i] }}</span>
      <span class="w-muted">{{ t('widgets.venn.both', { n: both }) }}</span>
    </div>
    <div class="w-row bar">
      <form class="add" @submit.prevent="add">
        <input v-model="draft" class="w-input" :placeholder="t('widgets.venn.add')" :aria-label="t('widgets.venn.addLabel')" />
        <button class="w-btn" :disabled="!draft.trim()">{{ t('widgets.venn.addBtn') }}</button>
      </form>
      <button class="w-btn" :aria-pressed="s.three" @click="s.three = !s.three">{{ s.three ? t('widgets.venn.twoCircles') : t('widgets.venn.threeCircles') }}</button>
      <button class="w-btn" :disabled="!s.items.length" @click="s.items = []">{{ t('widgets.common.clear') }}</button>
    </div>
  </div>
</template>

<style scoped>
.vn { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1cqmin; padding: 2cqmin; }
.area { position: relative; flex: 1; min-height: 0; }
.circles { position: absolute; inset: 0 0 14% 0; width: 100%; height: 86%; }
.ctitle { position: absolute; transform: translate(-50%, 0); width: 22%; border: none; background: transparent; text-align: center; font: 800 clamp(11px, 4.4cqmin, 32px)/1.2 var(--font-head); }
.chip { position: absolute; transform: translate(-50%, -50%); padding: .25em .6em; border-radius: 999px; background: var(--surface); border: 1px solid var(--line-strong); box-shadow: 0 .3cqmin .8cqmin rgba(0,0,0,.12); font: 700 clamp(10px, 3.4cqmin, 24px)/1.1 var(--font); color: var(--ink); cursor: grab; touch-action: none; white-space: nowrap; user-select: none; }
.chip.lifted { z-index: 2; cursor: grabbing; box-shadow: 0 1cqmin 2cqmin rgba(0,0,0,.22); }
.chip:focus-visible { outline: 3px solid var(--signal); }
.tray { position: absolute; left: 0; right: 0; bottom: 0; height: 14%; border-top: 2px dashed var(--line-strong); pointer-events: none; }
.counts { flex: none; display: flex; flex-wrap: wrap; gap: 2cqmin; justify-content: center; font: 700 clamp(10px, 3.4cqmin, 20px) var(--font); }
.bar { flex: none; justify-content: flex-start; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 18px); }
.add { display: flex; gap: 1cqmin; flex: 1; min-width: 40%; }
.add .w-input { flex: 1; }
</style>
