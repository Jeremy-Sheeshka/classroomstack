// Shared countdown logic for the Timer and Visual timer. The state stores when the countdown ends
// (endsAt), so it keeps going across screen changes and reloads; paused time is remainingMs.
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { playSound } from './audio.js';

export function formatMs(ms) {
  const over = ms < 0;
  const t = Math.ceil(Math.abs(ms) / 1000);
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
  const body = h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return (over ? '+' : '') + body;
}

/** s: reactive widget state with durationMs, endsAt, remainingMs, sound, countUp */
export function useCountdown(s) {
  const now = ref(Date.now());
  let tick = null;
  const running = computed(() => s.endsAt !== null);
  const leftMs = computed(() => (running.value ? s.endsAt - now.value : (s.remainingMs ?? s.durationMs)));
  const finished = computed(() => leftMs.value <= 0 && (running.value || s.remainingMs !== null));
  const fraction = computed(() => Math.max(0, Math.min(1, leftMs.value / Math.max(1, s.durationMs))));

  const startTicking = () => { if (!tick) tick = setInterval(() => { now.value = Date.now(); }, 200); };
  const stopTicking = () => { clearInterval(tick); tick = null; };
  watch(running, (r) => (r ? startTicking() : stopTicking()), { immediate: true });
  onUnmounted(stopTicking);

  function start() {
    const left = s.remainingMs !== null && s.remainingMs > 0 ? s.remainingMs : s.durationMs;
    s.endsAt = Date.now() + left;
    s.remainingMs = null;
    now.value = Date.now();
  }
  function pause() {
    const left = s.endsAt - Date.now();
    s.remainingMs = s.countUp ? left : Math.max(0, left);
    s.endsAt = null;
  }
  function reset() { s.endsAt = null; s.remainingMs = null; }
  function toggle() { if (running.value) pause(); else start(); }
  function nudge(deltaMs) {
    if (running.value) { s.endsAt += deltaMs; return; }
    const base = s.remainingMs ?? s.durationMs;
    const next = Math.max(5000, base + deltaMs);
    if (s.remainingMs !== null) s.remainingMs = next; else s.durationMs = next;
  }

  // Ring once, when time runs out while this widget is showing.
  let rangFor = null;
  onMounted(() => { if (finished.value) rangFor = s.endsAt; });
  watch(finished, (f) => {
    if (f && running.value && rangFor !== s.endsAt) {
      rangFor = s.endsAt;
      playSound(s.sound || 'chime');
      if (!s.countUp) pause();
    }
  });

  return { now, running, leftMs, finished, fraction, start, pause, reset, toggle, nudge };
}
