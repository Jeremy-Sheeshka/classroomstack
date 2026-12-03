<script setup>
// Countdown timer. It stores when it will end (not a ticking number), so it keeps counting when
// the teacher switches screens or reloads, and rings when time is up.
import { ref, computed, inject } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useCountdown, formatMs } from '../../kit/countdown.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const classFacing = inject('classFacing', false);
const s = useWidgetState(props, {
  durationMs: 5 * 60000,
  label: '',
  sound: 'chime',
  countUp: true,      // keep counting past zero (shown in red) so you can see how far over you are
  endsAt: null,       // epoch ms when running
  remainingMs: null,  // ms left when paused (null = reset)
});

const { running, leftMs, finished, start, pause, reset, nudge } = useCountdown(s);
const warning = computed(() => !finished.value && leftMs.value <= 10000 && running.value);
const display = computed(() => (finished.value && !s.countUp ? '00:00' : formatMs(leftMs.value)));
function setMinutes(m) { reset(); s.durationMs = Math.round(m * 60000); }

// tap the time (while stopped) to type a new one: "5", "2:30", "90s"
const editing = ref(false);
const draft = ref('');
const input = ref(null);
function edit() {
  if (running.value) return;
  draft.value = formatMs(s.remainingMs ?? s.durationMs);
  editing.value = true;
  setTimeout(() => input.value && input.value.select(), 0);
}
function parseTime(text) {
  const v = text.trim().toLowerCase();
  if (/^\d+(\.\d+)?\s*s$/.test(v)) return parseFloat(v) * 1000;
  if (/^\d+(\.\d+)?\s*(m|min)?$/.test(v)) return parseFloat(v) * 60000;
  const parts = v.split(':').map((x) => parseInt(x, 10));
  if (parts.some(Number.isNaN)) return null;
  if (parts.length === 2) return (parts[0] * 60 + parts[1]) * 1000;
  if (parts.length === 3) return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
  return null;
}
function commitEdit() {
  const ms = parseTime(draft.value);
  editing.value = false;
  if (ms && ms >= 1000 && ms <= 24 * 3600000) { reset(); s.durationMs = ms; }
}
const PRESETS = [1, 2, 3, 5, 10, 15];
const presetMinutes = computed(() => s.durationMs / 60000);
</script>

<template>
  <div class="timer w-fill" :class="{ finished, warning, 'class-facing': classFacing }">
    <div v-if="s.label" class="w-label timer-label">{{ s.label }}</div>
    <input v-if="editing" ref="input" v-model="draft" class="timer-edit w-input" :aria-label="t('widgets.timer.setLabel')" @keydown.enter="commitEdit" @keydown.esc="editing = false" @blur="commitEdit" />
    <button v-else class="timer-digits" :aria-label="t(running ? 'widgets.timer.left' : 'widgets.timer.leftTap', { time: display })" :title="running ? '' : t('widgets.timer.tapToType')" @click="edit">{{ display }}</button>
    <div v-if="finished" class="timer-done" role="status">{{ t('widgets.timer.done') }}</div>
    <div class="w-row">
      <button class="w-btn round" :aria-label="t('widgets.timer.less')" @click="nudge(-60000)">−</button>
      <button v-if="!running" class="w-btn primary" @click="start">{{ s.remainingMs !== null && !finished ? t('widgets.timer.resume') : t('widgets.timer.start') }}</button>
      <button v-else class="w-btn primary" @click="pause">{{ t('widgets.timer.pause') }}</button>
      <button class="w-btn" :disabled="!running && s.remainingMs === null" @click="reset">{{ t('widgets.common.reset') }}</button>
      <button class="w-btn round" :aria-label="t('widgets.timer.more')" @click="nudge(60000)">+</button>
    </div>
    <div v-if="!classFacing && !running && s.remainingMs === null" class="w-row presets">
      <button v-for="m in PRESETS" :key="m" class="w-btn preset" :class="{ on: presetMinutes === m }" :aria-pressed="presetMinutes === m" @click="setMinutes(m)">{{ m }} min</button>
    </div>
  </div>
</template>

<style scoped>
.timer { gap: 2.5cqmin; transition: background .3s; }
.class-facing .w-row .w-btn { min-height: clamp(34px, 23cqmin, 64px); min-width: clamp(34px, 23cqmin, 64px); }
.timer-label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.timer-digits { font: 800 min(26cqw, 44cqh)/1 var(--font-head); font-variant-numeric: tabular-nums; letter-spacing: -.03em; color: var(--ink); padding: 0 .1em; border-radius: .12em; }
.timer-digits:hover { background: var(--cloud); }
.timer-edit { font-size: min(14cqw, 22cqh); width: 70%; text-align: center; font-variant-numeric: tabular-nums; }
.warning .timer-digits { color: var(--orange-ink); }
.finished .timer-digits { color: var(--red); }
.finished { background: var(--red-soft); animation: timer-flash 1s ease-in-out 3; }
.timer-done { font: 800 clamp(12px, 7cqmin, 40px)/1 var(--font-head); color: var(--red-ink); }
.presets .preset { font-size: clamp(10px, 4cqmin, 20px); min-height: 1.9em; padding: .35em .6em; }
.preset.on { border-color: var(--signal); color: var(--signal-ink); background: var(--signal-soft); }
@keyframes timer-flash { 50% { background: #FFD5D5; } }
@media (prefers-reduced-motion: reduce) { .finished { animation: none; } }
</style>
