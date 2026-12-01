<script setup>
// Cover: a card to lay over part of the board (an answer, a picture, the next step) that hides what's
// under it until you tap it. Then it lifts away, leaving only a small button to cover it again. Its
// words and colour are in its settings. It has no card of its own behind it (clear in the catalog).
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { label: '', colour: '#2B5CE6', revealed: false });
// white words on a dark colour, dark words on a light one (whichever has more contrast)
const ink = computed(() => {
  const hex = /^#[0-9a-f]{6}$/i.test(s.colour) ? s.colour : '#2B5CE6';
  const lin = (i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const l = 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5);
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.068 ? '#fff' : '#1D2530'; // 0.068: #1D2530's luminance + 0.05
});
</script>

<template>
  <div class="cv">
    <button v-if="!s.revealed" class="card" :style="{ background: s.colour, color: ink }" :aria-label="t('widgets.cover.reveal', { label: s.label || t('widgets.cover.hidden') })" @click="s.revealed = true">
      <span class="label">{{ s.label || '?' }}</span>
      <span class="hint">{{ t('widgets.cover.tap') }}</span>
    </button>
    <button v-else class="again" :aria-label="t('widgets.cover.again')" :title="t('widgets.cover.again')" @click="s.revealed = false">↺</button>
  </div>
</template>

<style scoped>
.cv { position: relative; width: 100%; height: 100%; }
.card { width: 100%; height: 100%; border: none; border-radius: 2cqmin; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.5cqmin; cursor: pointer;
  background-image: repeating-linear-gradient(45deg, rgba(255, 255, 255, .07) 0 12px, transparent 12px 24px); box-shadow: 0 1cqmin 3cqmin rgba(0, 0, 0, .18); animation: drop .25s ease; }
.label { font: 800 clamp(18px, 16cqmin, 140px)/1.05 var(--font-head); text-align: center; padding: 0 4cqmin; overflow-wrap: anywhere; }
.hint { font: 600 clamp(10px, 4cqmin, 22px)/1.2 var(--font); }
.again { position: absolute; top: 1cqmin; right: 1cqmin; width: clamp(28px, 9cqmin, 52px); aspect-ratio: 1; border-radius: 50%; border: 2px solid var(--line-strong); background: var(--surface); color: var(--ink); font: 700 clamp(14px, 5cqmin, 28px)/1 var(--font); box-shadow: var(--shadow-md); }
.card:focus-visible, .again:focus-visible { outline: 4px solid var(--ink); outline-offset: 2px; }
@keyframes drop { from { opacity: 0; transform: translateY(-4%); } }
@media (prefers-reduced-motion: reduce) { .card { animation: none; } }
</style>
