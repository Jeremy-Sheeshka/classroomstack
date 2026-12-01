<script setup>
// Visual timer: a coloured disc that shrinks as time passes, or a sand timer whose sand runs down, so
// even non-readers can see how much time is left. Tap it to start or pause.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useCountdown, formatMs } from '../../kit/countdown.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { durationMs: 5 * 60000, label: '', sound: 'chime', countUp: false, colour: '#2B5CE6', look: 'disc', endsAt: null, remainingMs: null });
const { running, leftMs, finished, fraction, toggle, reset, nudge } = useCountdown(s);

// pie slice for the remaining fraction (12 o'clock, clockwise)
const slice = computed(() => {
  const f = fraction.value;
  if (f >= 0.9999) return 'M50 50 m-46 0 a46 46 0 1 0 92 0 a46 46 0 1 0 -92 0';
  if (f <= 0) return '';
  const a = f * 2 * Math.PI;
  const x = 50 + 46 * Math.sin(a), y = 50 - 46 * Math.cos(a);
  return `M50 50 L50 4 A46 46 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(3)} ${y.toFixed(3)} Z`;
});
const minutes = computed(() => Math.round(s.durationMs / 60000));
// sand timer: the top bulb holds what's left, the bottom what's gone (each a triangle of sand)
const sandTop = computed(() => { const h = 40 * fraction.value; return `M${50 - h * 0.85},${48 - h} L${50 + h * 0.85},${48 - h} L50,48 Z`; });
const sandBottom = computed(() => { const h = 40 * (1 - fraction.value); return `M14,92 L86,92 L${50 + 36 - h * 0.9},${92 - h} L${50 - 36 + h * 0.9},${92 - h} Z`; });
</script>

<template>
  <div class="vt w-fill" :class="{ finished }">
    <div v-if="s.label" class="w-label">{{ s.label }}</div>
    <button class="disc" :aria-label="t(running ? 'widgets.timer.pauseLeft' : 'widgets.timer.startLeft', { time: formatMs(leftMs) })" @click="toggle">
      <svg v-if="s.look === 'sand'" viewBox="0 0 100 100" class="sand">
        <path d="M10,4 L90,4 L90,8 L56,48 L56,52 L90,92 L90,96 L10,96 L10,92 L44,52 L44,48 L10,8 Z" fill="var(--cloud)" stroke="var(--line-strong)" stroke-width="1.2" />
        <path v-if="fraction > 0" :d="sandTop" :fill="s.colour" />
        <path :d="sandBottom" :fill="s.colour" />
        <line v-if="running && fraction > 0" x1="50" y1="48" x2="50" y2="91" :stroke="s.colour" stroke-width="1.6" stroke-dasharray="2 2.5" class="stream" />
        <rect x="6" y="1" width="88" height="5" rx="2" fill="#8A5A2B" />
        <rect x="6" y="94" width="88" height="5" rx="2" fill="#8A5A2B" />
      </svg>
      <svg v-else viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="var(--cloud)" stroke="var(--line-strong)" stroke-width="1" />
        <path v-if="slice" :d="slice" :fill="s.colour" />
        <g v-for="i in 12" :key="i" :transform="`rotate(${i * 30} 50 50)`"><line x1="50" y1="3" x2="50" y2="7" stroke="var(--ink)" stroke-width="1.2" /></g>
        <circle cx="50" cy="50" r="3" fill="var(--ink)" />
      </svg>
    </button>
    <div class="time">{{ finished ? t('widgets.timer.done') : formatMs(leftMs) }}</div>
    <div class="w-row">
      <button class="w-btn round" :aria-label="t('widgets.timer.less')" @click="nudge(-60000)">−</button>
      <button class="w-btn" @click="toggle">{{ running ? t('widgets.timer.pause') : t('widgets.timer.start') }}</button>
      <button class="w-btn" :disabled="!running && s.remainingMs === null" @click="reset">{{ t('widgets.common.reset') }}</button>
      <button class="w-btn round" :aria-label="t('widgets.timer.more')" @click="nudge(60000)">+</button>
    </div>
    <div v-if="!running && s.remainingMs === null" class="w-muted">{{ t('widgets.timer.minutes', { n: minutes }) }}</div>
  </div>
</template>

<style scoped>
.vt { gap: 2cqmin; }
.disc { width: min(78cqw, 56cqh); aspect-ratio: 1; flex: none; border-radius: 50%; }
.disc svg { width: 100%; height: 100%; display: block; }
.stream { animation: fall .6s linear infinite; }
@keyframes fall { to { stroke-dashoffset: -9; } }
@media (prefers-reduced-motion: reduce) { .stream { animation: none; } }
.time { font: 800 clamp(13px, 8cqmin, 70px)/1 var(--font-head); font-variant-numeric: tabular-nums; }
.finished .time { color: var(--red); }
</style>
