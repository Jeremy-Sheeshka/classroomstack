<script setup>
// Traffic light: tap a light to switch it on. Each light can say what it means in your room.
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { light: 'off', labelRed: t('widgets.traffic.red'), labelYellow: t('widgets.traffic.yellow'), labelGreen: t('widgets.traffic.green') });
const LIGHTS = [
  { key: 'red', label: () => s.labelRed, on: '#FF4D4D' },
  { key: 'yellow', label: () => s.labelYellow, on: '#FFC73A' },
  { key: 'green', label: () => s.labelGreen, on: '#2BD46F' },
];
function set(k) { s.light = s.light === k ? 'off' : k; }
</script>

<template>
  <div class="tl w-fill">
    <div class="housing" role="radiogroup" :aria-label="t('widgets.traffic.title')">
      <button v-for="l in LIGHTS" :key="l.key" class="lamp" role="radio" :aria-checked="s.light === l.key" :aria-label="l.label()"
        :style="{ background: s.light === l.key ? l.on : '#3a3a44', boxShadow: s.light === l.key ? `0 0 6cqmin ${l.on}` : 'none' }" @click="set(l.key)"></button>
    </div>
    <div class="caption" aria-live="polite">{{ (LIGHTS.find((l) => l.key === s.light) || { label: () => '' }).label() }}</div>
  </div>
</template>

<style scoped>
.tl { gap: 2cqmin; }
.housing { display: flex; flex-direction: column; align-items: center; justify-content: space-evenly; height: min(76cqh, 210cqw); padding: 2.5cqh 3.5cqh; background: #1d1f27; border-radius: 6cqmin; }
.lamp { height: 28%; aspect-ratio: 1; border-radius: 50%; transition: background .15s, box-shadow .15s; }
.caption { font: 800 clamp(11px, 6cqmin, 44px)/1.15 var(--font-head); min-height: 1.15em; }
@media (prefers-reduced-motion: reduce) { .lamp { transition: none; } }
</style>
