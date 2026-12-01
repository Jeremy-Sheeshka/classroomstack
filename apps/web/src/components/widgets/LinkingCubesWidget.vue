<script setup>
// Linking cubes: coloured cubes that join into trains, for counting, comparing, number bonds and
// patterns. Tap a colour to add a cube after the last one, or drag it onto the mat. Drag a cube to move
// it with the rest of its train to the right (the first cube moves the whole train; one in the middle
// splits it); drag cubes off the mat to put them away. Each train can show how many cubes it has.
// With the keyboard, the arrow keys move a cube (and the rest of its train) and Delete takes it away.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { trains, grab, move, nextSpot } from '../../kit/data/cubes.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLS = 20, ROWS = 10;
const COLOURS = [['red', '#E23B2E'], ['orange', '#F28C28'], ['yellow', '#F5C518'], ['green', '#2EA44F'], ['blue', '#2B6FE6'], ['purple', '#7B3FE4'], ['pink', '#E64C9A'], ['brown', '#8B5A2B'], ['sky', '#4FC3F7'], ['black', '#2B2B2B']];
const s = useWidgetState(props, { cubes: [], counts: true });
const mat = ref(null);
let seq = 0;
const newId = () => Date.now().toString(36) + (seq++).toString(36);
const colourName = (c) => t('widgets.cubes.colours.' + COLOURS[c][0]);

const runs = computed(() => trains(s.cubes));
const at = (x, y) => s.cubes.find((q) => q.x === x && q.y === y);
function add(c, spot = nextSpot(s.cubes, COLS, ROWS)) {
  if (spot) s.cubes = [...s.cubes, { id: newId(), c, ...spot }];
}
function cubeLabel(q) {
  const tr = runs.value.find((x) => x.ids.includes(q.id));
  return tr.ids.length > 1 ? t('widgets.cubes.inTrain', { colour: colourName(q.c), k: tr.ids.indexOf(q.id) + 1, n: tr.ids.length }) : t('widgets.cubes.single', { colour: colourName(q.c) });
}

// dragging: cubes already on the mat, or a new one from the tray
const drag = ref(null);
const square = (e) => { const r = mat.value.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * COLS, ((e.clientY - r.top) / r.height) * ROWS]; };
function listen() { window.addEventListener('pointermove', follow); window.addEventListener('pointerup', drop, { once: true }); }
onUnmounted(() => { window.removeEventListener('pointermove', follow); window.removeEventListener('pointerup', drop); });
function startMove(e, q) {
  if (e.button > 0) return;
  e.preventDefault();
  drag.value = { ids: grab(s.cubes, q.id), from: square(e), dx: 0, dy: 0 };
  listen();
}
function startNew(e, c) {
  if (e.button > 0) return;
  drag.value = { fresh: c, start: [e.clientX, e.clientY], moved: false, at: [0, 0] };
  listen();
}
function follow(e) {
  const d = drag.value;
  if (!d) return;
  const [fx, fy] = square(e);
  if (d.fresh !== undefined) {
    d.moved ||= Math.hypot(e.clientX - d.start[0], e.clientY - d.start[1]) > 6;
    d.at = [fx, fy];
  } else { d.dx = fx - d.from[0]; d.dy = fy - d.from[1]; }
}
function drop(e) {
  window.removeEventListener('pointermove', follow);
  const d = drag.value;
  drag.value = null;
  if (!d) return;
  const [fx, fy] = square(e);
  if (d.fresh !== undefined) {
    // a tap adds after the last cube; a drag puts it where it's dropped, if that square is free
    if (!d.moved) add(d.fresh);
    else if (fx >= 0 && fx < COLS && fy >= 0 && fy < ROWS && !at(Math.floor(fx), Math.floor(fy))) add(d.fresh, { x: Math.floor(fx), y: Math.floor(fy) });
    return;
  }
  if (fx < -0.5 || fy < -0.5 || fx > COLS + 0.5 || fy > ROWS + 0.5) { s.cubes = s.cubes.filter((q) => !d.ids.includes(q.id)); return; } // off the mat: put away
  const next = (Math.round(d.dx) || Math.round(d.dy)) && move(s.cubes, d.ids, Math.round(d.dx), Math.round(d.dy), COLS, ROWS);
  if (next) s.cubes = next;
}
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function onKey(e, q) {
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); s.cubes = s.cubes.filter((x) => x.id !== q.id); return; }
  const d = ARROWS[e.key];
  if (!d) return;
  e.preventDefault();
  const next = move(s.cubes, grab(s.cubes, q.id), d[0], d[1], COLS, ROWS);
  if (next) s.cubes = next;
}

const moving = computed(() => new Set(drag.value && drag.value.ids ? drag.value.ids : []));
function cubeStyle(q) {
  // joined sides touch, so a train looks like one piece
  const left = at(q.x - 1, q.y) ? 0 : 7, right = at(q.x + 1, q.y) ? 0 : 7;
  const m = moving.value.has(q.id) ? `translate(${drag.value.dx * 100}%, ${drag.value.dy * 100}%)` : '';
  return { left: (q.x / COLS) * 100 + '%', top: (q.y / ROWS) * 100 + '%', '--c': COLOURS[q.c][1], '--l': left + '%', '--r': right + '%', transform: m };
}
const countAt = (tr) => {
  const x = tr.x1 + 1 < COLS ? tr.x1 + 1 : tr.x0 - 1;
  return { left: (x / COLS) * 100 + '%', top: (tr.y / ROWS) * 100 + '%' };
};
</script>

<template>
  <div class="lc">
    <div class="tray" role="group" :aria-label="t('widgets.cubes.tray')">
      <button v-for="([key, hex], c) in COLOURS" :key="key" class="pick" :style="{ '--c': hex }" :aria-label="t('widgets.cubes.add', { colour: colourName(c) })" :title="colourName(c)" @pointerdown="startNew($event, c)" @keydown.enter.prevent="add(c)" @keydown.space.prevent="add(c)"></button>
    </div>
    <div class="matbox">
      <div ref="mat" class="mat" role="group" :aria-label="t('widgets.cubes.mat')">
        <button v-for="q in s.cubes" :key="q.id" class="cube" :class="{ lifted: moving.has(q.id) }" :style="cubeStyle(q)" :aria-label="cubeLabel(q)" @pointerdown="startMove($event, q)" @keydown="onKey($event, q)"><span class="face"></span></button>
        <template v-if="s.counts && !drag">
          <span v-for="tr in runs.filter((x) => x.ids.length > 1)" :key="tr.ids[0]" class="count" :style="countAt(tr)" aria-hidden="true">{{ tr.ids.length }}</span>
        </template>
        <span v-if="drag && drag.fresh !== undefined && drag.moved" class="cube ghost" :style="{ left: ((drag.at[0] - 0.5) / COLS) * 100 + '%', top: ((drag.at[1] - 0.5) / ROWS) * 100 + '%', '--c': COLOURS[drag.fresh][1], '--l': '7%', '--r': '7%' }" aria-hidden="true"><span class="face"></span></span>
        <p v-if="!s.cubes.length" class="hint w-muted">{{ t('widgets.cubes.hint') }}</p>
      </div>
    </div>
    <div class="w-row foot">
      <span class="w-muted" role="status">{{ t('widgets.cubes.total', { n: s.cubes.length }) }}</span>
      <label class="w-muted"><input v-model="s.counts" type="checkbox" /> {{ t('widgets.cubes.showCounts') }}</label>
      <button class="w-btn" :disabled="!s.cubes.length" @click="s.cubes = []">{{ t('widgets.common.clear') }}</button>
    </div>
  </div>
</template>

<style scoped>
.lc { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2cqmin; }
.tray { flex: none; display: flex; flex-wrap: wrap; gap: 1cqmin; justify-content: center; }
.pick { width: clamp(22px, 7cqmin, 52px); aspect-ratio: 1; border-radius: 18%; border: none; background: var(--c); box-shadow: inset 0 -0.3em rgba(0, 0, 0, .25), inset 0 .2em rgba(255, 255, 255, .35); cursor: grab; touch-action: none; }
.pick:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
.matbox { flex: 1; min-height: 0; container-type: size; display: grid; place-items: center; }
.mat { position: relative; width: min(100cqw, 200cqh); aspect-ratio: 2 / 1; border-radius: 1.2cqmin; border: 1px solid var(--line-strong);
  background-color: #FBFAF6; background-image: linear-gradient(rgba(17, 17, 17, .06) 1px, transparent 1px), linear-gradient(90deg, rgba(17, 17, 17, .06) 1px, transparent 1px); background-size: 5% 10%; touch-action: none; }
.cube { position: absolute; width: 5%; height: 10%; padding: 0; border: none; background: none; cursor: grab; touch-action: none; }
.cube .face { position: absolute; top: 7%; bottom: 7%; left: var(--l); right: var(--r); border-radius: 14%; background: var(--c); box-shadow: inset 0 -0.18em rgba(0, 0, 0, .28), inset 0 .12em rgba(255, 255, 255, .35); }
.cube .face::after { content: ''; position: absolute; left: 32%; top: 32%; width: 36%; height: 36%; border-radius: 50%; background: rgba(255, 255, 255, .2); box-shadow: inset 0 1px 2px rgba(0, 0, 0, .35); }
.cube.lifted { z-index: 2; cursor: grabbing; filter: drop-shadow(0 .4em .3em rgba(0, 0, 0, .25)); }
.cube:focus-visible { outline: 3px solid var(--ink); outline-offset: -1px; z-index: 1; }
.ghost { opacity: .75; pointer-events: none; z-index: 3; }
.count { position: absolute; width: 5%; height: 10%; display: grid; place-items: center; font: 800 clamp(9px, 3.6cqmin, 26px)/1 var(--font-head); color: var(--ink); pointer-events: none; }
.hint { position: absolute; inset: 0; display: grid; place-items: center; padding: 0 10%; text-align: center; font-size: clamp(10px, 3.4cqmin, 20px); pointer-events: none; }
.foot { flex: none; justify-content: space-between; }
.foot .w-btn, .foot .w-muted { font-size: clamp(10px, 3.2cqmin, 18px); }
.foot label { display: inline-flex; align-items: center; gap: .3em; }
</style>
