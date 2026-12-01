<script setup>
// Algebra tiles: x², x and 1 tiles, positive or negative (red). Drag them out of the tray; double-tap
// a tile to flip its sign; "Remove zero pairs" takes away every positive-and-negative pair. The
// expression on the mat updates as you go; the equation mat splits it into two sides.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import FitStage from '../../kit/FitStage.vue';
import { usePieces } from '../../kit/pieces.js';
import { totals, expression, zeroPairs, flip, isNeg, baseOf } from '../../kit/data/algebra.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const W = 1000, H = 640, TRAY_Y = 470, MID = W / 2;
const SIZE = { x2: { w: 120, h: 120 }, xh: { w: 120, h: 34 }, xv: { w: 34, h: 120 }, one: { w: 34, h: 34 } };
const FILL = { x2: '#2B5CE6', x: '#0B7A43', one: '#F2C230' };
const ink = (kind) => (!isNeg(kind) && baseOf(kind) === 'one' ? '#131722' : '#fff'); // dark on yellow
const TRAY = [['x2', 30], ['xh', 170], ['xv', 310], ['one', 365], ['x2n', 520], ['xhn', 660], ['xvn', 800], ['onen', 855]];
const s = useWidgetState(props, { pieces: [], equation: false });
const stage = ref(null);
const sizeOf = (kind) => SIZE[kind.replace(/n$/, '')];
function place(p) { const { w, h } = sizeOf(p.kind); return { ...p, x: Math.max(0, Math.min(W - w, p.x)), y: Math.max(0, Math.min(TRAY_Y - h, p.y)) }; }
function addNear(kind) { const n = s.pieces.length; pieces.set([...s.pieces, pieces.add(kind, 40 + (n % 7) * 135, 30 + (Math.floor(n / 7) % 3) * 135)]); }
function onDouble(p) { if (p) { pieces.set(s.pieces.map((x) => (x.id === p.id ? { ...x, kind: flip(x.kind) } : x))); playSound('pop', { volume: 0.3 }); } }
const pieces = usePieces(s, stage, { size: sizeOf, place, onTap: addNear, onDouble });
const drag = pieces.drag;
const fill = (kind) => (isNeg(kind) ? '#D7261B' : FILL[baseOf(kind)]);

const left = computed(() => s.pieces.filter((p) => !s.equation || p.x + sizeOf(p.kind).w / 2 < MID));
const right = computed(() => (s.equation ? s.pieces.filter((p) => p.x + sizeOf(p.kind).w / 2 >= MID) : []));
const readout = computed(() => (s.equation ? `${expression(totals(left.value))} = ${expression(totals(right.value))}` : expression(totals(s.pieces))));
const pairs = computed(() => zeroPairs(s.pieces).length / 2);
function removePairs() {
  const sides = s.equation ? [left.value, right.value] : [s.pieces];
  const gone = new Set(sides.flatMap(zeroPairs));
  if (gone.size) { pieces.set(s.pieces.filter((p) => !gone.has(p.id))); playSound('pop', { volume: 0.5 }); }
}
const label = (kind) => t('widgets.algebra.add', { tile: t('widgets.algebra.tiles.' + kind.replace(/n$/, '')), sign: t(isNeg(kind) ? 'widgets.algebra.negative' : 'widgets.algebra.positive') });
const sym = (kind) => ({ x2: 'x²', xh: 'x', xv: 'x', one: '1' })[kind.replace(/n$/, '')];
</script>

<template>
  <div class="al">
    <div class="bar">
      <span class="expr" aria-live="polite">{{ readout }}</span>
      <label class="field"><input v-model="s.equation" type="checkbox" /> {{ t('widgets.algebra.equation') }}</label>
      <button class="w-btn" :disabled="!pairs" @click="removePairs">{{ t('widgets.algebra.zeroPairs') }}</button>
      <button class="w-btn" :disabled="!pieces.canUndo.value" @click="pieces.undo()">{{ t('widgets.common.undo') }}</button>
      <button class="w-btn" :disabled="!s.pieces.length" @click="pieces.set([])">{{ t('widgets.common.clear') }}</button>
    </div>
    <div class="stage">
      <FitStage ref="stage" :width="W" :height="H">
        <svg :width="W" :height="TRAY_Y" class="mat" role="img" :aria-label="t('widgets.algebra.mat', { expr: readout })">
          <rect :width="W" :height="TRAY_Y" fill="#FCFCFA" />
          <line v-if="s.equation" :x1="MID" :x2="MID" y1="10" :y2="TRAY_Y - 10" stroke="#131722" stroke-width="4" stroke-dasharray="14 10" />
          <text v-if="s.equation" :x="MID" y="40" text-anchor="middle" class="eq">=</text>
          <g v-for="p in s.pieces" :key="p.id" :transform="`translate(${p.x} ${p.y})`" class="piece" :class="{ lifted: drag && drag.id === p.id }" @pointerdown="pieces.pick($event, p)">
            <rect :width="sizeOf(p.kind).w" :height="sizeOf(p.kind).h" rx="4" :fill="fill(p.kind)" stroke="rgba(0,0,0,.45)" stroke-width="2" />
            <text :x="sizeOf(p.kind).w / 2" :y="sizeOf(p.kind).h / 2 + 7" text-anchor="middle" class="sym" :fill="ink(p.kind)">{{ isNeg(p.kind) ? '−' : '' }}{{ sym(p.kind) }}</text>
          </g>
        </svg>
        <div class="tray" data-trash role="group" :aria-label="t('widgets.algebra.tray')" :style="{ top: TRAY_Y + 'px', height: H - TRAY_Y + 'px' }">
          <button v-for="[kind, x] in TRAY" :key="kind" class="tray-item" :style="{ left: x + 'px', top: (H - TRAY_Y - sizeOf(kind).h) / 2 + 'px' }" :aria-label="label(kind)"
            @pointerdown="pieces.fromTray($event, kind)" @keydown.enter.prevent="addNear(kind)" @keydown.space.prevent="addNear(kind)">
            <svg :width="sizeOf(kind).w" :height="sizeOf(kind).h"><rect :width="sizeOf(kind).w" :height="sizeOf(kind).h" rx="4" :fill="fill(kind)" stroke="rgba(0,0,0,.45)" stroke-width="2" /><text :x="sizeOf(kind).w / 2" :y="sizeOf(kind).h / 2 + 7" text-anchor="middle" class="sym" :fill="ink(kind)">{{ isNeg(kind) ? '−' : '' }}{{ sym(kind) }}</text></svg>
          </button>
        </div>
        <svg v-if="drag" class="ghost" :width="sizeOf(drag.kind).w" :height="sizeOf(drag.kind).h" :style="{ left: drag.x + 'px', top: drag.y + 'px' }">
          <rect :width="sizeOf(drag.kind).w" :height="sizeOf(drag.kind).h" rx="4" :fill="fill(drag.kind)" stroke="rgba(0,0,0,.45)" stroke-width="2" />
        </svg>
      </FitStage>
    </div>
    <div class="w-muted help">{{ t('widgets.algebra.help') }}</div>
  </div>
</template>

<style scoped>
.al { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn { font-size: clamp(10px, 2.9cqmin, 17px); }
.expr { flex: 1 1 8em; font: 800 clamp(14px, 5.2cqmin, 36px)/1.1 var(--font-head); color: var(--ink); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.9cqmin, 17px)/1 var(--font); color: var(--muted); }
.stage { flex: 1 1 0; min-height: 0; border: 1px solid var(--line); border-radius: 1.2cqmin; overflow: hidden; }
.mat { position: absolute; left: 0; top: 0; }
.eq { font: 800 40px var(--font-head); fill: #131722; }
.piece { cursor: grab; }
.piece.lifted { opacity: .25; }
.sym { font: 800 20px var(--font-head); pointer-events: none; }
.tray { position: absolute; left: 0; width: 1000px; background: #EEF0F4; border-top: 2px dashed #C4CAD6; }
.tray-item { position: absolute; padding: 0; border: none; background: none; cursor: grab; line-height: 0; }
.tray-item:focus-visible { outline: 3px solid var(--signal); outline-offset: 3px; }
.ghost { position: absolute; pointer-events: none; filter: drop-shadow(0 6px 10px rgba(0,0,0,.25)); }
.help { flex: none; font-size: clamp(9px, 2.6cqmin, 15px); }
</style>
