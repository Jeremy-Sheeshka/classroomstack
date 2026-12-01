<script setup>
// Number bonds: a whole and its two (or three) parts, joined by lines. Change any part with − and + and
// the whole follows; tap a circle to hide it ("?") for the class to find. "New bond" picks one within
// 10, 20 or 100, with a part hidden.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { parts: [6, 4], hidden: -1, max: 10 }); // hidden: -1 none, 0 the whole, 1+ a part

const whole = computed(() => s.parts.reduce((a, b) => a + b, 0));
const count = computed(() => s.parts.length);
// positions in a 1000 × 640 drawing: the whole on top, the parts spread below
const at = (i) => (i === 0 ? [500, 150] : [count.value === 2 ? [270, 730][i - 1] : [200, 500, 800][i - 1], 490]);
const valueOf = (i) => (i === 0 ? whole.value : s.parts[i - 1]);
const nameOf = (i) => (i === 0 ? t('widgets.numberBonds.whole') : t('widgets.numberBonds.part', { n: i }));

function change(i, d) {
  const parts = [...s.parts];
  parts[i] = Math.max(0, Math.min(s.max, parts[i] + d));
  if (parts.reduce((a, b) => a + b, 0) <= Math.max(s.max, 100)) s.parts = parts;
}
function toggle(i) { s.hidden = s.hidden === i ? -1 : i; }
function setCount(n) {
  if (n === 3 && count.value === 2) s.parts = [s.parts[0], Math.max(0, s.parts[1] - 1), 1];
  else if (n === 2 && count.value === 3) s.parts = [s.parts[0], s.parts[1] + s.parts[2]];
  s.hidden = -1;
}
function fresh() {
  const total = 2 + Math.floor(Math.random() * (s.max - 1)); // at least 2
  const parts = [];
  let left = total;
  for (let i = 0; i < count.value - 1; i++) { const p = Math.floor(Math.random() * (left + 1)); parts.push(p); left -= p; }
  parts.push(left);
  s.parts = parts;
  s.hidden = Math.floor(Math.random() * (count.value + 1));
}
</script>

<template>
  <div class="nb">
    <div class="bar">
      <button class="w-btn" :class="{ primary: count === 2 }" :aria-pressed="count === 2" @click="setCount(2)">{{ t('widgets.numberBonds.two') }}</button>
      <button class="w-btn" :class="{ primary: count === 3 }" :aria-pressed="count === 3" @click="setCount(3)">{{ t('widgets.numberBonds.three') }}</button>
      <select v-model.number="s.max" class="w-input" :aria-label="t('widgets.numberBonds.within')">
        <option v-for="m in [10, 20, 100]" :key="m" :value="m">{{ t('widgets.numberBonds.upTo', { n: m }) }}</option>
      </select>
      <button class="w-btn primary" @click="fresh">🎲 {{ t('widgets.numberBonds.fresh') }}</button>
    </div>
    <svg class="draw" viewBox="0 0 1000 640" role="group" :aria-label="t('widgets.numberBonds.label')">
      <line v-for="i in count" :key="'l' + i" :x1="at(0)[0]" :y1="at(0)[1]" :x2="at(i)[0]" :y2="at(i)[1]" class="link" />
      <g v-for="i in count + 1" :key="i - 1" class="node" :class="{ whole: i === 1, hid: s.hidden === i - 1 }" role="button" tabindex="0"
        :aria-label="s.hidden === i - 1 ? t('widgets.numberBonds.hiddenOne', { what: nameOf(i - 1) }) : t('widgets.numberBonds.value', { what: nameOf(i - 1), n: valueOf(i - 1) })"
        @click="toggle(i - 1)" @keydown.enter.prevent="toggle(i - 1)">
        <circle :cx="at(i - 1)[0]" :cy="at(i - 1)[1]" :r="i === 1 ? 120 : 105" />
        <text :x="at(i - 1)[0]" :y="at(i - 1)[1] + 32" text-anchor="middle">{{ s.hidden === i - 1 ? '?' : valueOf(i - 1) }}</text>
      </g>
    </svg>
    <div class="steppers">
      <div v-for="i in count" :key="i" class="step">
        <button class="w-btn round" :aria-label="t('widgets.numberBonds.less', { n: i })" @click="change(i - 1, -1)">−</button>
        <span class="w-muted">{{ t('widgets.numberBonds.part', { n: i }) }}</span>
        <button class="w-btn round" :aria-label="t('widgets.numberBonds.more', { n: i })" @click="change(i - 1, 1)">+</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nb { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; }
.bar, .steppers { flex: none; display: flex; flex-wrap: wrap; gap: 1.5cqmin; align-items: center; justify-content: center; }
.step { display: inline-flex; align-items: center; gap: 1cqmin; }
.draw { flex: 1; min-height: 0; width: 100%; }
.link { stroke: #3d4650; stroke-width: 8; }
.node { cursor: pointer; outline: none; }
.node circle { fill: #fff; stroke: #2b5ce6; stroke-width: 10; }
.node.whole circle { fill: var(--signal-soft); }
.node.hid circle { fill: #fff8db; stroke: #e0a106; stroke-dasharray: 22 14; }
.node:focus-visible circle { stroke: var(--ink); }
.node text { font: 800 96px var(--font-head); fill: var(--ink); }
</style>
