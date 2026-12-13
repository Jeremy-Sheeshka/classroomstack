<script setup>
import { ref, reactive, computed, watch, watchEffect, onMounted, onUnmounted, nextTick, toRef, provide } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import WidgetDock from './WidgetDock.vue';
import WidgetSettings from './WidgetSettings.vue';
import WidgetBoundary from './WidgetBoundary.vue';
import InlineEdit from './InlineEdit.vue';
import { WIDGET_BY_TYPE, componentFor } from '../widgets.js';
import { useBoard } from '../data/board.js';
import { linkName, rememberScreen, showOnScreen, widgetFor } from '../data/place.js';
import { repo } from '../data/repo.js';
import { act, actWithUndo, toast } from '../data/status.js';
import { whenSaved } from '../data/widgetData.js';
import { screenRect } from '../kit/stackBuilder.js';
import { BOARD, createRepo } from '@classroomstack/core';
import { pickFile, ui } from '../data/ui.js';
import { t, tx } from '../kit/i18n.js';
import { findKeys } from '../kit/keys.js';
import { useFile } from '../kit/fileUrl.js';
import { presenter, openProjector, showOnProjector, blackOut, closeProjector, shadeOnProjector, spotOnProjector, inkOnProjector } from '../data/presenter.js';
import { INK_COLOURS, PEN_WIDTH, MARKER_WIDTH, ERASER_RADIUS, inkId, thin, drawStroke, touches, toSpace, sendInk } from '../kit/ink.js';
import { account } from '../data/account.js';
import { addFiles, addLink } from '../data/library.js';
import { playSound } from '../kit/audio.js';
import { today } from '../kit/day.js';
import { clearestSpot } from '../kit/clearSpot.js';
import { defineAsyncComponent } from 'vue';
const ShareDialog = defineAsyncComponent(() => import('./ShareDialog.vue'));

const props = defineProps({
  stackId: String,
  presenting: { type: Boolean, default: false },
  projector: { type: Boolean, default: false }, // this window is a presenter-view projector
  focus: { type: Object, default: null }, // { screenId, widgetId } to jump to (from Quick find)
});
const emit = defineEmits(['back', 'present', 'exit-present', 'navigate', 'stats', 'teach']);

const board = useBoard(toRef(props, 'stackId'));
const { screens, currentScreenId, visibleWidgets } = board;
watch(() => board.currentScreen.value?.id, (id, previous) => {
  if (!id || props.projector) return;
  rememberScreen(props.stackId, id);
  const signedIn = account.status === 'signed-in';
  // Sessions remember their own place even without an account.
  const bookmark = signedIn || board.stack.value?.lessonId;
  if (!previous || bookmark) act(null, () => repo.stacks.markOpened(props.stackId, bookmark ? id : undefined));
});
// for tools that go to another screen of this stack (Link's "go to a screen")
provide('stackScreens', { screens, current: currentScreenId, go: (id) => { if (screens.value.some((x) => x.id === id)) currentScreenId.value = id; } });
provide('classFacing', computed(() => props.presenting || props.projector));
provide('projectorWindow', toRef(props, 'projector'));

// ---- fit the 1600x900 board to whatever screen this is (laptop, projector, smartboard)
const canvasEl = ref(null);
const fit = ref({ scale: 1, left: 0, top: 0 });
provide('boardScale', computed(() => fit.value.scale));
let ro = null;
function measure() {
  const el = canvasEl.value;
  if (!el) return;
  const pad = props.presenting ? 0 : 16;
  const cw = el.clientWidth - pad * 2;
  const ch = el.clientHeight - pad * 2;
  const scale = Math.max(0.2, Math.min(cw / BOARD.w, ch / BOARD.h));
  fit.value = { scale, left: pad + (cw - BOARD.w * scale) / 2, top: pad + (ch - BOARD.h * scale) / 2 };
}
onMounted(() => { ro = new ResizeObserver(() => { measure(); tabsEdges(); }); if (canvasEl.value) ro.observe(canvasEl.value); measure(); });
onUnmounted(() => ro && ro.disconnect());
watch(() => props.presenting, () => nextTick(measure));

// A picture background from the Library ({ kind: 'file', value: fileId }) needs its displayable URL.
const bgFile = useFile(() => (board.background.value && board.background.value.kind === 'file' ? board.background.value.value : null));
const boardStyle = computed(() => {
  const base = { width: BOARD.w + 'px', height: BOARD.h + 'px', transform: `translate(${fit.value.left}px, ${fit.value.top}px) scale(${fit.value.scale})` };
  const bg = board.background.value;
  const pic = bg && (bg.kind === 'file' ? bgFile.url.value : bg.kind === 'image' ? bg.value : null);
  if (pic) return { ...base, backgroundImage: `url("${pic}")`, backgroundSize: 'cover', backgroundPosition: 'center' };
  if (bg && (bg.kind === 'colour' || bg.kind === 'gradient')) return { ...base, background: bg.value };
  return base;
});

// ---- selection, settings
const selectedId = ref(null);
const settingsId = ref(null);
const settingsWidget = computed(() => board.widgets.value.find((w) => w.id === settingsId.value) || null);
// See-through tools (protractor, ruler) have no card behind them, so they can lie on a picture.
const isClear = (w) => !!(WIDGET_BY_TYPE[w.type] && WIDGET_BY_TYPE[w.type].clear);
const widgetTitle = (w) => (w.title && w.title.trim()) || (WIDGET_BY_TYPE[w.type] ? tx(WIDGET_BY_TYPE[w.type].name) : w.type);
// A Lock widget that is switched on freezes the screen: everything but the lock itself is covered.
const lockWidget = computed(() => visibleWidgets.value.find((w) => w.type === 'lock' && w.data && w.data.locked) || null);
const locked = computed(() => !!lockWidget.value);
const lockZIndex = (w) => (lockWidget.value && lockWidget.value.id === w.id ? 1000 : undefined);
const frozen = (w) => (locked.value && lockWidget.value.id !== w.id) || undefined; // no keyboard focus behind the lock either
// a tap anywhere else on a locked board shows where the lock is
const pointing = ref(false);
let pointTimer = null;
watch(locked, (on) => { ui.boardLocked = on; }, { immediate: true });
onUnmounted(() => { ui.boardLocked = false; clearTimeout(pointTimer); });
function pointToLock() { pointing.value = false; clearTimeout(pointTimer); requestAnimationFrame(() => { pointing.value = true; pointTimer = setTimeout(() => { pointing.value = false; }, 900); }); }

// ---- the widget toolbar (title, settings, duplicate, delete) floats above the hovered or selected
// widget, outside the scaled board: the same size at any zoom, and it never covers the widget.
const hoverId = ref(null);
let hoverTimer = null;
function hoverOn(w) { clearTimeout(hoverTimer); hoverId.value = w.id; }
function hoverKeep() { clearTimeout(hoverTimer); }
function removeFromToolbar(w) { hoverId.value = null; board.removeWidget(w); } // w is read before the toolbar goes away
function hoverOff() { clearTimeout(hoverTimer); hoverTimer = setTimeout(() => { hoverId.value = null; }, 250); }
onUnmounted(() => clearTimeout(hoverTimer));
// The toolbar's own width, measured, so it's kept whole on the board beside a widget at the right edge
// (a long name or more buttons make it wider than any fixed guess).
const toolbarEl = ref(null);
const toolbarW = ref(320);
const chrome = computed(() => {
  if (props.presenting || locked.value || !canvasEl.value) return null; // stays up while dragging: its handle holds the pointer
  const id = hoverId.value || selectedId.value;
  const w = id && visibleWidgets.value.find((x) => x.id === id);
  if (!w) return null;
  const { scale, left, top } = fit.value;
  const x = left + w.x * scale;
  const y = canvasEl.value.offsetTop + top + w.y * scale - 44; // just above the widget's top edge
  const maxX = canvasEl.value.clientWidth - toolbarW.value - 8;
  return { w, style: { left: Math.max(8, Math.min(x, maxX)) + 'px', top: Math.max(4, y) + 'px' } };
});
watch(chrome, () => nextTick(() => { if (toolbarEl.value) toolbarW.value = toolbarEl.value.offsetWidth; }));

// ---- jump to a screen or widget (Quick find), and actions Quick find can run on this stack
watch(() => props.focus, (f) => {
  if (!f) return;
  if (f.screenId) currentScreenId.value = f.screenId;
  if (f.widgetId) selectedId.value = f.widgetId;
}, { immediate: true });
async function addFromFind(type, opts = {}) {
  if (locked.value) { toast(t('stack.locked')); return; }
  const w = await board.addWidget(type, opts);
  if (w) selectedId.value = w.id;
}
defineExpose({
  addTool: (type) => addFromFind(type),
  addFile: (it) => (it.fileKind === 'link' ? addFromFind('link', { data: { url: it.url, title: it.title } }) : addFromFind('image', { data: { fileId: it.fileId, alt: it.title.replace(/\.[^.]+$/, '') } })),
  addScreen: () => board.addScreen(),
});

// ---- dragging and resizing with any pointer (mouse, touch, pen)
const draggingId = ref(null);
// Pressing on any control inside a widget uses the control; the widget moves only from elsewhere (or the toolbar's handle).
const NO_DRAG = 'button, input, textarea, select, canvas, audio, video, iframe, a, [contenteditable], .no-drag, [role="button"], [role="slider"], [role="checkbox"], [role="switch"], [data-no-drag]';
function startPointer(ev, w, mode, opts = {}) {
  if (props.presenting || locked.value || (ev.button !== undefined && ev.button > 0)) return;
  selectedId.value = w.id;
  if (w.locked) return;
  if (mode === 'move' && ev.target.closest(NO_DRAG)) return;
  const el = ev.currentTarget;
  if (el.setPointerCapture) el.setPointerCapture(ev.pointerId);
  const s = fit.value.scale;
  const start = { px: ev.clientX, py: ev.clientY, x: w.x, y: w.y, w: w.w, h: w.h };
  let moved = false;
  const onMove = (e) => {
    const dx = (e.clientX - start.px) / s;
    const dy = (e.clientY - start.py) / s;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
    moved = true;
    draggingId.value = w.id;
    if (mode === 'move') {
      w.x = Math.round(Math.min(BOARD.w - 40, Math.max(40 - w.w, start.x + dx)));
      w.y = Math.round(Math.min(BOARD.h - 40, Math.max(0, start.y + dy)));
    } else {
      w.w = Math.round(Math.max(120, start.w + dx));
      w.h = Math.round(Math.max(80, start.h + dy));
    }
  };
  const onUp = () => {
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    draggingId.value = null;
    if (moved) board.commitPlacement(w);
    else if (opts.tapToPlace) placingId.value = placingId.value === w.id ? null : w.id;
  };
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
}

// Moving without dragging (WCAG 2.5.7): a tap on the toolbar's handle, then a tap on the board puts the
// widget there, centred on the tap. A layer over the board takes that tap, so it never also presses a
// button underneath; Escape, the handle again, or another screen leaves the widget where it was.
const placingId = ref(null);
const placing = computed(() => (!props.presenting && !locked.value && placingId.value && visibleWidgets.value.find((x) => x.id === placingId.value)) || null);
function placeAt(e) {
  const w = placing.value;
  placingId.value = null;
  if (!w || w.locked) return;
  const r = canvasEl.value.getBoundingClientRect();
  const { scale, left, top } = fit.value;
  w.x = Math.round(Math.min(BOARD.w - w.w, Math.max(0, (e.clientX - r.left - left) / scale - w.w / 2)));
  w.y = Math.round(Math.min(BOARD.h - w.h, Math.max(0, (e.clientY - r.top - top) / scale - w.h / 2)));
  board.commitPlacement(w);
}

// ---- adding
function addTool(def) { board.addWidget(def.type); }
// What's gone onto boards lately, for the dock's own tools: read once each time a stack opens.
const toolUse = ref([]);
watch(() => props.stackId, async () => { try { toolUse.value = await repo.widgets.recentTypes(); } catch { toolUse.value = []; } }, { immediate: true });
async function addResource() {
  const stack = board.stack.value, screen = board.currentScreen.value;
  if (!stack || !screen || locked.value) return;
  const file = await pickFile({ kinds: ['image', 'pdf', 'audio', 'video', 'link'], camera: true, title: t('stack.resourceFor', { screen: screen.title }) });
  if (file?.camera) {
    if (!locked.value && board.currentScreen.value?.id === screen.id) await board.addWidget('webcam');
  } else if (file) await showOnScreen(file, { stack, screen });
}
function addFromWidget(def) { board.addWidget(def.type, { w: def.w, h: def.h, data: def.data }); }
const presentTypes = computed(() => [...new Set(visibleWidgets.value.map((w) => w.type))]);

// ---- presenting: controls and cursor fade away when the mouse is still
const controlsVisible = ref(true);
const currentIndex = computed(() => screens.value.findIndex(s => s.id === currentScreenId.value));
const jumpDialog = ref(null);
function chooseScreen() {
  jumpDialog.value.showModal();
  jumpDialog.value.querySelector('[aria-current]')?.focus();
}
function jump(id) {
  jumpDialog.value.close();
  currentScreenId.value = id;
  wake();
}
let idleTimer = null;
let barFrame = 0;
function wake() {
  controlsVisible.value = true;
  cancelAnimationFrame(barFrame);
  barFrame = requestAnimationFrame(placeBar); // the quick timer may have appeared
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (props.presenting) controlsVisible.value = false; }, 2500);
}
watch(() => props.presenting, (p) => { if (p) wake(); else { clearTimeout(idleTimer); controlsVisible.value = true; } }, { immediate: true });
onUnmounted(() => { clearTimeout(idleTimer); cancelAnimationFrame(barFrame); });

// The buttons go to the first corner with nothing under them (top right, top left, then bottom right and
// bottom left, beside the screen arrows), so they never cover a tool's own buttons, the arrows, or a
// presentation overlay (timer or music controls); with none free, the least
// covered one.
const BAR_SPOTS = [{ top: 16, right: 20 }, { top: 16, left: 20 }, { bottom: 22, right: 84 }, { bottom: 22, left: 84 }];
const rootEl = ref(null);
const barEl = ref(null);
const barSpot = ref(0);
const barStyle = computed(() => Object.fromEntries(Object.entries(BAR_SPOTS[barSpot.value]).map(([k, v]) => [k, v + 'px'])));
function placeBar() {
  const root = rootEl.value, bar = barEl.value;
  if (!props.presenting || !root || !bar) return;
  const r = root.getBoundingClientRect(), size = { width: bar.offsetWidth, height: bar.offsetHeight };
  const spots = BAR_SPOTS.map((s) => [
    s.left != null ? r.left + s.left : r.right - s.right - size.width,
    s.top != null ? r.top + s.top : r.bottom - s.bottom - size.height,
  ]);
  const boxes = [...root.querySelectorAll('.widget, .nav-arrow'), ...document.querySelectorAll('[data-overlay]')].map((el) => el.getBoundingClientRect());
  // A video or website (an iframe) keeps the mouse's movements to itself, so buttons faded out over one
  // wouldn't come back: it counts many times over, and the buttons go anywhere else they can.
  const frames = [...root.querySelectorAll('.widget iframe')].map((el) => el.getBoundingClientRect());
  barSpot.value = clearestSpot(spots, size, [...boxes, ...frames, ...frames, ...frames, ...frames]);
}
watch([() => props.presenting, fit, visibleWidgets], () => placeBar(), { flush: 'post' });

// ---- the screen shade while presenting: covers the board below its top edge; drag the edge down (or
// use the arrow keys on it) to show the board bit by bit. A projector window shows the same shade.
const shade = ref(null); // null: no shade; 0..1: where its top edge is, as a share of the board's height
const shadeAt = computed(() => (props.projector ? presenter.shade : shade.value));
function setShade(v) {
  shade.value = v == null ? null : Math.max(0, Math.min(1, v));
  shadeOnProjector(shade.value);
}
function toggleShade() { setShade(shade.value == null ? 0 : null); }
watch(() => props.presenting, (p) => { if (!p && shade.value != null) setShade(null); });
let shadeDrag = null;
function shadeDown(e) { shadeDrag = e.currentTarget.closest('.board').getBoundingClientRect(); e.currentTarget.setPointerCapture?.(e.pointerId); e.preventDefault(); }
function shadeMove(e) { if (shadeDrag) setShade((e.clientY - shadeDrag.top) / shadeDrag.height); }
function shadeUp() { shadeDrag = null; }
function shadeKey(e) {
  if (e.key === 'ArrowDown') setShade((shade.value ?? 0) + 0.05);
  else if (e.key === 'ArrowUp') setShade((shade.value ?? 0) - 0.05);
  else return;
  e.preventDefault();
  e.stopPropagation();
}

// ---- the spotlight while presenting: the board dark but for a circle that follows the pointer; the
// wheel, or + and −, changes its size. L turns it on and off. A projector window shows the same.
const spot = ref(null); // null, or { x, y, r }: the centre as shares of the board, the radius in board units
const spotAt = computed(() => (props.projector ? presenter.spot : spot.value));
const spotStyle = computed(() => {
  const p = spotAt.value;
  return p ? { background: `radial-gradient(circle at ${p.x * 100}% ${p.y * 100}%, transparent ${p.r}px, rgba(8, 10, 14, .86) ${p.r + 3}px)` } : {};
});
function setSpot(v) { spot.value = v; spotOnProjector(v); }
function toggleSpot() { setSpot(spot.value ? null : { x: 0.5, y: 0.45, r: 220 }); }
watch(() => props.presenting, (p) => { if (!p && spot.value) setSpot(null); });
let spotFrame = 0;
function spotMove(e) {
  if (!spot.value || props.projector) return;
  const r = e.currentTarget.getBoundingClientRect();
  spot.value = { ...spot.value, x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  cancelAnimationFrame(spotFrame);
  spotFrame = requestAnimationFrame(() => spotOnProjector(spot.value)); // at most once a frame
}
function spotSize(d) { if (spot.value) setSpot({ ...spot.value, r: Math.max(80, Math.min(700, spot.value.r + d)) }); }
function spotWheel(e) { if (!spot.value || props.projector) return; e.preventDefault(); spotSize(e.deltaY < 0 ? 30 : -30); }

// ---- keyboard on the board
const typing = (e) => e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
// While the pen is out, Escape puts it away and Ctrl+Z takes back ink (before the app's own undo hears it).
function onInkKey(e) {
  if (!annotating.value || typing(e) || jumpDialog.value?.open) return;
  if (e.key === 'Escape') { toggleAnnotate(); e.preventDefault(); e.stopPropagation(); }
  else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { undoInk(); e.preventDefault(); e.stopPropagation(); }
}
function onKey(e) {
  if (locked.value || props.projector || e.defaultPrevented || typing(e)) return;
  // D takes out the pen (and puts it away), editing or presenting
  if (e.key.toLowerCase() === 'd' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e) && !props.projector && !locked.value) { toggleAnnotate(); return; }
  // B rings the attention chime, editing or presenting
  if (e.key.toLowerCase() === 'b' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e)) { playSound('chime', { volume: 0.7 }); return; }
  if (props.presenting) {
    if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e) && !props.projector) { toggleShade(); return; }
    if (e.key.toLowerCase() === 'l' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e) && !props.projector) { toggleSpot(); return; }
    if (spot.value && (e.key === '+' || e.key === '=')) { spotSize(40); return; }
    if (spot.value && (e.key === '-' || e.key === '_')) { spotSize(-40); return; }
    // Keep native keyboard activation and never advance into another lesson.
    if (e.key === ' ' && e.target.closest?.('button, [role="button"], [role="checkbox"], a')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { board.goToScreen(1); e.preventDefault(); wake(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { board.goToScreen(-1); e.preventDefault(); wake(); }
    return;
  }
  if (placingId.value && e.key === 'Escape') { placingId.value = null; return; }
  const w = board.widgets.value.find((x) => x.id === selectedId.value);
  if (!w) return;
  const step = e.shiftKey ? 10 : 1;
  if (e.key === 'Delete' || e.key === 'Backspace') { board.removeWidget(w); selectedId.value = null; e.preventDefault(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { board.duplicateWidget(w); e.preventDefault(); }
  else if (!e.ctrlKey && !e.metaKey && (e.key === '+' || e.key === '=')) { resizeBy(w, 1.2); e.preventDefault(); }
  else if (!e.ctrlKey && !e.metaKey && (e.key === '-' || e.key === '_')) { resizeBy(w, 1 / 1.2); e.preventDefault(); }
  else if (e.key === 'Escape') { selectedId.value = null; settingsId.value = null; }
  else if (e.key.startsWith('Arrow') && !w.locked) {
    if (e.key === 'ArrowLeft') w.x -= step; else if (e.key === 'ArrowRight') w.x += step; else if (e.key === 'ArrowUp') w.y -= step; else w.y += step;
    clearTimeout(nudgeTimer); nudgeTimer = setTimeout(() => board.commitPlacement(w), 300);
    e.preventDefault();
  }
}
let nudgeTimer = null;
// Bigger or smaller without dragging the corner (the toolbar's − and +, or − and + on the keyboard): a fifth
// each time, from its centre, and kept on the board.
function resizeBy(w, factor) {
  if (!w || w.locked) return;
  // The toolbar moves with a resized widget. Keep it available for the
  // next tap even when the previous button has moved out from the pointer.
  selectedId.value = w.id;
  const nw = Math.round(Math.min(BOARD.w, Math.max(120, w.w * factor)));
  const nh = Math.round(Math.min(BOARD.h, Math.max(80, w.h * factor)));
  w.x = Math.round(Math.min(BOARD.w - nw, Math.max(0, w.x - (nw - w.w) / 2)));
  w.y = Math.round(Math.min(BOARD.h - nh, Math.max(0, w.y - (nh - w.h) / 2)));
  w.w = nw;
  w.h = nh;
  board.commitPlacement(w);
}
// Paste a picture or a PDF straight onto the screen: it's kept in the Library (Pictures or PDFs) too.
async function onPaste(e) {
  if (props.presenting || locked.value || typing(e)) return;
  const files = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => f.type.startsWith('image/') || f.type === 'application/pdf');
  // a link pasted on the board: a YouTube or Vimeo link plays as a video, any other website shows inside the screen
  const text = (!files.length && e.clipboardData?.getData('text/plain')?.trim()) || '';
  if (/^https?:\/\/\S+$/i.test(text)) {
    e.preventDefault();
    const doc = await addLink(linkName(text), text);
    if (doc) await showAt(doc, null);
    return;
  }
  if (!files.length) return;
  e.preventDefault();
  for (const f of files) {
    const pdf = f.type === 'application/pdf';
    // a screenshot arrives as "image.png": give it a name that says what and when
    const name = f.name && f.name !== 'image.png' ? f.name : `${t('stack.pastedPicture')} ${today()}.${(f.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`;
    const [doc] = await addFiles([new File([f], name, { type: f.type })], { folder: pdf ? '/PDFs' : '/Pictures' });
    if (doc) await addFromFind(pdf ? 'pdf' : 'image', { data: pdf ? { fileId: doc.id } : { fileId: doc.id, alt: name.replace(/\.[^.]+$/, '') } });
  }
}
// ---- everyday habits: drop a file (or a link dragged from a browser) on the board, and it shows where it lands
const dropping = ref(false);
const takesDrop = (e) => !props.presenting && !props.projector && !locked.value && [...(e.dataTransfer?.types || [])].some((type) => type === 'Files' || type === 'text/uri-list');
function dragOver(e) {
  if (!takesDrop(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  dropping.value = true;
}
function dragLeave(e) { if (!e.relatedTarget || !canvasEl.value?.contains(e.relatedTarget)) dropping.value = false; }
function boardAt(e) {
  const r = canvasEl.value.getBoundingClientRect();
  const { scale, left, top } = fit.value;
  return { x: (e.clientX - r.left - left) / scale, y: (e.clientY - r.top - top) / scale };
}
const folderFor = (f) => (f.type === 'application/pdf' ? '/PDFs' : f.type.startsWith('image/') ? '/Pictures' : f.type.startsWith('video/') ? '/Videos' : f.type.startsWith('audio/') ? '/Music' : '/');
// Show a Library file or link on this screen, centred where it was dropped (or where there's room).
async function showAt(doc, at) {
  let shown = null;
  try { shown = await widgetFor(doc); } catch { shown = null; }
  if (!shown) { toast(t('library.cantShow')); return; }
  const def = WIDGET_BY_TYPE[shown.type] || { w: 480, h: 320 };
  const place = at ? {
    x: Math.round(Math.min(BOARD.w - def.w, Math.max(0, at.x - def.w / 2))),
    y: Math.round(Math.min(BOARD.h - def.h, Math.max(0, at.y - def.h / 2))),
  } : {};
  await addFromFind(shown.type, { data: shown.data, ...place });
}
async function drop(e) {
  if (!takesDrop(e)) return;
  e.preventDefault();
  dropping.value = false;
  const at = boardAt(e);
  const files = [...(e.dataTransfer.files || [])];
  if (files.length) {
    for (const [i, f] of files.slice(0, 8).entries()) {
      const [doc] = await addFiles([f], { folder: folderFor(f) });
      if (doc) await showAt(doc, { x: at.x + i * 36, y: at.y + i * 36 });
    }
    return;
  }
  const url = (e.dataTransfer.getData('text/uri-list') || '').split(/\r?\n/).map((l) => l.trim()).find((l) => /^https?:\/\//i.test(l));
  if (!url) return;
  const doc = await addLink(linkName(url), url);
  if (doc) await showAt(doc, at);
}
onMounted(() => { window.addEventListener('keydown', onInkKey, true); window.addEventListener('keydown', onKey); window.addEventListener('paste', onPaste); });
onUnmounted(() => { window.removeEventListener('keydown', onInkKey, true); window.removeEventListener('keydown', onKey); window.removeEventListener('paste', onPaste); });

// ---- the board pen: draw over the board with a finger, a pen or the mouse, editing or presenting.
// Ink drawn over a PDF page goes onto that page (saved with the PDF, and it moves and zooms with it);
// the rest stays on this screen while the stack is open, and shows in the projector window too.
const annotating = ref(false);
const inkTool = ref('pen'); // pen | marker | eraser
// the pen and the highlighter each keep their own colour (a highlighter starts yellow)
const inkColours = reactive({ pen: INK_COLOURS[1], marker: INK_COLOURS[4] });
const annotationColor = computed(() => inkColours[inkTool.value === 'marker' ? 'marker' : 'pen']);
const inkBase = ref(null); // the ink already drawn
const annotationCanvas = ref(null); // the stroke being drawn, and the pen's pointer events
const boardInk = reactive({}); // screen id -> the strokes drawn on the board itself
const screenInk = computed(() => (props.projector ? presenter.ink || [] : boardInk[currentScreenId.value] || []));
const showInk = computed(() => annotating.value || screenInk.value.length > 0);
const inkHistory = ref([]); // what Undo takes back, newest last
let live = null, inkTarget = null, erasing = false;
function toggleAnnotate() {
  annotating.value = !annotating.value;
  if (annotating.value) { selectedId.value = null; settingsId.value = null; }
  else { live = null; erasing = false; }
  nextTick(paintInk);
}
function setInkTool(tool) { inkTool.value = tool; }
function setAnnColor(c) { if (inkTool.value === 'eraser') inkTool.value = 'pen'; inkColours[inkTool.value] = c; }
function sized(c) {
  if (!c) return null;
  if (c.width !== BOARD.w || c.height !== BOARD.h) { c.width = BOARD.w; c.height = BOARD.h; }
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, BOARD.w, BOARD.h);
  return ctx;
}
function paintBase() { const ctx = sized(inkBase.value); if (ctx) for (const st of screenInk.value) drawStroke(ctx, st); }
function paintLive() { const ctx = sized(annotationCanvas.value); if (ctx && live) drawStroke(ctx, live); }
function paintInk() { paintBase(); paintLive(); }
watch([currentScreenId, () => presenter.ink, showInk], () => nextTick(paintInk));
watch(currentScreenId, () => { inkHistory.value = []; sendBoardInk(); });
function sendBoardInk() { if (presenter.open && !props.projector) inkOnProjector(boardInk[currentScreenId.value] || []); }
watch(() => presenter.open, (open) => { if (open) sendBoardInk(); });
function annPos(e) { const r = annotationCanvas.value.getBoundingClientRect(); return [(e.clientX - r.left) / fit.value.scale, (e.clientY - r.top) / fit.value.scale]; }
// The PDF page under the pen, if that's where the ink goes: the topmost widget at the point decides.
// Its place on the board, in board pixels: { widgetId, page, left, top, unit (the page's width) }.
function pageUnder(e) {
  const pen = annotationCanvas.value, box = pen.getBoundingClientRect(), scale = fit.value.scale;
  for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
    if (el === pen || el === inkBase.value) continue;
    const widgetEl = el.closest('.widget');
    if (!widgetEl) continue;
    const page = el.closest('[data-ink-widget]');
    if (!page) return null;
    const w = visibleWidgets.value.find((x) => x.id === page.dataset.inkWidget);
    if (!w || w.rotation) return null;
    const r = page.getBoundingClientRect();
    return { widgetId: w.id, page: Number(page.dataset.inkPage) || 1, left: (r.left - box.left) / scale, top: (r.top - box.top) / scale, unit: r.width / scale };
  }
  return null;
}
function remember(step) { inkHistory.value = [...inkHistory.value.slice(-99), step]; }
function annStart(e) {
  if (e.button > 0) return;
  annotationCanvas.value.setPointerCapture(e.pointerId);
  const p = annPos(e);
  if (inkTool.value === 'eraser') { erasing = true; eraseAt(e, p); return; }
  inkTarget = pageUnder(e);
  const marker = inkTool.value === 'marker';
  // a highlighter's yellow is the bright one (the pen's would look brown at a third strength), and a
  // black highlighter would hide the words, so it marks in yellow too
  const color = marker && (annotationColor.value === INK_COLOURS[0] || annotationColor.value === INK_COLOURS[4]) ? '#F5C800' : annotationColor.value;
  live = { id: inkId(), tool: marker ? 'marker' : 'pen', color, width: marker ? MARKER_WIDTH : PEN_WIDTH, points: [p] };
  paintLive();
}
function annMove(e) {
  if (erasing) { eraseAt(e, annPos(e)); return; }
  if (!live) return;
  for (const ev of e.getCoalescedEvents?.() || [e]) live.points.push(annPos(ev));
  paintLive();
}
function annEnd() {
  erasing = false;
  if (!live) return;
  const stroke = { ...live, points: thin(live.points, 1.5) };
  live = null;
  paintLive();
  if (inkTarget) {
    sendInk(inkTarget.widgetId, { op: 'add', page: inkTarget.page, stroke: toSpace(stroke, inkTarget.left, inkTarget.top, inkTarget.unit) });
    remember({ kind: 'draw', widgetId: inkTarget.widgetId, page: inkTarget.page, id: stroke.id });
  } else {
    const sid = currentScreenId.value;
    boardInk[sid] = [...(boardInk[sid] || []), stroke];
    remember({ kind: 'draw', screenId: sid, id: stroke.id });
    paintBase();
    sendBoardInk();
  }
  inkTarget = null;
}
function eraseAt(e, [x, y]) {
  const sid = currentScreenId.value, list = boardInk[sid] || [];
  const gone = list.filter((st) => touches(st, x, y, ERASER_RADIUS));
  if (gone.length) {
    boardInk[sid] = list.filter((st) => !gone.includes(st));
    remember({ kind: 'erase', screenId: sid, strokes: gone });
    paintBase();
    sendBoardInk();
  }
  const page = pageUnder(e);
  if (!page) return;
  const removed = [];
  sendInk(page.widgetId, { op: 'erase', page: page.page, x: (x - page.left) / page.unit, y: (y - page.top) / page.unit, r: ERASER_RADIUS / page.unit, removed });
  if (removed.length) remember({ kind: 'erase', widgetId: page.widgetId, page: page.page, strokes: removed });
}
function undoInk() {
  const last = inkHistory.value[inkHistory.value.length - 1];
  if (!last) return;
  inkHistory.value = inkHistory.value.slice(0, -1);
  if (last.kind === 'clear') {
    boardInk[last.screenId] = [...(boardInk[last.screenId] || []), ...last.strokes];
    for (const p of last.pages) sendInk(p.widgetId, { op: 'restore', page: p.page, strokes: p.strokes });
  } else if (last.widgetId) {
    if (last.kind === 'draw') sendInk(last.widgetId, { op: 'remove', page: last.page, id: last.id });
    else sendInk(last.widgetId, { op: 'restore', page: last.page, strokes: last.strokes });
    return;
  } else {
    const list = boardInk[last.screenId] || [];
    boardInk[last.screenId] = last.kind === 'draw' ? list.filter((st) => st.id !== last.id) : [...list, ...last.strokes];
  }
  paintBase();
  sendBoardInk();
}
// Clear takes the ink off this screen: the board's, and the pages of its PDFs that are showing.
function clearAnnotations() {
  const sid = currentScreenId.value;
  const pages = [];
  for (const w of visibleWidgets.value) {
    if (w.type !== 'pdf') continue;
    const out = {};
    sendInk(w.id, { op: 'clear', out });
    if (out.strokes?.length) pages.push({ widgetId: w.id, page: out.page, strokes: out.strokes });
  }
  const strokes = boardInk[sid] || [];
  if (!strokes.length && !pages.length) return;
  boardInk[sid] = [];
  remember({ kind: 'clear', screenId: sid, strokes, pages });
  paintBase();
  sendBoardInk();
}

// ---- stack menu
const stackMenu = ref(false);
const shareOpen = ref(false);
// The stack's name is edited where it sits (Enter or leaving the box saves it, Esc keeps the old name).
const renaming = ref(false);
const nameDraft = ref('');
const nameInput = ref(null);
const nameButton = ref(null);
function renameStack() {
  stackMenu.value = false;
  nameDraft.value = board.stack.value ? board.stack.value.title : '';
  renaming.value = true;
  nextTick(() => { nameInput.value?.focus(); nameInput.value?.select(); });
}
async function finishRename(save) {
  if (!renaming.value) return;
  renaming.value = false;
  const name = nameDraft.value.trim();
  nextTick(() => nameButton.value?.focus());
  if (save && name && name !== board.stack.value?.title) await act(t('stack.rename'), () => repo.stacks.update(props.stackId, { title: name }));
}
async function duplicateStack() {
  stackMenu.value = false;
  const copy = await act(t('stack.duplicate'), () => repo.stacks.duplicate(props.stackId));
  if (copy) { toast(t('stack.copied', { name: copy.title }), { kind: 'success' }); emit('navigate', copy.id); }
}
// Presenter view: the projector window follows whichever screen is showing here.
watch(currentScreenId, (id) => { if (presenter.open && id) showOnProjector(props.stackId, id); });
watch(() => presenter.open, (open) => { if (open && currentScreenId.value) showOnProjector(props.stackId, currentScreenId.value); });
async function toggleFullscreen() {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { /* not allowed here */ }
}
// Keep a set-up widget to add again anywhere: it shows under My widgets in All tools.
async function saveWidget(w) {
  const name = window.prompt(t('stack.saveWidgetPrompt'), widgetTitle(w));
  if (name === null) return;
  await whenSaved();
  const saved = await act(null, () => repo.savedWidgets.save(w.id, name));
  if (saved) toast(t('stack.widgetSaved', { name: saved.name }), { kind: 'success' });
}
const addSaved = (sw) => board.addWidget(sw.type, { w: sw.w, h: sw.h, title: sw.title, data: sw.data });
async function saveAsTemplate() {
  stackMenu.value = false;
  const name = window.prompt(t('stack.templatePrompt'), board.stack.value ? board.stack.value.title : t('stack.templateDefault'));
  if (!name || !name.trim()) return;
  const saved = await act(t('stack.saveTemplate'), () => repo.templates.save(props.stackId, { name: name.trim(), category: 'other' }));
  if (saved) toast(t('stack.templateSaved', { name: saved.name }), { kind: 'success' });
}
// Pinned stacks come first on the home screen, within their class.
async function togglePin() {
  stackMenu.value = false;
  const pinned = !(board.stack.value && board.stack.value.pinned);
  await act(pinned ? t('stack.pin') : t('stack.unpin'), () => repo.stacks.update(props.stackId, { pinned }));
}
async function deleteStack() {
  stackMenu.value = false;
  const title = board.stack.value ? board.stack.value.title : t('home.thisStack');
  const r = await actWithUndo(t('stack.delete'), () => repo.stacks.trash(props.stackId), t('stack.deleted', { name: title }));
  if (r) emit('back');
}

// ---- screen tabs
// A screen's menu opens just below its ⋯ button, from the page's body: inside the tab strip (which
// scrolls, behind a blur) it was cut off, with Delete screen out of reach.
const screenMenuFor = ref(null);
const screenMenuAt = ref(null);
const screenMenuEl = ref(null);
const screenMenuScreen = computed(() => (screenMenuFor.value && screens.value.find((x) => x.id === screenMenuFor.value)) || null);
let screenMenuButton = null;
function finishScreenMenu() {
  screenMenuFor.value = null;
  screenMenuButton?.focus();
}
// Keep deliberate overlays, shared tools and locked placements intact.
const canArrange = computed(() => {
  const tools = visibleWidgets.value;
  return tools.length > 0 && tools.length <= 4 && tools.every(w =>
    !w.locked && !w.rotation && w.screenId === currentScreenId.value && !isClear(w));
});
function arrange() {
  finishScreenMenu();
  if (!canArrange.value) return;
  const items = [...visibleWidgets.value].sort((a, b) => a.x - b.x || a.y - b.y);
  actWithUndo(t('stack.arrange'), () => repo.store.transaction(async tx => {
    const { widgets } = createRepo(tx);
    for (const [i, w] of items.entries()) await widgets.place(w.id, screenRect(w.type, i, items.length));
  }), t('stack.arranged'));
}
function renameActiveScreen(screen) {
  finishScreenMenu();
  const name = window.prompt(t('undo.renameScreen'), screen.title);
  if (name?.trim() && name.trim() !== screen.title) board.renameScreen(screen, name.trim());
}
function moveActiveScreen(screen, offset) {
  finishScreenMenu();
  board.moveScreen(screen, offset);
}
function toggleScreenMenu(s, e) {
  if (screenMenuFor.value === s.id) { screenMenuFor.value = null; return; }
  screenMenuButton = e.currentTarget;
  const r = screenMenuButton.getBoundingClientRect();
  screenMenuAt.value = { left: Math.round(Math.max(8, Math.min(r.left - 8, window.innerWidth - 220))) + 'px', top: Math.round(r.bottom + 10) + 'px' };
  screenMenuFor.value = s.id;
  stackMenu.value = false;
  nextTick(() => { const first = screenMenuEl.value && screenMenuEl.value.querySelector('button:not(:disabled)'); if (first) first.focus(); });
}
// Either ⋯ menu (the stack's, a screen's) closes with Escape, focus going back to its button, or with
// a press anywhere else.
const stackMenuButton = ref(null);
function menuAway(e) {
  if (e.type === 'pointerdown') {
    if (!e.target.closest('.tab-menu, .tab-more')) { screenMenuFor.value = null; stackMenu.value = false; }
    return;
  }
  if (e.key !== 'Escape') return;
  e.stopPropagation();
  const button = stackMenu.value ? stackMenuButton.value : screenMenuButton;
  screenMenuFor.value = null;
  stackMenu.value = false;
  if (button && button.isConnected) button.focus();
}
watch(() => !!screenMenuFor.value || stackMenu.value, (open) => {
  const how = open ? 'addEventListener' : 'removeEventListener';
  window[how]('pointerdown', menuAway, true);
  window[how]('keydown', menuAway, true);
});
onUnmounted(() => { window.removeEventListener('pointerdown', menuAway, true); window.removeEventListener('keydown', menuAway, true); });

// The strip scrolls when the screens don't fit: the current one stays in view, a mouse wheel moves
// it sideways, and an edge with more tabs past it fades.
const tabsEl = ref(null);
const tabsMore = ref({ left: false, right: false });
function tabsEdges() {
  const el = tabsEl.value;
  if (el) tabsMore.value = { left: el.scrollLeft > 1, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 };
}
function tabsWheel(e) {
  const el = tabsEl.value;
  if (!el || el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
  el.scrollLeft += e.deltaY;
  e.preventDefault();
}
watch([currentScreenId, () => screens.value.findIndex((s) => s.id === currentScreenId.value)], () => {
  screenMenuFor.value = null;
  placingId.value = null;
  nextTick(() => {
    const el = tabsEl.value, tab = el && el.querySelector('.stack-tab.active');
    if (!tab) return;
    const a = el.getBoundingClientRect(), b = tab.getBoundingClientRect();
    if (b.left < a.left) el.scrollLeft -= a.left - b.left + 24;
    else if (b.right > a.right) el.scrollLeft += b.right - a.right + 24;
    tabsEdges();
  });
});
watch(() => screens.value.map((s) => s.title).join('\n'), () => nextTick(tabsEdges));

async function confirmDeleteScreen(s) {
  screenMenuFor.value = null;
  if (screens.value.length <= 1) return;
  await board.deleteScreen(s);
}

// stats for the side panel
watchEffect(() => {
  const types = {};
  for (const w of board.widgets.value) types[w.type] = (types[w.type] || 0) + 1;
  emit('stats', { screens: screens.value.length, widgets: board.widgets.value.length, types });
});
</script>

<template>
  <main ref="rootEl" class="stack-view" :class="{ presenting, idle: presenting && !controlsVisible }" @pointermove="presenting && wake()" @pointerdown="presenting && wake()">
    <header v-if="!presenting" class="stack-top">
    <div class="stack-bar" :class="{ renaming }" :inert="locked || undefined">
      <button class="back-btn" :aria-label="t('stack.back')" @click="$emit('back')">{{ t('stack.allStacks') }}</button>
      <input v-if="renaming" ref="nameInput" v-model="nameDraft" class="stack-name-input" :style="{ width: `calc(${Math.min(Math.max(nameDraft.length + 1, 10), 32)}ch + 18px)` }" maxlength="120" :aria-label="t('stack.renamePrompt')" @keydown.enter.prevent="finishRename(true)" @keydown.esc.prevent="finishRename(false)" @blur="finishRename(true)" />
      <button v-else-if="board.stack.value" ref="nameButton" class="stack-name" :aria-label="t('stack.renameNamed', { name: board.stack.value.title })" :title="t('stack.rename')" @click="renameStack">{{ board.stack.value.title }}</button>
      <button class="find-btn" :aria-label="t('stack.findAnything', { keys: findKeys })" :title="t('stack.findAnything', { keys: findKeys })" @click="ui.find = true"><WidgetIcon name="search" :size="16" /><span class="lbl">{{ t('stack.find') }}</span></button>
      <button ref="stackMenuButton" class="tab-more bar-more" :aria-label="t('stack.options')" :aria-expanded="stackMenu" @click="stackMenu = !stackMenu; screenMenuFor = null">⋯</button>
      <div v-if="stackMenu" class="tab-menu stack-menu" @click.stop>
        <button @click="renameStack">{{ t('stack.rename') }}</button>
        <button @click="stackMenu = false; emit('teach')">{{ t('session.teach') }}</button>
        <button @click="duplicateStack">{{ t('stack.duplicate') }}</button>
        <button @click="saveAsTemplate">{{ t('stack.saveTemplate') }}</button>
        <button @click="togglePin">{{ board.stack.value && board.stack.value.pinned ? t('stack.unpin') : t('stack.pin') }}</button>
        <button v-if="account.status === 'signed-in'" @click="stackMenu = false; shareOpen = true">{{ t('share.menu') }}</button>
        <button class="danger" @click="deleteStack">{{ t('stack.delete') }}</button>
      </div>
    </div>
    <div class="tabs-slot">
    <nav class="stack-tabs" :aria-label="t('stack.screens')" :inert="locked || undefined">
      <div ref="tabsEl" class="tabs-scroll" :class="{ 'more-left': tabsMore.left, 'more-right': tabsMore.right }" @scroll="tabsEdges" @wheel="tabsWheel">
      <div v-for="(s, i) in screens" :key="s.id" class="stack-tab" :class="{ active: s.id === currentScreenId }" @click="currentScreenId = s.id">
        <button class="n" :aria-label="s.title || t('stack.screenPlaceholder')" :aria-current="s.id === currentScreenId ? 'page' : undefined" @click.stop="currentScreenId = s.id">{{ i + 1 }}</button>
        <span class="t"><InlineEdit trigger="dblclick" :value="s.title" :placeholder="t('stack.screenPlaceholder')" @save="(v) => board.renameScreen(s, v)" /></span>
        <button v-if="s.id === currentScreenId" class="tab-more" :aria-label="t('stack.screenOptions', { name: s.title })" :aria-expanded="screenMenuFor === s.id" @click.stop="toggleScreenMenu(s, $event)">⋯</button>
      </div>
      </div>
      <button class="stack-tab add" :aria-label="t('stack.addScreen')" :title="t('stack.addScreen')" @click="board.addScreen()"><WidgetIcon name="Bigger" :size="13" /><span class="lbl">{{ t('stack.addScreen') }}</span></button>
    </nav>
    <Teleport to="body">
      <div v-if="screenMenuScreen" ref="screenMenuEl" class="tab-menu screen-menu" :style="screenMenuAt" @click.stop>
        <button @click="renameActiveScreen(screenMenuScreen)">{{ t('undo.renameScreen') }}</button>
        <template v-if="screens.length > 1">
          <button :disabled="screenMenuScreen.id === screens[0].id" @click="moveActiveScreen(screenMenuScreen, -1)">{{ t('stack.moveEarlier') }}</button>
          <button :disabled="screenMenuScreen.id === screens[screens.length - 1].id" @click="moveActiveScreen(screenMenuScreen, 1)">{{ t('stack.moveLater') }}</button>
        </template>
        <button v-if="canArrange" @click="arrange">{{ t('stack.arrange') }}</button>
        <button @click="board.duplicateScreen(screenMenuScreen); screenMenuFor = null">{{ t('stack.duplicateScreen') }}</button>
        <button :disabled="screens.length <= 1" @click="confirmDeleteScreen(screenMenuScreen)">{{ t('stack.deleteScreen') }}</button>
      </div>
    </Teleport>
    </div>
    <div class="stack-actions">
      <template v-if="presenter.open">
        <span class="proj-on" role="status">{{ t('stack.projectorOn') }}</span>
        <button class="top-btn annotate" :aria-pressed="presenter.blank" @click="blackOut(!presenter.blank)">{{ presenter.blank ? t('stack.showProjector') : t('stack.blackOut') }}</button>
        <button class="top-btn annotate" :aria-label="t('stack.closeProjector')" :title="t('stack.closeProjector')" @click="closeProjector">×</button>
      </template>
      <button v-else class="top-btn annotate" :aria-label="t('stack.presenterView')" :title="t('stack.presenterHelp')" @click="openProjector(stackId, currentScreenId)">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
        <span class="lbl">{{ t('stack.presenterView') }}</span>
      </button>
      <button class="top-btn present" @click="$emit('present')">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
        {{ t('stack.present') }}
      </button>
    </div>
    </header>

    <div ref="canvasEl" class="stack-canvas" :class="{ dropping }" @pointerdown.self="selectedId = null; screenMenuFor = null" @dragover="dragOver" @dragleave="dragLeave" @drop="drop">
      <div class="board" :style="boardStyle" @pointerdown.self="selectedId = null; screenMenuFor = null" @pointermove="spotMove" @wheel="spotWheel">
        <div v-for="w in visibleWidgets" :key="w.id" class="widget"
          :class="{ selected: !presenting && selectedId === w.id, dragging: draggingId === w.id, locked: w.locked, clear: isClear(w), 'point-lock': pointing && lockZIndex(w) }" :inert="frozen(w)"
          :style="{ left: w.x + 'px', top: w.y + 'px', width: w.w + 'px', height: w.h + 'px', zIndex: lockZIndex(w) ?? w.z, transform: w.rotation ? 'rotate(' + w.rotation + 'deg)' : undefined }"
          :data-widget-type="w.type"
          @pointerenter="hoverOn(w)" @pointerleave="hoverOff"
          @pointerdown="startPointer($event, w, 'move')">
          <div class="widget-body">
            <WidgetBoundary v-slot="{ attempt }" :name="widgetTitle(w)" @remove="board.removeWidget(w)">
              <component :is="componentFor(w.type)" :key="attempt" :widget="w" :onAdd="addFromWidget" />
            </WidgetBoundary>
          </div>
          <template v-if="!presenting">
            <div v-if="!w.locked" class="resize-handle" aria-hidden="true" @pointerdown.stop.prevent="startPointer($event, w, 'resize')"></div>
          </template>
        </div>
        <div v-if="presenting && shadeAt != null" class="shade" :style="{ top: shadeAt * 100 + '%' }">
          <div v-if="!projector" class="shade-grip" role="slider" tabindex="0" :aria-label="t('stack.shadeGrip')" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(shadeAt * 100)" @pointerdown="shadeDown" @pointermove="shadeMove" @pointerup="shadeUp" @pointercancel="shadeUp" @keydown="shadeKey"><span></span></div>
        </div>
        <div v-if="presenting && spotAt" class="spotlight" :style="spotStyle" data-test="spotlight" aria-hidden="true"></div>
        <canvas v-show="showInk" ref="inkBase" class="ink-base" aria-hidden="true"></canvas>
        <canvas v-if="annotating" ref="annotationCanvas" class="annotation-layer" :class="'with-' + inkTool" data-no-drag @pointerdown="annStart" @pointermove="annMove" @pointerup="annEnd" @pointercancel="annEnd"></canvas>
        <div v-if="locked" class="lock-overlay" aria-hidden="true" @pointerdown="pointToLock"></div>
      </div>
      <div v-if="board.loaded.value && visibleWidgets.length === 0 && !presenting && !annotating" class="canvas-empty">
        <strong>{{ t('stack.empty') }}</strong>
        <span>{{ t('stack.emptyText') }}</span>
      </div>
      <div v-if="dropping" class="drop-hint" aria-hidden="true"><span>{{ t('stack.dropHere') }}</span></div>
      <div v-if="placing" class="place-layer" @click="placeAt">
        <span class="place-hint" role="status">{{ t('stack.placing', { name: widgetTitle(placing) }) }}</span>
      </div>
    </div>

    <div v-if="chrome" ref="toolbarEl" class="widget-toolbar" :style="chrome.style" @pointerenter="hoverKeep" @pointerleave="hoverOff">
      <span class="wt-grip" :class="{ on: placingId === chrome.w.id }" :title="t('stack.move')" :aria-label="t('stack.move')" role="img" @pointerdown="startPointer($event, chrome.w, 'move', { tapToPlace: true })"><WidgetIcon name="Grip" :size="16" /></span>
      <button class="wt-title" :title="t('stack.settingsFor', { name: widgetTitle(chrome.w) })" @click="settingsId = chrome.w.id">{{ widgetTitle(chrome.w) }}</button>
      <template v-if="!chrome.w.locked">
        <button class="wt-btn" :title="t('stack.hudSmaller')" :aria-label="t('stack.smaller', { name: widgetTitle(chrome.w) })" @click="resizeBy(chrome.w, 1 / 1.2)"><WidgetIcon name="Smaller" :size="15" /></button>
        <button class="wt-btn" :title="t('stack.hudBigger')" :aria-label="t('stack.bigger', { name: widgetTitle(chrome.w) })" @click="resizeBy(chrome.w, 1.2)"><WidgetIcon name="Bigger" :size="15" /></button>
      </template>
      <button class="wt-btn" :title="t('stack.hudSettings')" :aria-label="t('stack.settingsFor', { name: widgetTitle(chrome.w) })" @click="settingsId = chrome.w.id"><WidgetIcon name="Gear" :size="16" /></button>
      <button class="wt-btn" :title="t('stack.hudDuplicate')" :aria-label="t('stack.duplicateWidget', { name: widgetTitle(chrome.w) })" @click="board.duplicateWidget(chrome.w)"><WidgetIcon name="Copy" :size="16" /></button>
      <button class="wt-btn" :title="t('stack.hudSave')" :aria-label="t('stack.saveWidget', { name: widgetTitle(chrome.w) })" @click="saveWidget(chrome.w)"><WidgetIcon name="Star" :size="16" /></button>
      <button class="wt-btn" :title="t('stack.hudDelete')" :aria-label="t('stack.deleteWidget', { name: widgetTitle(chrome.w) })" @click="removeFromToolbar(chrome.w)"><WidgetIcon name="Close" :size="14" /></button>
    </div>
    <WidgetDock v-if="board.currentScreen.value && !presenting && !locked && !annotating" :present="presentTypes" :drawing="annotating" :used="toolUse" @add="addTool" @add-saved="addSaved" @resource="addResource" @draw="toggleAnnotate" />
    <ShareDialog v-if="shareOpen" :stack-id="stackId" :stack-title="board.stack.value ? board.stack.value.title : ''" @close="shareOpen = false" />
    <div v-if="!presenting && settingsWidget" class="settings-float">
      <WidgetSettings :key="settingsWidget.id" :widget="settingsWidget" @close="settingsId = null" />
    </div>

    <div v-if="annotating && !projector" class="annotate-bar" role="toolbar" :aria-label="t('stack.penTools')">
      <div class="ann-tools">
        <button v-for="tool in ['pen', 'marker', 'eraser']" :key="tool" class="ann-tool" :aria-pressed="inkTool === tool" @click="setInkTool(tool)">
          <svg v-if="tool === 'pen'" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M13.5 7.5l3 3"/></svg>
          <svg v-else-if="tool === 'marker'" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 15l-3 3h5l1.5-1.5"/><path d="M9 15l7.5-7.5a2.1 2.1 0 0 1 3 3L12 18z"/><path d="M3 21h8" stroke-width="3" opacity=".45"/></svg>
          <svg v-else viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 20h12"/><path d="M5.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 19H8.5z"/><path d="M9.5 11.5l5 5"/></svg>
          <span>{{ t('stack.ink.' + tool) }}</span>
        </button>
      </div>
      <span class="ann-sep" aria-hidden="true"></span>
      <div class="ann-colours">
        <button v-for="c in INK_COLOURS" :key="c" class="ann-color" :class="{ on: annotationColor === c && inkTool !== 'eraser' }" :aria-pressed="annotationColor === c && inkTool !== 'eraser'" :aria-label="t('stack.penColour', { colour: t('stack.ink.colours.' + c.slice(1).toLowerCase()) })" :title="t('stack.ink.colours.' + c.slice(1).toLowerCase())" :style="{ background: c }" @click="setAnnColor(c)"></button>
      </div>
      <span class="ann-sep" aria-hidden="true"></span>
      <button class="ann-btn" :disabled="!inkHistory.length" :title="t('stack.ink.undoHint')" @click="undoInk">{{ t('stack.ink.undo') }}</button>
      <button class="ann-btn" @click="clearAnnotations">{{ t('stack.clear') }}</button>
      <button class="ann-btn done" @click="toggleAnnotate">{{ t('stack.done') }}</button>
    </div>
    <template v-if="presenting && !projector && !locked && screens.length > 1">
      <button v-if="currentIndex > 0" class="nav-arrow prev" :aria-label="t('stack.previousScreen')" @click="board.goToScreen(-1)">←</button>
      <button v-if="currentIndex < screens.length - 1" class="nav-arrow next" :aria-label="t('stack.nextScreen')" @click="board.goToScreen(1)">→</button>
      <dialog ref="jumpDialog" class="screen-picker" :aria-label="t('stack.screens')" @keydown.stop @close="wake">
        <header>
          <strong>{{ t('stack.screens') }}</strong>
          <button class="btn-ghost" @click="jumpDialog.close()">{{ t('builder.cancel') }}</button>
        </header>
        <button v-for="(s, i) in screens" :key="s.id" :aria-current="currentScreenId === s.id ? 'page' : undefined" @click="jump(s.id)">
          <b>{{ i + 1 }}</b>{{ s.title || t('stack.screenPlaceholder') }}
        </button>
      </dialog>
    </template>
    <div v-if="presenting && !projector && !locked" ref="barEl" class="present-bar" :style="barStyle">
      <button v-if="screens.length > 1" class="present-btn jump-btn" :aria-label="t('stack.jump', { n: currentIndex + 1, total: screens.length })" aria-haspopup="dialog" @click="chooseScreen">
        {{ currentIndex + 1 }} / {{ screens.length }} <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m2 5 5 5 5-5" stroke="currentColor" fill="none" stroke-width="2"/></svg>
      </button>
      <button class="present-btn draw-btn" :aria-pressed="annotating" @click="toggleAnnotate">{{ t('stack.ink.draw') }}</button>
      <button class="present-btn spot-btn" :aria-pressed="spot != null" :title="t('stack.spotlightHelp')" @click="toggleSpot">{{ t('stack.spotlight') }}</button>
      <button class="present-btn shade-btn" :aria-pressed="shade != null" :title="t('stack.shadeHelp')" @click="toggleShade">{{ t('stack.shade') }}</button>
      <button class="present-btn exit" @click="$emit('exit-present')">{{ t('stack.exit') }}</button>
    </div>
    <button v-if="projector" class="present-btn exit corner" @click="toggleFullscreen">{{ t('stack.fullScreen') }}</button>
  </main>
</template>

<style scoped>
.stack-top { position: absolute; top: 8px; left: 16px; right: 16px; z-index: 12; display: flex; align-items: center; gap: 12px; pointer-events: none; }
.stack-top > * { pointer-events: auto; }
.stack-bar { position: relative; display: flex; align-items: center; gap: 6px; flex: 0 1 auto; min-width: 0; max-width: 34%; }
.stack-bar.renaming { max-width: 52%; } /* room to see the whole name while it's being typed */
.tabs-slot { flex: 1 1 0; min-width: 0; display: flex; justify-content: center; pointer-events: none; }
.stack-actions { flex: none; display: flex; align-items: center; gap: 8px; }
.top-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 999px; font-weight: 600; font-size: 13px; white-space: nowrap; }
.top-btn, .back-btn, .find-btn { min-height: 42px; }
.top-btn.present { background: var(--signal); color: #fff; box-shadow: var(--shadow-md); }
.top-btn.present:hover { background: var(--signal-ink); }
.top-btn.annotate { background: var(--surface); color: var(--ink); border: 1px solid var(--line); }
.top-btn.annotate:hover { background: var(--cloud); }
/* The top bar folds its labels as the board's own width shrinks (the panels beside it count), never
   Present's: Presenter view first, then the stack's name, then Find's. (.annotate styles the plain top buttons.) */
@container stack (max-width: 740px) { .stack-tab.add .lbl { display: none; } .stack-tab.add { padding: 5px 9px; } }
@container stack (max-width: 1100px) { .top-btn .lbl { display: none; } .top-btn.annotate { padding: 8px 11px; } }
@container stack (max-width: 960px) { .stack-name { display: none; } } /* it's in the page's title too */
@container stack (max-width: 760px) { .find-btn .lbl { display: none; } .find-btn { padding: 0 9px; } }
.back-btn { padding: 7px 10px; border-radius: 999px; font-size: 13px; font-weight: 600; color: var(--muted); background: var(--surface); border: 1px solid var(--line); white-space: nowrap; }
.back-btn:hover { color: var(--ink); background: var(--cloud); }
.stack-name { font: 700 14px/1.2 var(--font-head); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.stack-name-input { font: 700 14px/1.2 var(--font-head); color: inherit; background: var(--surface); border: 1px solid var(--signal); border-radius: 6px; padding: 4px 8px; flex: 0 1 auto; min-width: 6ch; outline: none; }
.bar-more { width: 30px; height: 30px; border-radius: 50%; background: var(--surface); border: 1px solid var(--line); color: var(--ink); font-size: 16px; }
.stack-menu { position: absolute; top: 46px; left: 0; }
.tab-menu .danger { color: var(--red-ink); }
.stack-tabs { pointer-events: auto; max-width: 100%; min-width: 0; display: flex; align-items: center; gap: 3px; background: rgba(255,255,255,.88); backdrop-filter: blur(10px); border: 1px solid var(--line); border-radius: 999px; padding: 4px; box-shadow: var(--shadow-sm); }
.tabs-scroll { min-width: 0; display: flex; align-items: center; gap: 3px; border-radius: 999px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; }
.tabs-scroll.more-right { mask-image: linear-gradient(to right, #000 calc(100% - 32px), transparent); }
.tabs-scroll.more-left { mask-image: linear-gradient(to left, #000 calc(100% - 32px), transparent); }
.tabs-scroll.more-left.more-right { mask-image: linear-gradient(to right, transparent, #000 32px, #000 calc(100% - 32px), transparent); }
.stack-tab { min-height: 36px; position: relative; display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 999px; font-size: 12px; font-weight: 600; color: var(--muted); cursor: pointer; border: none; background: transparent; white-space: nowrap; transition: background .15s, color .15s; }
.stack-tab:hover { background: var(--cloud); color: var(--ink); }
.stack-tab.active { background: var(--signal); color: #fff; }
.stack-tab .n { min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: var(--cloud); color: var(--muted); font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums; display: grid; place-items: center; }
.stack-tab.active .n { background: rgba(255,255,255,.28); color: #fff; }
.stack-tab:has(.n:focus-visible) { outline: 2px solid var(--ink); outline-offset: -2px; }
.stack-tab.add { flex: none; min-width: 40px; min-height: 32px; gap: 5px; color: var(--muted); }
.stack-tab.add:hover { background: var(--lavender); color: var(--signal-ink); }
.tab-more { min-width: 30px; color: inherit; padding: 0 2px; font-size: 14px; line-height: 1; }
.tab-menu { max-height: calc(100dvh - 78px); overflow-y: auto; position: fixed; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow-lg); padding: 4px; display: flex; flex-direction: column; z-index: 60; color: var(--ink); }
.tab-menu button { min-height: 42px; text-align: left; padding: 8px 12px; border-radius: 8px; font-size: 13px; font-weight: 500; }
.tab-menu button:hover:not(:disabled) { background: var(--cloud); }
.tab-menu button:disabled { color: var(--faint); }
.stack-canvas { position: absolute; inset: 56px 0 84px 0; overflow: hidden; }
.place-layer { position: absolute; inset: 0; z-index: 25; cursor: crosshair; }
.place-hint { position: absolute; top: 10px; left: 50%; translate: -50% 0; max-width: calc(100% - 24px); padding: 8px 14px; border-radius: 999px; background: var(--ink); color: #fff; font-size: 13px; font-weight: 600; text-align: center; box-shadow: var(--shadow-md); pointer-events: none; }
.presenting .stack-canvas { inset: 0; }
.board { position: absolute; left: 0; top: 0; transform-origin: 0 0; background: var(--board-bg, #fff); border-radius: 18px; box-shadow: var(--shadow-sm); }
.presenting .board { border-radius: 0; box-shadow: none; }
.widget { touch-action: none; }
.widget.selected { outline: 2px solid var(--signal); outline-offset: 2px; }
.widget.dragging { cursor: grabbing; box-shadow: var(--shadow-lg); }
.canvas-empty { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 8px; padding: 16px; text-align: center; color: var(--muted); font-size: 15px; pointer-events: none; }
.canvas-empty strong { color: var(--ink); font-size: 18px; }
.widget-toolbar { position: absolute; z-index: 30; display: flex; align-items: center; gap: 2px; padding: 3px; background: rgba(255,255,255,.97); border: 1px solid var(--line-strong); border-radius: 11px; box-shadow: var(--shadow-md); }
.wt-title { max-width: 160px; padding: 0 10px; height: 32px; border-radius: 8px; font: 600 13px/32px var(--font); color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wt-title:hover, .wt-btn:hover { background: var(--cloud); }
.wt-grip { width: 28px; height: 32px; display: grid; place-items: center; color: var(--muted); font-size: 18px; cursor: grab; touch-action: none; border-radius: 8px; }
.wt-grip.on { background: var(--signal-soft); color: var(--signal-ink); } /* waiting for a tap on the board */
.wt-btn { width: 34px; height: 32px; border-radius: 8px; display: grid; place-items: center; color: var(--muted); font-size: 17px; }
.wt-btn:hover { color: var(--ink); }
.settings-float { position: absolute; top: 62px; right: 20px; z-index: 50; }
.screen-picker { width: min(480px, 92vw); max-height: 78dvh; margin: auto; border-radius: 16px; border: none; padding: 0 16px 16px; color: var(--ink); background: var(--paper); box-shadow: var(--shadow-lg); overscroll-behavior: contain; scroll-padding-top: 80px; }
.screen-picker::backdrop { background: rgba(15,21,38,.42); }
.screen-picker header { background: var(--paper); display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; padding: 12px 0; font-size: 20px; }
.screen-picker button { min-height: 44px; }
.screen-picker > button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 58px; font: 600 17px/1.3 var(--font-head); text-align: left; padding: 8px; border-radius: 9px; overflow-wrap: anywhere; }
.screen-picker b { min-width: 2em; color: var(--signal-ink); }
.screen-picker > button[aria-current], .screen-picker > button:hover { background: var(--signal-soft); }
.present-bar { max-width: calc(100% - 40px); flex-wrap: wrap; position: absolute; z-index: 40; display: flex; gap: 8px; pointer-events: none; } /* its corner: barStyle */
.present-bar > * { pointer-events: auto; } /* taps between the buttons, or on them faded away, reach the board */
.present-btn.corner { position: absolute; top: 16px; right: 20px; z-index: 40; }
.present-btn { min-height: 44px; display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 999px; background: var(--signal); color: #fff; font-weight: 600; font-size: 13px; box-shadow: var(--shadow-md); }
.present-btn:hover { background: var(--signal-ink); }
.present-btn.exit { background: rgba(19,23,34,.86); } /* fully legible while shown; it fades away when the mouse is idle */
.present-btn:is(.jump-btn,.shade-btn,.draw-btn,.spot-btn) { background: rgba(19,23,34,.8); }
.present-btn.draw-btn[aria-pressed="true"] { background: var(--signal); }
.present-btn.shade-btn[aria-pressed='true'] { background: var(--signal); }

.present-btn.spot-btn[aria-pressed='true'] { background: var(--signal); }
.spotlight { position: absolute; inset: 0; z-index: 899; pointer-events: none; }
.shade { position: absolute; left: 0; right: 0; bottom: 0; z-index: 900; background: repeating-linear-gradient(180deg, #2a2f38 0 34px, #262b33 34px 36px); box-shadow: 0 -6px 18px rgba(0,0,0,.35); }
.shade-grip { position: absolute; top: -26px; left: 50%; transform: translateX(-50%); width: 160px; height: 52px; display: grid; place-items: center; cursor: ns-resize; touch-action: none; }
.shade-grip span { width: 120px; height: 14px; border-radius: 999px; background: #e8e3d8; box-shadow: 0 2px 6px rgba(0,0,0,.4); }
.shade-grip:focus-visible span { outline: 3px solid var(--signal); outline-offset: 3px; }
.present-btn.exit:hover { opacity: 1; }
.nav-arrow { position: absolute; bottom: 12px; width: 52px; height: 52px; border-radius: 50%; background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow-md); color: var(--ink); font-size: 18px; display: grid; place-items: center; z-index: 30; }
.nav-arrow:hover { background: var(--lavender); }
.nav-arrow.prev { left: 20px; }
.nav-arrow.next { right: 20px; }
.presenting .nav-arrow { background: rgba(19,23,34,.8); color: white; font-size: 24px; }
.presenting .nav-arrow:hover { opacity: 1; }
.presenting .nav-arrow, .presenting .present-btn { transition: opacity .4s; }
.idle .nav-arrow:not(:focus-visible), .idle .present-btn:not(:focus-visible) { opacity: 0; pointer-events: none; }
@media (any-pointer: coarse) {
  .idle .nav-arrow:not(:focus-visible) { opacity: .82; pointer-events: auto; }
}
.idle { cursor: none; }
/* the ink: what's drawn sits over every tool (and lets taps through); the pen's layer catches the pen */
.ink-base { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1999; pointer-events: none; }
.annotation-layer { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2000; cursor: crosshair; touch-action: none; }
.annotation-layer.with-eraser { cursor: cell; }
.lock-overlay { position: absolute; inset: 0; z-index: 999; background: transparent; touch-action: none; }
.widget.point-lock { animation: point-lock .9s ease-out; }
@keyframes point-lock { 0%, 60% { box-shadow: 0 0 0 6px var(--signal); } 100% { box-shadow: 0 0 0 6px transparent; } }
/* a file dragged over the board: the board says where it will go */
.drop-hint { position: absolute; inset: 10px; z-index: 50; border: 3px dashed var(--signal); border-radius: 18px; background: rgba(43, 92, 230, .06); display: grid; place-items: center; pointer-events: none; }
.drop-hint span { padding: 10px 18px; border-radius: 999px; background: var(--signal); color: #fff; font: 700 15px/1.2 var(--font); box-shadow: var(--shadow-md); }
/* the pen's tools take the dock's place at the bottom, within reach at a smartboard */
.annotate-bar { position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%); z-index: 60; display: flex; align-items: center; gap: 8px; max-width: calc(100% - 24px); overflow-x: auto; background: var(--surface); border: 1px solid var(--line); border-radius: 18px; padding: 7px 10px; box-shadow: var(--shadow-lg); }
.ann-tools, .ann-colours { display: flex; align-items: center; gap: 4px; flex: none; }
.ann-tool { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 64px; padding: 6px 8px 5px; border-radius: 12px; color: var(--ink); font: 600 11.5px/1.1 var(--font); white-space: nowrap; }
.ann-tool:hover { background: var(--cloud); }
.ann-tool[aria-pressed="true"] { background: var(--signal-soft, #E8EEFD); color: var(--signal-ink); box-shadow: inset 0 0 0 1.5px var(--signal); }
.ann-sep { width: 1px; align-self: stretch; margin: 4px 2px; background: var(--line); flex: none; }
.ann-color { width: 30px; height: 30px; border-radius: 50%; border: 2px solid var(--surface); box-shadow: 0 0 0 1px var(--line-strong); cursor: pointer; flex: none; }
.ann-color.on { box-shadow: 0 0 0 2.5px var(--ink); }
.ann-btn { flex: none; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); font: 600 13px/1 var(--font); white-space: nowrap; }
.ann-btn:hover:not(:disabled) { background: var(--cloud); }
.ann-btn:disabled { opacity: .45; cursor: default; }
.ann-btn.done { background: var(--ink); border-color: var(--ink); color: #fff; }
.ann-btn.done:hover { background: #2A3142; }
.find-btn { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 9px; background: var(--cloud); color: var(--muted); font: 600 13px/1 var(--font); flex: none; }
.find-btn:hover { color: var(--ink); }
.proj-on { align-self: center; padding: 4px 10px; border-radius: 999px; background: var(--green-soft); color: var(--green-ink); font-size: 12.5px; font-weight: 700; }
</style>
