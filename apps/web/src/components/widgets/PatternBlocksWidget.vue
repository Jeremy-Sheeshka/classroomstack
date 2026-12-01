<script setup>
// Pattern blocks: hexagons, trapezoids, rhombuses, triangles and squares to build with. Drag shapes
// out of the tray; double-tap one to turn it by 30°; drag it back to the tray to put it away.
import { ref } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import FitStage from '../../kit/FitStage.vue';
import { usePieces } from '../../kit/pieces.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const W = 1000, H = 640, TRAY_Y = 500;
// Side length 60. Points are drawn inside each shape's box (w x h).
const SHAPES = {
  hexagon: { fill: '#F2C230', w: 120, h: 104, pts: '30,0 90,0 120,52 90,104 30,104 0,52' },
  trapezoid: { fill: '#D9363E', w: 120, h: 52, pts: '30,0 90,0 120,52 0,52' },
  rhombus: { fill: '#2B5CE6', w: 90, h: 52, pts: '30,0 90,0 60,52 0,52' },
  triangle: { fill: '#12A05A', w: 60, h: 52, pts: '30,0 60,52 0,52' },
  square: { fill: '#E8611B', w: 60, h: 60, pts: '0,0 60,0 60,60 0,60' },
  thin: { fill: '#D9C29A', w: 112, h: 30, pts: '0,0 60,0 112,30 52,30' },
};
const KINDS = Object.keys(SHAPES);
const TRAY_X = { hexagon: 60, trapezoid: 230, rhombus: 400, triangle: 540, square: 650, thin: 770 };

const s = useWidgetState(props, { pieces: [] });
const stage = ref(null);
const sizeOf = (k) => SHAPES[k];
function place(p) {
  const { w, h } = SHAPES[p.kind];
  return { ...p, x: Math.max(0, Math.min(W - w, p.x)), y: Math.max(0, Math.min(TRAY_Y - h, p.y)) };
}
function addNear(kind) {
  const n = s.pieces.length;
  pieces.set([...s.pieces, pieces.add(kind, 60 + (n % 10) * 80, 40 + Math.floor(n / 10) % 5 * 80)]);
}
function turn(p) { if (p) pieces.set(s.pieces.map((x) => (x.id === p.id ? { ...x, r: ((x.r || 0) + 30) % 360 } : x))); }
const pieces = usePieces(s, stage, { size: sizeOf, place, onTap: addNear, onDouble: turn });
const drag = pieces.drag;
const rotate = (p) => `rotate(${p.r || 0} ${SHAPES[p.kind].w / 2} ${SHAPES[p.kind].h / 2})`;
</script>

<template>
  <div class="pb">
    <div class="bar">
      <span class="w-muted help">{{ t('widgets.patternBlocks.help') }}</span>
      <button class="w-btn" :disabled="!pieces.canUndo.value" @click="pieces.undo()">{{ t('widgets.common.undo') }}</button>
      <button class="w-btn" :disabled="!s.pieces.length" @click="pieces.set([])">{{ t('widgets.common.clear') }}</button>
    </div>
    <div class="stage">
      <FitStage ref="stage" :width="W" :height="H">
        <svg :width="W" :height="TRAY_Y" class="mat" role="img" :aria-label="t('widgets.patternBlocks.mat')">
          <defs><pattern id="pb-dots" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="15" cy="15" r="1.5" fill="#D5D9E2" /></pattern></defs>
          <rect :width="W" :height="TRAY_Y" fill="#FCFCFA" />
          <rect :width="W" :height="TRAY_Y" fill="url(#pb-dots)" />
          <g v-for="p in s.pieces" :key="p.id" :transform="`translate(${p.x} ${p.y})`" class="piece" :class="{ lifted: drag && drag.id === p.id }" @pointerdown="pieces.pick($event, p)">
            <polygon :points="SHAPES[p.kind].pts" :fill="SHAPES[p.kind].fill" stroke="rgba(0,0,0,.45)" stroke-width="2" stroke-linejoin="round" :transform="rotate(p)" />
          </g>
        </svg>
        <div class="tray" data-trash role="group" :aria-label="t('widgets.patternBlocks.tray')" :style="{ top: TRAY_Y + 'px', height: H - TRAY_Y + 'px' }">
          <button v-for="k in KINDS" :key="k" class="tray-item" :style="{ left: TRAY_X[k] + 'px', top: (H - TRAY_Y - SHAPES[k].h) / 2 + 'px' }"
            :aria-label="t('widgets.patternBlocks.add', { name: t('widgets.patternBlocks.names.' + k) })"
            @pointerdown="pieces.fromTray($event, k)" @keydown.enter.prevent="addNear(k)" @keydown.space.prevent="addNear(k)">
            <svg :width="SHAPES[k].w" :height="SHAPES[k].h"><polygon :points="SHAPES[k].pts" :fill="SHAPES[k].fill" stroke="rgba(0,0,0,.45)" stroke-width="2" stroke-linejoin="round" /></svg>
          </button>
        </div>
        <svg v-if="drag" class="ghost" :width="SHAPES[drag.kind].w" :height="SHAPES[drag.kind].h" :style="{ left: drag.x + 'px', top: drag.y + 'px', overflow: 'visible' }">
          <polygon :points="SHAPES[drag.kind].pts" :fill="SHAPES[drag.kind].fill" stroke="rgba(0,0,0,.45)" stroke-width="2" :transform="drag.id ? rotate(s.pieces.find((p) => p.id === drag.id) || drag) : null" />
        </svg>
      </FitStage>
    </div>
  </div>
</template>

<style scoped>
.pb { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn { font-size: clamp(10px, 3.2cqmin, 18px); }
.help { flex: 1 1 14em; font-size: clamp(9px, 3cqmin, 16px); }
.stage { flex: 1; min-height: 0; border: 1px solid var(--line); border-radius: 1.2cqmin; overflow: hidden; }
.mat { position: absolute; left: 0; top: 0; }
.piece { cursor: grab; }
.piece.lifted { opacity: .25; }
.tray { position: absolute; left: 0; width: 1000px; background: #EEF0F4; border-top: 2px dashed #C4CAD6; }
.tray-item { position: absolute; padding: 0; border: none; background: none; cursor: grab; line-height: 0; }
.tray-item:focus-visible { outline: 3px solid var(--signal); outline-offset: 3px; }
.ghost { position: absolute; pointer-events: none; filter: drop-shadow(0 6px 10px rgba(0,0,0,.25)); }
</style>
