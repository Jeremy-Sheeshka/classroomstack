<script setup>
// Dice: roll 1 to 6 dice; shows the total for more than one.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { playSound } from '../../kit/audio.js';
import { reducedMotion } from '../../data/prefs.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { count: 1, values: [6] });
const rolling = ref(false);
let timer;
const POS = [24, 50, 76];
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] };
const faces = computed(() => Array.from({ length: s.count }, (_, i) => s.values[i] || 1));
const total = computed(() => faces.value.reduce((a, b) => a + b, 0));
const d6 = () => 1 + Math.floor(Math.random() * 6);

function roll() {
  if (rolling.value) return;
  if (reducedMotion()) { s.values = faces.value.map(d6); playSound('pop'); return; }
  rolling.value = true;
  let i = 0;
  timer = setInterval(() => {
    s.values = faces.value.map(d6);
    if (++i > 8) { clearInterval(timer); rolling.value = false; s.values = faces.value.map(d6); playSound('pop'); }
  }, 75);
}
function setCount(n) { s.count = Math.max(1, Math.min(6, n)); s.values = Array.from({ length: s.count }, (_, i) => s.values[i] || d6()); }
onUnmounted(() => clearInterval(timer));
</script>

<template>
  <div class="dice w-fill">
    <button class="tray" :aria-label="t('widgets.dice.tray', { n: s.count, faces: faces.join(', ') })" @click="roll">
      <span v-for="(v, d) in faces" :key="d" class="die" :class="{ rolling }" :style="{ width: `min(${Math.floor(86 / Math.min(s.count, 3))}cqw, ${s.count > 3 ? 30 : 52}cqh)` }">
        <span v-for="(p, i) in PIPS[v]" :key="i" class="pip" :style="{ left: POS[p[0]] + '%', top: POS[p[1]] + '%' }"></span>
      </span>
    </button>
    <div v-if="s.count > 1" class="total" aria-live="polite">{{ t('widgets.dice.total', { n: total }) }}</div>
    <div class="w-row">
      <button class="w-btn round" :aria-label="t('widgets.dice.fewer')" :disabled="s.count <= 1" @click="setCount(s.count - 1)">−</button>
      <button class="w-btn primary" :disabled="rolling" @click="roll">{{ t('widgets.dice.roll') }}</button>
      <button class="w-btn round" :aria-label="t('widgets.dice.more')" :disabled="s.count >= 6" @click="setCount(s.count + 1)">+</button>
    </div>
  </div>
</template>

<style scoped>
.dice { gap: 2.5cqmin; }
.tray { display: flex; flex-wrap: wrap; gap: 3cqmin; justify-content: center; align-items: center; max-width: 100%; }
.die { position: relative; aspect-ratio: 1; background: var(--surface); border: max(2px, .8cqmin) solid var(--ink); border-radius: 18%; box-shadow: var(--shadow-md); }
.die.rolling { animation: shake .3s ease-in-out infinite; }
.pip { position: absolute; width: 18%; height: 18%; border-radius: 50%; background: var(--ink); transform: translate(-50%, -50%); }
.total { font: 800 clamp(13px, 8cqmin, 60px)/1 var(--font-head); }
@keyframes shake { 25% { transform: rotate(10deg) scale(1.05); } 75% { transform: rotate(-9deg) scale(.96); } }
@media (prefers-reduced-motion: reduce) { .die.rolling { animation: none; } }
</style>
