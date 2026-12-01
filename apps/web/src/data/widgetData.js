// How a widget saves its own state (scores, text, timer settings...). Never moves the widget,
// and isn't recorded for undo (undo is for board edits like add, move and delete).
import { repo } from './repo.js';
import { act, status } from './status.js';

const pending = new Map(); // widget id -> { timer, patch }, or any other key -> { timer, run }

/** Save immediately. */
export async function saveWidgetData(widget, patch) {
  Object.assign(widget.data || (widget.data = {}), patch);
  return act(null, () => repo.widgets.patchData(widget.id, patch));
}

/** True while a change to this widget is waiting for its short save delay. */
export const isPending = (id) => pending.has(id);
/** The keys (and values) of a widget's change that is waiting to be saved. */
export const pendingPatch = (id) => (pending.get(id) || {}).patch;

/** Save after a short pause, so typing or dragging writes once instead of on every change. */
export function saveWidgetDataSoon(widget, patch, wait = 120) {
  Object.assign(widget.data || (widget.data = {}), patch);
  const prev = pending.get(widget.id);
  const merged = Object.assign(prev ? prev.patch : {}, patch);
  clearTimeout(prev && prev.timer);
  const timer = setTimeout(() => flush(widget.id), wait);
  pending.set(widget.id, { timer, patch: merged });
  status.pending = pending.size;
}

function flush(id) {
  const p = pending.get(id);
  if (!p) return;
  clearTimeout(p.timer);
  pending.delete(id);
  status.pending = pending.size;
  act(null, p.run || (() => repo.widgets.patchData(id, p.patch)));
}

/**
 * Any other save that should wait for typing to stop (a lesson, a note). It is tracked like a
 * widget's save: it counts as unsaved work, and it's written at once if the page is hidden or closed.
 */
export function saveSoon(key, run, wait = 500) {
  const prev = pending.get(key);
  clearTimeout(prev && prev.timer);
  pending.set(key, { timer: setTimeout(() => flush(key), wait), run });
  status.pending = pending.size;
}
/** Write one waiting save now (leaving the editor). */
export const saveNow = (key) => flush(key);
/** Forget a waiting save (the thing was deleted). */
export function dropSave(key) {
  const p = pending.get(key);
  if (!p) return;
  clearTimeout(p.timer);
  pending.delete(key);
  status.pending = pending.size;
}

/** Write every waiting change now (the page is being hidden, closed or reloaded). */
export function flushPendingSaves() {
  for (const id of [...pending.keys()]) flush(id);
}

/** Write every waiting change, then resolve once all of them have reached storage. */
export function whenSaved() {
  flushPendingSaves();
  return new Promise((resolve) => {
    const check = () => (status.saving || status.pending ? setTimeout(check, 20) : resolve());
    check();
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPendingSaves);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushPendingSaves(); });
}
