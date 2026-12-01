<script setup>
// Base-ten blocks on a place value mat. Tap or drag blocks out of the tray; drag one back to put it
// away; "Trade 10 for 1" regroups; double-tap a block to break it into 10 of the next size down.
// Decimal mode reads a flat as one whole, a rod as a tenth and a cube as a hundredth.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import FitStage from '../../kit/FitStage.vue';
import BaseTenBlock from './parts/BaseTenBlock.vue';
import { usePieces } from '../../kit/pieces.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const W = 1000, H = 620, TRAY = 176, U = 18, TOP = 46;
const KINDS = ['cube', 'flat', 'rod', 'unit']; // biggest first: also the column order
const SIZE = { cube: { w: 150, h: 150 }, flat: { w: 10 * U, h: 10 * U }, rod: { w: U, h: 10 * U }, unit: { w: U, h: U } };
const HUNDREDTHS = { cube: 1000, flat: 100, rod: 10, unit: 1 }; // value in the smallest unit
const COL_W = (W - TRAY) / 4;
const TRAY_Y = { cube: 18, flat: 186, rod: 384, unit: 576 - U };

const s = useWidgetState(props, { pieces: [], mode: 'whole', showTotal: true });
const stage = ref(null);
const note = ref('');

// Pieces count as touching within a small gap, so blocks added by tapping sit slightly apart.
const GAP = 3;
const overlaps = (a, b) => a.x < b.x + SIZE[b.kind].w + GAP && b.x < a.x + SIZE[a.kind].w + GAP && a.y < b.y + SIZE[b.kind].h + GAP && b.y < a.y + SIZE[a.kind].h + GAP;
/** The first open place in a block's own column, reading left to right, top to bottom. */
function freeSpot(kind, others) {
  const { w, h } = SIZE[kind];
  const col = KINDS.indexOf(kind);
  const x0 = TRAY + col * COL_W + 10, x1 = TRAY + (col + 1) * COL_W - 6;
  const step = kind === 'unit' ? U + 4 : kind === 'rod' ? U + 5 : 14;
  for (let y = TOP + 6; y + h <= H - 6; y += step) for (let x = x0; x + w <= x1; x += step) {
    if (!others.some((o) => overlaps({ kind, x, y }, o))) return { x, y };
  }
  return { x: x0, y: TOP + 6 }; // the column is full: pile on top
}
function place(p) {
  const { w, h } = SIZE[p.kind];
  return { ...p, x: Math.max(TRAY + 4, Math.min(W - w - 4, p.x)), y: Math.max(TOP + 2, Math.min(H - h - 4, p.y)) };
}
function addAt(kind, list) { const at = freeSpot(kind, list); return [...list, pieces.add(kind, at.x, at.y)]; }
const pieces = usePieces(s, stage, {
  size: (k) => SIZE[k],
  place,
  onTap: (kind) => pieces.set(addAt(kind, s.pieces)),
  onDouble: (p) => breakApart(p),
});

/** One block becomes ten of the next size down, in their own column. */
function breakApart(p) {
  const smaller = KINDS[KINDS.indexOf(p.kind) + 1];
  if (!p || !smaller) return;
  let list = s.pieces.filter((x) => x.id !== p.id);
  for (let i = 0; i < 10; i++) list = addAt(smaller, list);
  pieces.set(list);
}
/** Ten of a kind trade for one of the next size up (one trade per tap, smallest first). */
function regroup() {
  for (const kind of ['unit', 'rod', 'flat']) {
    const some = s.pieces.filter((p) => p.kind === kind);
    if (some.length < 10) continue;
    const gone = new Set(some.slice(-10).map((p) => p.id));
    pieces.set(addAt(KINDS[KINDS.indexOf(kind) - 1], s.pieces.filter((p) => !gone.has(p.id))));
    note.value = '';
    return;
  }
  note.value = t('widgets.baseten.nothing');
}

const counts = computed(() => Object.fromEntries(KINDS.map((k) => [k, s.pieces.filter((p) => p.kind === k).length])));
const total = computed(() => {
  const smallest = KINDS.reduce((sum, k) => sum + counts.value[k] * HUNDREDTHS[k], 0);
  return s.mode === 'decimal' ? (smallest / 100).toLocaleString(currentLocale(), { minimumFractionDigits: 2 }) : smallest.toLocaleString(currentLocale());
});
const parts = computed(() => KINDS.filter((k) => counts.value[k]).map((k) => t(`widgets.baseten.kinds.${s.mode}.${k}`, { n: counts.value[k] })).join(' · '));
const readout = computed(() => (!s.pieces.length ? t('widgets.baseten.empty') : s.showTotal ? `${parts.value} = ${total.value}` : t('widgets.baseten.hidden')));
const columns = computed(() => tl('widgets.baseten.columns.' + s.mode));
const drag = pieces.drag;
</script>

<template>
  <div class="bt">
    <div class="bar">
      <span class="readout" aria-live="polite">{{ readout }}</span>
      <button class="w-btn" @click="regroup">{{ t('widgets.baseten.regroup') }}</button>
      <button class="w-btn" :disabled="!pieces.canUndo.value" @click="pieces.undo()">{{ t('widgets.common.undo') }}</button>
      <button class="w-btn" :disabled="!s.pieces.length" @click="pieces.set([])">{{ t('widgets.common.clear') }}</button>
      <button class="w-btn" :aria-pressed="!s.showTotal" @click="s.showTotal = !s.showTotal">{{ s.showTotal ? t('widgets.baseten.hideTotal') : t('widgets.baseten.showTotal') }}</button>
      <select v-model="s.mode" class="w-input" :aria-label="t('widgets.common.mode')">
        <option value="whole">{{ t('widgets.baseten.modes.whole') }}</option>
        <option value="decimal">{{ t('widgets.baseten.modes.decimal') }}</option>
      </select>
    </div>
    <div v-if="note" class="w-muted note">{{ note }}</div>
    <div class="stage">
      <FitStage ref="stage" :width="W" :height="H">
        <svg :width="W" :height="H" :viewBox="`0 0 ${W} ${H}`" class="mat" role="img" :aria-label="t('widgets.baseten.mat')">
          <rect v-for="(c, i) in columns" :key="'c' + i" :x="TRAY + i * COL_W" y="0" :width="COL_W" :height="H" :fill="i % 2 ? '#F7F9FC' : '#EEF2F8'" />
          <text v-for="(c, i) in columns" :key="'t' + i" :x="TRAY + i * COL_W + COL_W / 2" y="31" text-anchor="middle" class="col-head">{{ c }}</text>
          <g v-for="p in s.pieces" :key="p.id" :transform="`translate(${p.x} ${p.y})`" class="piece" :class="{ lifted: drag && drag.id === p.id }" @pointerdown="pieces.pick($event, p)">
            <BaseTenBlock :kind="p.kind" :u="U" />
          </g>
        </svg>
        <div class="tray" data-trash :aria-label="t('widgets.baseten.tray')" role="group">
          <button v-for="k in KINDS" :key="k" class="tray-item" :style="{ top: TRAY_Y[k] + 'px' }" :aria-label="t('widgets.baseten.add', { name: t(`widgets.baseten.names.${s.mode}.${k}`) })"
            @pointerdown="pieces.fromTray($event, k)" @keydown.enter.prevent="pieces.set(addAt(k, s.pieces))" @keydown.space.prevent="pieces.set(addAt(k, s.pieces))">
            <svg :width="SIZE[k].w" :height="SIZE[k].h" :viewBox="`0 0 ${SIZE[k].w} ${SIZE[k].h}`" :style="{ transform: k === 'rod' || k === 'flat' ? 'scale(.82)' : null }"><BaseTenBlock :kind="k" :u="U" /></svg>
          </button>
        </div>
        <svg v-if="drag" class="ghost" :width="SIZE[drag.kind].w" :height="SIZE[drag.kind].h" :style="{ left: drag.x + 'px', top: drag.y + 'px' }"><BaseTenBlock :kind="drag.kind" :u="U" /></svg>
      </FitStage>
    </div>
  </div>
</template>

<style scoped>
.bt { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 18px); min-height: 2em; padding: .3em .65em; }
.readout { flex: 1 1 12em; min-width: 0; font: 800 clamp(12px, 4.6cqmin, 30px)/1.2 var(--font-head); color: var(--ink); }
.note { flex: none; }
.stage { flex: 1; min-height: 0; border-radius: 1.2cqmin; overflow: hidden; border: 1px solid var(--line); }
.mat { position: absolute; left: 0; top: 0; }
.col-head { font: 700 20px var(--font-head); fill: #5E636B; }
.piece { cursor: grab; }
.piece.lifted { opacity: .25; }
.tray { position: absolute; left: 0; top: 0; width: 176px; height: 620px; background: #E4E9F2; border-right: 2px dashed #B7C1D3; }
.tray-item { position: absolute; left: 50%; transform: translateX(-50%); padding: 0; border: none; background: none; cursor: grab; display: grid; place-items: center; }
.tray-item:focus-visible { outline: 3px solid var(--signal); outline-offset: 3px; border-radius: 4px; }
.ghost { position: absolute; pointer-events: none; filter: drop-shadow(0 6px 10px rgba(0,0,0,.25)); }
</style>
