<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { saveWidgetData } from '../../data/widgetData.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const size = ref(16);
const grid = ref([]);
const tool = ref('pencil');
const currentColor = ref('#15161F');
const symmetry = ref('off');
const history = ref([]);
const redoStack = ref([]);
const drawing = ref(false);
const canvas = ref(null);

const palette = ['#15161F', '#FFFFFF', '#DF2F4A', '#FF642E', '#FFCB00', '#00C875', '#0073EA', '#4338EE', '#A358DF', '#FF5AC4', '#FFD9C9', '#C9F1DC', '#E3DBFB', '#FCEFC9'];

function idx(x, y) { return y * size.value + x; }
function resetGrid() { grid.value = new Array(size.value * size.value).fill(null); }
function setPixel(x, y, c) { if (x >= 0 && y >= 0 && x < size.value && y < size.value) grid.value[idx(x, y)] = c; }
function getPixel(x, y) { return (x >= 0 && y >= 0 && x < size.value && y < size.value) ? grid.value[idx(x, y)] : null; }

function render() {
  const c = canvas.value;
  if (!c) return;
  const s = c.width / size.value;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  for (let y = 0; y < size.value; y++) {
    for (let x = 0; x < size.value; x++) {
      const col = grid.value[idx(x, y)];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x * s, y * s, s, s); }
    }
  }
  // subtle grid lines
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= size.value; i++) {
    ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, c.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(c.width, i * s); ctx.stroke();
  }
}

function pos(e) {
  const rect = canvas.value.getBoundingClientRect();
  const cssPerPixel = rect.width / size.value;
  return { x: Math.floor((e.clientX - rect.left) / cssPerPixel), y: Math.floor((e.clientY - rect.top) / cssPerPixel) };
}
function mirrorPoints(x, y) {
  const pts = [{ x, y }];
  if (symmetry.value === 'h' || symmetry.value === 'both') pts.push({ x: size.value - 1 - x, y });
  if (symmetry.value === 'v' || symmetry.value === 'both') pts.push({ x, y: size.value - 1 - y });
  if (symmetry.value === 'both') pts.push({ x: size.value - 1 - x, y: size.value - 1 - y });
  return pts;
}
function applyTool(x, y) {
  if (tool.value === 'pencil' || tool.value === 'eraser') {
    const c = tool.value === 'pencil' ? currentColor.value : null;
    for (const p of mirrorPoints(x, y)) setPixel(p.x, p.y, c);
  }
  else if (tool.value === 'eyedropper') { const c = getPixel(x, y); if (c) currentColor.value = c; }
  else if (tool.value === 'fill') floodFill(x, y, getPixel(x, y), currentColor.value);
  render();
}
function exportPNG() {
  const scale = 32;
  const c = document.createElement('canvas');
  c.width = size.value * scale; c.height = size.value * scale;
  const ctx = c.getContext('2d');
  for (let y = 0; y < size.value; y++) {
    for (let x = 0; x < size.value; x++) {
      const col = grid.value[idx(x, y)];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x * scale, y * scale, scale, scale); }
    }
  }
  c.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pixel-art.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
}
function floodFill(x, y, target, replacement) {
  if (target === replacement) return;
  const stack = [{ x, y }];
  const seen = new Set();
  while (stack.length) {
    const p = stack.pop();
    const k = p.x + ',' + p.y;
    if (p.x < 0 || p.y < 0 || p.x >= size.value || p.y >= size.value || seen.has(k)) continue;
    seen.add(k);
    if (grid.value[idx(p.x, p.y)] !== target) continue;
    grid.value[idx(p.x, p.y)] = replacement;
    stack.push({ x: p.x + 1, y: p.y }, { x: p.x - 1, y: p.y }, { x: p.x, y: p.y + 1 }, { x: p.x, y: p.y - 1 });
  }
}

function onDown(e) {
  if (tool.value === 'eyedropper') { applyTool(pos(e).x, pos(e).y); return; }
  history.value.push(grid.value.slice());
  redoStack.value = [];
  drawing.value = true;
  applyTool(pos(e).x, pos(e).y);
}
function onMove(e) { if (drawing.value && tool.value !== 'eyedropper') applyTool(pos(e).x, pos(e).y); }
function onUp() { if (drawing.value) { drawing.value = false; persist(); } }
function undo() {
  if (!history.value.length) return;
  redoStack.value.push(grid.value.slice());
  grid.value = history.value.pop();
  render(); persist();
}
function redo() {
  if (!redoStack.value.length) return;
  history.value.push(grid.value.slice());
  grid.value = redoStack.value.pop();
  render(); persist();
}
function clearAll() { history.value.push(grid.value.slice()); redoStack.value = []; resetGrid(); render(); persist(); }
function changeSize(n) { size.value = n; resetGrid(); history.value = []; redoStack.value = []; persist(); render(); }
function persist() {
  if (props.widget && props.widget.data) saveWidgetData(props.widget, { grid: grid.value.slice(), size: size.value, palette });
}
function load() {
  const d = props.widget && props.widget.data;
  if (d && d.size) size.value = d.size;
  resetGrid();
  if (d && Array.isArray(d.grid) && d.grid.length === size.value * size.value) grid.value = d.grid.slice();
  history.value = []; redoStack.value = [];
}
onMounted(() => { load(); const c = canvas.value; c.width = size.value * 16; c.height = size.value * 16; render(); });
onUnmounted(() => {});
const PX_TOOLS = [{ id: 'pencil', label: t('widgets.pixel.pencil') }, { id: 'eraser', label: t('widgets.pixel.erase') }, { id: 'fill', label: t('widgets.pixel.fill') }, { id: 'eyedropper', label: t('widgets.pixel.pick') }];
</script>

<template>
  <div class="px">
    <div class="px-tools" role="toolbar" :aria-label="t('widgets.pixel.tools')">
      <button v-for="pt in PX_TOOLS" :key="pt.id" class="w-btn opt" :class="{ on: tool === pt.id }" :aria-pressed="tool === pt.id" @click="tool = pt.id">{{ pt.label }}</button>
      <span class="sep" aria-hidden="true"></span>
      <button class="w-btn" @click="undo">{{ t('widgets.common.undo') }}</button>
      <button class="w-btn" @click="redo">{{ t('widgets.common.redo') }}</button>
      <button class="w-btn" @click="clearAll">{{ t('widgets.common.clear') }}</button>
    </div>
    <div class="px-tools">
      <select class="w-input" :value="size" :aria-label="t('widgets.pixel.size')" @change="changeSize(Number($event.target.value))"><option :value="8">8 × 8</option><option :value="16">16 × 16</option><option :value="32">32 × 32</option></select>
      <select v-model="symmetry" class="w-input" :aria-label="t('widgets.pixel.mirror')"><option value="off">{{ t('widgets.pixel.mirrors.off') }}</option><option value="h">{{ t('widgets.pixel.mirrors.h') }}</option><option value="v">{{ t('widgets.pixel.mirrors.v') }}</option><option value="both">{{ t('widgets.pixel.mirrors.both') }}</option></select>
      <button class="w-btn" @click="exportPNG">{{ t('widgets.pixel.save') }}</button>
    </div>
    <div class="px-tools" role="group" :aria-label="t('widgets.pixel.colours')">
      <button v-for="c in palette" :key="c" class="px-swatch" :class="{ on: currentColor === c }" :style="{ background: c }" :aria-label="t('widgets.pixel.colour', { c })" :aria-pressed="currentColor === c" @click="currentColor = c"></button>
      <input type="color" class="px-swatch custom" :value="currentColor" :aria-label="t('widgets.pixel.anyColour')" @input="currentColor = $event.target.value">
    </div>
    <canvas ref="canvas" class="grid" :aria-label="t('widgets.pixel.grid')" @pointerdown.prevent="(e) => { canvas.setPointerCapture(e.pointerId); onDown(e); }" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp"></canvas>
  </div>
</template>

<style scoped>
.px { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 2.4cqmin; }
.px-tools { display: flex; flex-wrap: wrap; gap: 1.2cqmin; align-items: center; flex: none; }
.px .w-btn, .px .w-input { font-size: clamp(10px, 3.6cqmin, 20px); min-height: 2em; padding: .35em .7em; }
.opt.on { background: var(--signal); border-color: var(--signal); color: #fff; }
.sep { width: 1.4cqmin; }
.px-swatch { width: clamp(18px, 6.4cqmin, 44px); aspect-ratio: 1; padding: 0; border-radius: .3em; border: 1px solid var(--line-strong); cursor: pointer; }
.px-swatch.on { outline: 3px solid var(--signal); outline-offset: 1px; }
.px-swatch.custom { background: none; }
.grid { flex: 1; min-height: 0; height: 100%; width: auto; max-width: 100%; aspect-ratio: 1; align-self: center; image-rendering: pixelated; border: 1px solid var(--line); border-radius: 8px; background: #fff; touch-action: none; }
</style>
