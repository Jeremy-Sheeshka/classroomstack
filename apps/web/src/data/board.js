// Everything StackView needs about one stack: its screens, the widgets on them, and every board
// action (add, move, delete with undo, z-order, screens). Stays live as the store changes.
import { ref, computed, watch, onUnmounted } from 'vue';
import { TOOL_BY_TYPE } from '@classroomstack/catalog';
import { repo, store } from './repo.js';
import { act, actWithUndo } from './status.js';
import { t, tx } from '../kit/i18n.js';

const PLACEMENT = ['x', 'y', 'w', 'h', 'z', 'rotation', 'locked', 'title', 'screenId', 'version', 'updatedAt', 'trashedAt'];

function mergeInto(target, doc) {
  for (const k of PLACEMENT) target[k] = doc[k];
  if (JSON.stringify(target.data) !== JSON.stringify(doc.data)) target.data = doc.data;
}

export function useBoard(stackIdRef) {
  const stack = ref(null);
  const screens = ref([]);
  const widgets = ref([]);
  const currentScreenId = ref(null);
  const loaded = ref(false);
  let screenTimer = null;

  async function loadScreens() {
    const sid = stackIdRef.value;
    if (!sid) return;
    screens.value = await repo.screens.list(sid);
    if (!screens.value.some((s) => s.id === currentScreenId.value)) currentScreenId.value = screens.value[0]?.id ?? null;
  }

  async function load() {
    const sid = stackIdRef.value;
    loaded.value = false;
    if (!sid) { stack.value = null; screens.value = []; widgets.value = []; return; }
    stack.value = (await repo.stacks.get(sid)) || null;
    await loadScreens();
    widgets.value = await repo.widgets.list(sid);
    loaded.value = true;
  }

  const off = store.subscribe((e) => {
    const sid = stackIdRef.value;
    if (!sid) return;
    if (e.coll === 'widgets') {
      const i = widgets.value.findIndex((w) => w.id === e.id);
      const gone = e.kind === 'remove' || !e.doc || e.doc.trashedAt || e.doc.stackId !== sid;
      if (gone) { if (i >= 0) widgets.value.splice(i, 1); return; }
      if (i >= 0) mergeInto(widgets.value[i], e.doc);
      else widgets.value.push(e.doc);
    } else if (e.coll === 'stacks' && e.id === sid && e.doc) {
      stack.value = e.doc;
    } else if (e.coll === 'screens') {
      clearTimeout(screenTimer);
      screenTimer = setTimeout(loadScreens, 16);
    }
  });
  onUnmounted(() => { off(); clearTimeout(screenTimer); });
  watch(stackIdRef, load, { immediate: true });

  const currentScreen = computed(() => screens.value.find((s) => s.id === currentScreenId.value) || null);
  /** The background shown: this screen's own, else the stack's. */
  const background = computed(() => (currentScreen.value && currentScreen.value.background) || (stack.value && stack.value.background) || null);
  const visibleWidgets = computed(() =>
    widgets.value
      .filter((w) => w.screenId === currentScreenId.value || w.screenId === null)
      .sort((a, b) => a.z - b.z),
  );
  const nameOf = (type) => (TOOL_BY_TYPE[type] ? tx(TOOL_BY_TYPE[type].name) : t('undo.widget'));

  // ---- widgets
  function addWidget(type, opts = {}) {
    const def = TOOL_BY_TYPE[type] || { w: 240, h: 160 };
    return act(t('undo.addWidget', { name: nameOf(type) }), () => repo.widgets.add({
      stackId: stackIdRef.value,
      screenId: opts.everyScreen ? null : currentScreenId.value,
      type,
      w: opts.w ?? def.w,
      h: opts.h ?? def.h,
      x: opts.x,
      y: opts.y,
      title: opts.title ?? null,
      data: opts.data,
    }));
  }
  /** Save a widget's position/size after the teacher lets go of it. */
  function commitPlacement(w) {
    return act(t('undo.moveWidget', { name: nameOf(w.type) }), () => repo.widgets.place(w.id, { x: w.x, y: w.y, w: w.w, h: w.h }));
  }
  function removeWidget(w) {
    return actWithUndo(t('undo.deleteWidget', { name: nameOf(w.type) }), () => repo.widgets.trash(w.id), t('undo.widgetDeleted', { name: nameOf(w.type) }));
  }
  const duplicateWidget = (w) => act(t('undo.duplicateWidget', { name: nameOf(w.type) }), () => repo.widgets.duplicate(w.id));
  const bringToFront = (w) => act(t('undo.toFront'), () => repo.widgets.bringToFront(w.id));
  const sendToBack = (w) => act(t('undo.toBack'), () => repo.widgets.sendToBack(w.id));
  const setLocked = (w, locked) => act(locked ? t('undo.lockWidget') : t('undo.unlockWidget'), () => repo.widgets.update(w.id, { locked }));
  const setTitle = (w, title) => act(t('undo.renameWidget'), () => repo.widgets.update(w.id, { title: title || null }));
  const setEveryScreen = (w, every) => act(every ? t('undo.everyScreen') : t('undo.thisScreen'), () => repo.widgets.update(w.id, { screenId: every ? null : currentScreenId.value }));

  // ---- screens
  async function addScreen() {
    const s = await act(t('undo.addScreen'), () => repo.screens.create(stackIdRef.value, { title: (n) => t('stack.screenNumber', { n }) }));
    if (s) { await loadScreens(); currentScreenId.value = s.id; }
    return s;
  }
  const renameScreen = (s, title) => act(t('undo.renameScreen'), () => repo.screens.update(s.id, { title }));
  async function duplicateScreen(s) {
    const copy = await act(t('undo.duplicateScreen'), () => repo.screens.duplicate(s.id));
    if (copy) { await loadScreens(); currentScreenId.value = copy.id; widgets.value = await repo.widgets.list(stackIdRef.value); }
    return copy;
  }
  async function deleteScreen(s) {
    const idx = screens.value.findIndex((x) => x.id === s.id);
    const r = await actWithUndo(t('undo.deleteScreen'), () => repo.screens.trash(s.id), t('undo.screenDeleted', { title: s.title }));
    if (r && currentScreenId.value === s.id) {
      await loadScreens();
      currentScreenId.value = screens.value[Math.max(0, idx - 1)]?.id ?? null;
    }
    return r;
  }
  const moveScreen = (screen, offset) => act(t('undo.reorderScreens'), () => repo.screens.move(screen.stackId, screen.id, offset));

  function goToScreen(offset) {
    const i = screens.value.findIndex((s) => s.id === currentScreenId.value);
    const next = screens.value[i + offset];
    if (next) { currentScreenId.value = next.id; return true; }
    return false;
  }

  return {
    stack, screens, widgets, currentScreenId, currentScreen, background, visibleWidgets, loaded, reload: load,
    addWidget, commitPlacement, removeWidget, duplicateWidget, bringToFront, sendToBack, setLocked, setTitle, setEveryScreen,
    addScreen, renameScreen, duplicateScreen, deleteScreen, moveScreen, goToScreen,
  };
}
