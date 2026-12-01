// Things that show over every view: a quick timer started with a number key while presenting. Kept in
// this browser's storage so it survives a reload and shows in a projector window too. (Routines'
// timers and messages are worked out from the clock in routines.js.)
import { reactive } from 'vue';

const KEY = 'cs.quickTimer';
function read() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.endsAt > Date.now() - 10_000 ? v : null; } catch { return null; }
}
function write(v) {
  try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* private window: this window only */ }
}

/**
 * quick: { startedAt, endsAt, minutes } while a quick timer runs (and for a moment after it ends).
 * music: true while the shared music player plays (data/music.js sets it), so the shell shows its controls.
 * birthdays: names of students whose birthday is today (App fills it from the class lists).
 */
export const overlays = reactive({ quick: read(), music: false, birthdays: [] });

if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) overlays.quick = read(); });

/** Start (or restart) the quick timer for some minutes. */
export function startQuickTimer(minutes) {
  const now = Date.now();
  overlays.quick = { startedAt: now, endsAt: now + minutes * 60_000, minutes };
  write(overlays.quick);
}
/** Add or take away time (never below 10 seconds left). */
export function nudgeQuickTimer(ms) {
  const q = overlays.quick;
  if (!q) return;
  overlays.quick = { ...q, endsAt: Math.max(Date.now() + 10_000, q.endsAt + ms) };
  write(overlays.quick);
}
export function stopQuickTimer() {
  overlays.quick = null;
  write(null);
}
