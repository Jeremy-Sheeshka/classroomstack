<script setup>
// PDF: a PDF from the Library a page at a time, fitted to the widget and drawn sharp at the
// projector's resolution; zoom in for small print. pdf.js draws it in the browser: the file never
// leaves the computer. The board's pen writes on the page: that ink is kept here, page by page, as
// shares of the page's width, so it stays on the same words at any size or zoom.
import { ref, computed, inject, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { pickFile } from '../../data/ui.js';
import { repo } from '../../data/repo.js';
import { fileBytes, reconnect } from '../../data/library.js';
import { t } from '../../kit/i18n.js';
import { MARKER_ALPHA, MOST_STROKES, cleanStroke, onInk, strokePath, touches } from '../../kit/ink.js';

const props = defineProps({ widget: Object });
const classFacing = inject('classFacing', false);
const boardScale = inject('boardScale', ref(1));
const s = useWidgetState(props, { fileId: null, page: 1, zoom: 1, ink: {} });
const wrap = ref(null);
const canvas = ref(null);
const state = ref('idle'); // idle | loading | ready | reconnect | missing | error
const pages = ref(0);
const pageSize = ref({ w: 0, h: 0 }); // the page as drawn, in board pixels
let pdf = null, rootId = null, task = null, ro = null;
let version = 0, drawing = 0;

async function load() {
  const request = ++version;
  drawing++;
  task?.cancel();
  if (pdf) { pdf.destroy(); pdf = null; }
  if (!s.fileId) { state.value = 'idle'; return; }
  state.value = 'loading';
  try {
    const doc = await repo.files.get(s.fileId);
    if (request !== version) return;
    if (!doc) { state.value = 'missing'; return; }
    const bytes = await fileBytes(doc);
    const { openPdf } = await import('../../kit/pdf.js'); // pdf.js loads only when a PDF is shown
    const opened = await openPdf(bytes);
    if (request !== version) { opened.destroy(); return; }
    pdf = opened;
    pages.value = pdf.numPages;
    state.value = 'ready';
    await nextTick();
    render();
  } catch (e) {
    if (request !== version) return;
    if (e.name === 'ReconnectNeeded') { rootId = e.rootId; state.value = 'reconnect'; }
    else { console.error('[classroomstack] pdf', e); state.value = 'error'; }
  }
}
async function render() {
  if (!pdf || !canvas.value || !wrap.value) return;
  const current = ++drawing;
  const n = Math.min(Math.max(1, s.page), pages.value);
  try {
    const page = await pdf.getPage(n);
    if (current !== drawing) return;
    const base = page.getViewport({ scale: 1 });
    const fit = Math.min(wrap.value.clientWidth / base.width, wrap.value.clientHeight / base.height) * s.zoom;
    const board = wrap.value.getBoundingClientRect().width / wrap.value.clientWidth || 1;
    const vp = page.getViewport({ scale: fit * board * (window.devicePixelRatio || 1) });
    task?.cancel();
    const c = canvas.value;
    c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    pageSize.value = { w: Math.floor(base.width * fit), h: Math.floor(base.height * fit) };
    task = page.render({ canvas: c, viewport: vp });
    await task.promise;
  } catch (e) {
    if (current !== drawing || e.name === 'RenderingCancelledException') return;
    console.error('[classroomstack] PDF page', e);
    state.value = 'error';
  }
}
watch(() => s.fileId, () => { s.page = 1; s.zoom = 1; s.ink = {}; load(); });
watch([() => s.page, () => s.zoom, boardScale], () => render(), { flush: 'post' });
let offInk = null;
onMounted(() => { load(); ro = new ResizeObserver(() => render()); ro.observe(wrap.value); offInk = onInk(props.widget.id, inkFromPen); });
onUnmounted(() => { version++; drawing++; ro?.disconnect(); task?.cancel(); pdf?.destroy(); offInk?.(); });

// ---- ink from the board's pen, page by page
const inkOn = (n) => (s.ink && Array.isArray(s.ink[n]) ? s.ink[n] : []);
const pageInk = computed(() => inkOn(s.page).map(cleanStroke).filter(Boolean));
function setInk(n, list) {
  const next = { ...(s.ink || {}) };
  if (list.length) next[n] = list.slice(-MOST_STROKES); else delete next[n];
  s.ink = next;
}
function inkFromPen(m) {
  const n = m.page || s.page, list = inkOn(n);
  if (m.op === 'add') { const stroke = cleanStroke(m.stroke); if (stroke) setInk(n, [...list, stroke]); }
  else if (m.op === 'remove') setInk(n, list.filter((x) => x.id !== m.id));
  else if (m.op === 'restore') setInk(n, [...list, ...(m.strokes || []).map(cleanStroke).filter(Boolean)]);
  else if (m.op === 'erase') {
    const gone = list.filter((x) => cleanStroke(x) && touches(cleanStroke(x), m.x, m.y, m.r));
    if (!gone.length) return;
    m.removed?.push(...gone);
    setInk(n, list.filter((x) => !gone.includes(x)));
  } else if (m.op === 'clear') {
    const shown = inkOn(s.page);
    if (m.out) Object.assign(m.out, { page: s.page, strokes: shown });
    if (shown.length) setInk(s.page, []);
  }
}
function clearPageInk() { if (window.confirm(t('widgets.media.clearInkConfirm'))) setInk(s.page, []); }

async function choose() { const doc = await pickFile({ kinds: ['pdf'], title: t('widgets.media.choosePdf'), folder: '/PDFs' }); if (doc) s.fileId = doc.id; }
async function doReconnect() { if (await reconnect(rootId)) load(); }
const go = (d) => { s.page = Math.min(Math.max(1, s.page + d), pages.value); };
const zoomBy = (d) => { s.zoom = Math.min(4, Math.max(1, Math.round((s.zoom + d) * 100) / 100)); };
</script>

<template>
  <div class="pdfw">
    <div ref="wrap" class="sheet" :class="{ zoomed: s.zoom > 1 }">
      <div v-show="state === 'ready'" class="page-box" :style="{ width: pageSize.w + 'px', height: pageSize.h + 'px' }" :data-ink-widget="widget.id" :data-ink-page="s.page">
        <canvas ref="canvas" class="page" :aria-label="t('widgets.media.page', { n: s.page, total: pages })" role="img"></canvas>
        <svg v-if="pageInk.length && pageSize.w" class="ink" :viewBox="'0 0 1 ' + pageSize.h / pageSize.w" preserveAspectRatio="none" aria-hidden="true">
          <path v-for="st in pageInk" :key="st.id" :d="strokePath(st.points)" :stroke="st.color" :stroke-width="st.width" :stroke-opacity="st.tool === 'marker' ? MARKER_ALPHA : 1" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
      <div v-if="state !== 'ready'" class="w-fill msg">
        <span v-if="classFacing && state !== 'loading'" class="w-muted">{{ t('widgets.media.unavailable') }}</span>
        <template v-else-if="state === 'idle'"><button class="w-btn primary" @click="choose">{{ t('widgets.media.choosePdf') }}</button></template>
        <span v-else-if="state === 'loading'" class="w-muted">{{ t('widgets.media.opening') }}</span>
        <template v-else-if="state === 'reconnect'"><span class="w-muted">{{ t('widgets.media.reconnectHelp') }}</span><button class="w-btn primary" @click="doReconnect">{{ t('widgets.media.reconnect') }}</button></template>
        <template v-else><span class="w-muted">{{ t(state === 'missing' ? 'widgets.media.missing' : 'widgets.media.error') }}</span><button class="w-btn" @click="choose">{{ t('widgets.media.choosePdf') }}</button></template>
      </div>
    </div>
    <div v-if="state === 'ready'" class="bar">
      <button class="w-btn round" :aria-label="t('widgets.media.previousPage')" :disabled="s.page <= 1" @click="go(-1)">‹</button>
      <span class="w-muted pg">{{ t('widgets.media.page', { n: s.page, total: pages }) }}</span>
      <button class="w-btn round" :aria-label="t('widgets.media.nextPage')" :disabled="s.page >= pages" @click="go(1)">›</button>
      <span class="gap"></span>
      <button class="w-btn round" :aria-label="t('widgets.media.zoomOut')" :disabled="s.zoom <= 1" @click="zoomBy(-0.25)">−</button>
      <button class="w-btn round" :aria-label="t('widgets.media.zoomIn')" :disabled="s.zoom >= 4" @click="zoomBy(0.25)">+</button>
      <button v-if="s.zoom > 1" class="w-btn" @click="s.zoom = 1">{{ t('widgets.media.fit') }}</button>
      <button v-if="!classFacing && pageInk.length" class="w-btn" :aria-label="t('widgets.media.clearInkLabel')" @click="clearPageInk">{{ t('widgets.media.clearInk') }}</button>
      <button v-if="!classFacing" class="w-btn" @click="choose">{{ t('widgets.media.change') }}</button>
    </div>
  </div>
</template>

<style scoped>
.pdfw { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.2cqmin; }
.sheet { flex: 1; min-height: 0; overflow: hidden; display: grid; place-items: center; background: #E9ECF1; border-radius: 1cqmin; }
.sheet.zoomed { overflow: auto; place-items: start center; }
.page-box { position: relative; flex: none; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,.18); }
.page { display: block; width: 100%; height: 100%; }
.ink { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.msg { position: relative; }
.bar { display: flex; align-items: center; gap: 1.2cqmin; flex: none; justify-content: center; }
.bar .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
.pg { font-size: clamp(10px, 3.4cqmin, 18px); }
.gap { width: 2cqmin; }
</style>
