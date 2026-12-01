<script setup>
// Draw: a drawing pad for working things out. Works with a finger, a pen or a mouse. Strokes are
// saved (in proportions of the pad, so they stay in place when the widget is resized). Undo removes
// the last stroke. The circle tool works like a compass: press at the centre and drag out the radius.
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { strokes: [] }, { wait: 300 });
const canvas = ref(null);
const colour = ref('#111111');
const size = ref(4);
const erasing = ref(false);
const circling = ref(false); // the compass
const COLOURS = ['#111111', '#2B5CE6', '#DF2F4A', '#12A05A', '#E0A106', '#8A3FE0'];
let ctx = null, current = null, ro = null;

function fit() {
  const c = canvas.value;
  if (!c) return;
  c.width = c.offsetWidth * 2;   // layout size (the board's own scaling doesn't matter), drawn at 2x for sharpness
  c.height = c.offsetHeight * 2;
  redraw();
}
function drawStroke(st) {
  const c = canvas.value;
  if (st.circle) { // [cx, cy] in proportions, r in widths, so it stays round when resized
    const [cx, cy, r] = st.circle;
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = st.c;
    ctx.lineWidth = st.w * (c.width / 400);
    ctx.beginPath();
    ctx.arc(cx * c.width, cy * c.height, Math.max(0.5, r * c.width), 0, Math.PI * 2);
    ctx.stroke();
    if (st === current) { // the compass arm while drawing
      ctx.save();
      ctx.setLineDash([c.width / 100, c.width / 120]);
      ctx.lineWidth = c.width / 400;
      ctx.beginPath();
      ctx.moveTo(cx * c.width, cy * c.height);
      ctx.lineTo(st.at[0] * c.width, st.at[1] * c.height);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }
  if (!st.pts || !st.pts.length) return;
  ctx.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
  ctx.strokeStyle = st.c;
  ctx.lineWidth = st.w * (c.width / 400);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  st.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * c.width, y * c.height) : ctx.moveTo(x * c.width, y * c.height)));
  if (st.pts.length === 1) ctx.lineTo(st.pts[0][0] * c.width + 0.1, st.pts[0][1] * c.height);
  ctx.stroke();
}
function redraw() {
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.value.width, canvas.value.height);
  for (const st of s.strokes) drawStroke(st);
  if (current) drawStroke(current);
}
function point(e) {
  const r = canvas.value.getBoundingClientRect(); // screen size (after the board's scaling)
  return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
}
function down(e) {
  canvas.value.setPointerCapture(e.pointerId);
  const p = point(e);
  current = circling.value
    ? { c: colour.value, w: size.value, circle: [p[0], p[1], 0], at: p }
    : { c: colour.value, w: erasing.value ? size.value * 4 : size.value, erase: erasing.value, pts: [p] };
  redraw();
}
function move(e) {
  if (!current) return;
  const p = point(e);
  if (current.circle) {
    const c = canvas.value, [cx, cy] = current.circle;
    current.circle = [cx, cy, Math.hypot((p[0] - cx) * c.width, (p[1] - cy) * c.height) / c.width];
    current.at = p;
  } else current.pts.push(p);
  redraw();
}
const r3 = (n) => Math.round(n * 1000) / 1000;
function up() {
  if (!current) return;
  const st = current.circle
    ? { c: current.c, w: current.w, circle: current.circle.map(r3) }
    : { ...current, pts: current.pts.map(([x, y]) => [r3(x), r3(y)]) };
  current = null;
  if (st.circle && st.circle[2] < 0.005) { redraw(); return; } // a tap, not a circle
  s.strokes = [...s.strokes, st].slice(-400);
}
function undo() { s.strokes = s.strokes.slice(0, -1); }
function clear() { s.strokes = []; }
onMounted(() => { ctx = canvas.value.getContext('2d'); ro = new ResizeObserver(fit); ro.observe(canvas.value); fit(); });
onUnmounted(() => ro && ro.disconnect());
watch(() => s.strokes, redraw, { deep: true });
</script>

<template>
  <div class="draw">
    <div class="bar">
      <button v-for="c in COLOURS" :key="c" class="sw" :class="{ on: !erasing && colour === c }" :aria-pressed="!erasing && colour === c" :style="{ background: c }" :aria-label="t('widgets.draw.penColour', { c })" @click="colour = c; erasing = false"></button>
      <select v-model.number="size" class="w-input" :aria-label="t('widgets.draw.size')"><option :value="2">{{ t('widgets.draw.thin') }}</option><option :value="4">{{ t('widgets.draw.medium') }}</option><option :value="9">{{ t('widgets.draw.thick') }}</option></select>
      <button class="w-btn" :class="{ primary: circling }" :aria-pressed="circling" @click="circling = !circling; erasing = false">◯ {{ t('widgets.draw.circle') }}</button>
      <button class="w-btn" :class="{ primary: erasing }" @click="erasing = !erasing; circling = false">{{ t('widgets.draw.eraser') }}</button>
      <button class="w-btn" :disabled="!s.strokes.length" @click="undo">{{ t('widgets.common.undo') }}</button>
      <button class="w-btn" :disabled="!s.strokes.length" @click="clear">{{ t('widgets.common.clear') }}</button>
    </div>
    <canvas ref="canvas" class="pad" :aria-label="t('widgets.draw.pad')" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up"></canvas>
  </div>
</template>

<style scoped>
.draw { width: 100%; height: 100%; display: flex; flex-direction: column; }
.bar { display: flex; align-items: center; gap: 1.2cqmin; padding: 1.5cqmin 2cqmin; flex-wrap: wrap; border-bottom: 1px solid var(--line); }
.sw { width: max(18px, 6cqmin); aspect-ratio: 1; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 0 1px var(--line-strong); }
.sw.on { box-shadow: 0 0 0 3px var(--signal); }
.pad { flex: 1; width: 100%; min-height: 0; touch-action: none; cursor: crosshair; background: #fff; }
</style>
