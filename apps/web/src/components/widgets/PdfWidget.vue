<script setup>
// PDF: a PDF from the Library a page at a time, fitted to the widget and drawn sharp at the
// projector's resolution; zoom in for small print. pdf.js draws it in the browser: the file never
// leaves the computer.
import { ref, inject, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { pickFile } from '../../data/ui.js';
import { repo } from '../../data/repo.js';
import { fileBytes, reconnect } from '../../data/library.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const classFacing = inject('classFacing', false);
const boardScale = inject('boardScale', ref(1));
const s = useWidgetState(props, { fileId: null, page: 1, zoom: 1 });
const wrap = ref(null);
const canvas = ref(null);
const state = ref('idle'); // idle | loading | ready | reconnect | missing | error
const pages = ref(0);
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
    c.style.width = Math.floor(base.width * fit) + 'px';
    c.style.height = Math.floor(base.height * fit) + 'px';
    task = page.render({ canvas: c, viewport: vp });
    await task.promise;
  } catch (e) {
    if (current !== drawing || e.name === 'RenderingCancelledException') return;
    console.error('[classroomstack] PDF page', e);
    state.value = 'error';
  }
}
watch(() => s.fileId, () => { s.page = 1; s.zoom = 1; load(); });
watch([() => s.page, () => s.zoom, boardScale], () => render(), { flush: 'post' });
onMounted(() => { load(); ro = new ResizeObserver(() => render()); ro.observe(wrap.value); });
onUnmounted(() => { version++; drawing++; ro?.disconnect(); task?.cancel(); pdf?.destroy(); });

async function choose() { const doc = await pickFile({ kinds: ['pdf'], title: t('widgets.media.choosePdf'), folder: '/PDFs' }); if (doc) s.fileId = doc.id; }
async function doReconnect() { if (await reconnect(rootId)) load(); }
const go = (d) => { s.page = Math.min(Math.max(1, s.page + d), pages.value); };
const zoomBy = (d) => { s.zoom = Math.min(4, Math.max(1, Math.round((s.zoom + d) * 100) / 100)); };
</script>

<template>
  <div class="pdfw">
    <div ref="wrap" class="sheet" :class="{ zoomed: s.zoom > 1 }">
      <canvas v-show="state === 'ready'" ref="canvas" class="page" :aria-label="t('widgets.media.page', { n: s.page, total: pages })" role="img"></canvas>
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
      <button v-if="!classFacing" class="w-btn" @click="choose">{{ t('widgets.media.change') }}</button>
    </div>
  </div>
</template>

<style scoped>
.pdfw { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.2cqmin; }
.sheet { flex: 1; min-height: 0; overflow: hidden; display: grid; place-items: center; background: #E9ECF1; border-radius: 1cqmin; }
.sheet.zoomed { overflow: auto; place-items: start center; }
.page { background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,.18); }
.msg { position: relative; }
.bar { display: flex; align-items: center; gap: 1.2cqmin; flex: none; justify-content: center; }
.bar .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
.pg { font-size: clamp(10px, 3.4cqmin, 18px); }
.gap { width: 2cqmin; }
</style>
