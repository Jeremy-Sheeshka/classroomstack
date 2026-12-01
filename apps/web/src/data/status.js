// Save status and toasts: every change a teacher makes goes through act(), so failures are never silent.
import { t } from '../kit/i18n.js';
import { reactive } from 'vue';
import { history } from './repo.js';

// saving: writes in flight; pending: widget changes waiting for their short save delay.
export const status = reactive({ saving: 0, pending: 0, lastSavedAt: null, error: null, toasts: [] });

let nextId = 0;

// How long a toast stays: an error until it's dismissed (nobody misses one by looking away); one with an
// action (Undo) 10 s, waiting while the pointer or the keyboard is on it; anything else 5 s.
const timers = new Map(); // id -> { left, from, handle }
function countDown(id) {
  const x = timers.get(id);
  if (!x || x.handle) return;
  x.from = Date.now();
  x.handle = setTimeout(() => dismiss(id), x.left);
}
/** The pointer or the keyboard is on a toast: it waits. */
export function holdToast(id) {
  const x = timers.get(id);
  if (!x || !x.handle) return;
  clearTimeout(x.handle);
  x.handle = null;
  x.left = Math.max(2000, x.left - (Date.now() - x.from));
}
export const releaseToast = countDown;

/** Show a short message. opts: { kind: 'info'|'error'|'success', actionLabel, action, timeout } */
export function toast(message, opts = {}) {
  const item = { id: ++nextId, message, kind: opts.kind || 'info', actionLabel: opts.actionLabel || null, action: opts.action || null };
  status.toasts.push(item);
  if (status.toasts.length > 4) dismiss(status.toasts[0].id);
  const timeout = opts.timeout ?? (opts.kind === 'error' ? 0 : item.action ? 10000 : 5000);
  if (timeout) { timers.set(item.id, { left: timeout, from: 0, handle: null }); countDown(item.id); }
  return item.id;
}

export function dismiss(id) {
  const x = timers.get(id);
  if (x) { clearTimeout(x.handle); timers.delete(id); }
  const i = status.toasts.findIndex((item) => item.id === id);
  if (i >= 0) status.toasts.splice(i, 1);
}

/** Plain-language message for an error from the data layer. */
export function friendlyError(e) {
  switch (e && e.name) {
    case 'StorageFullError': return t('errors.storageFull');
    case 'ConflictError': return t('errors.conflict');
    case 'ValidationError': return t('errors.invalid', { why: (e.issues && e.issues[0]) || e.message });
    case 'NotFoundError': return t('errors.notFound');
    default: return t('errors.saving');
  }
}

// How to make a backup, for the out-of-space message. The app registers it at start (backups.js
// imports this file, so importing it back here would make a cycle).
let backupNow = null;
export function setBackupAction(fn) { backupNow = fn; }

/** Tell the teacher a change failed, in plain words. Running out of space offers a way out. */
export function reportError(e) {
  if (e && e.name === 'StorageFullError') {
    const offer = backupNow ? { actionLabel: t('errors.backupNow'), action: () => backupNow() } : {};
    return toast(t('errors.storageFull'), { kind: 'error', timeout: 0, ...offer });
  }
  return toast(friendlyError(e), { kind: 'error' });
}

let lastUnexpected = 0;
/** An error nothing else caught (a bug). One calm message at most every 10 seconds; details go to the console. */
export function reportUnexpected(err) {
  if (err && err.name === 'StorageFullError') { reportError(err); return; }
  const now = Date.now();
  if (now - lastUnexpected < 10000) return;
  lastUnexpected = now;
  toast(t('errors.unexpected'), { kind: 'error' });
}

/**
 * Run a change. With a label it is recorded for undo (board edits); without one it isn't
 * (e.g. a timer ticking or a score changing). Errors become a toast; returns undefined on failure.
 */
export async function act(label, fn) {
  status.saving++;
  try {
    const result = label ? await history.record(label, fn) : await fn();
    status.lastSavedAt = new Date();
    status.error = null;
    return result;
  } catch (e) {
    status.error = e;
    console.error('[classroomstack]', label || 'save', (e && e.name) + ': ' + (e && e.message), e && e.stack);
    reportError(e);
    return undefined;
  } finally {
    status.saving--;
  }
}

/** Do something undoable and offer Undo in a toast. */
export async function actWithUndo(label, fn, message) {
  const result = await act(label, fn);
  if (status.error === null) toast(message || label, { actionLabel: t('errors.undo'), action: () => history.undo() });
  return result;
}
