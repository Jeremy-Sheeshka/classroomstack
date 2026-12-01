<script setup>
// Random number: a number between two you choose, big on the board, after a short roll. "No repeats"
// keeps going until every number has come up once; the last few stay below.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { min: 1, max: 100, noRepeats: false, used: [], last: null });

const lo = computed(() => Math.min(s.min, s.max));
const hi = computed(() => Math.max(s.min, s.max));
const size = computed(() => hi.value - lo.value + 1);
const left = computed(() => (s.noRepeats ? size.value - s.used.length : size.value));
const num = (n) => n.toLocaleString(currentLocale()).replace('-', '−');
const rolling = ref(null);
let timer = null;
onUnmounted(() => clearInterval(timer));

function draw() {
  const pool = [];
  if (s.noRepeats) {
    const used = new Set(s.used);
    // a big range is drawn by trying; a small one from what's left
    if (size.value > 5000) { let n; do { n = lo.value + Math.floor(Math.random() * size.value); } while (used.has(n)); return n; }
    for (let n = lo.value; n <= hi.value; n++) if (!used.has(n)) pool.push(n);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return lo.value + Math.floor(Math.random() * size.value);
}
function pick() {
  if (s.noRepeats && left.value <= 0) return;
  const n = draw();
  let k = 0;
  clearInterval(timer);
  timer = setInterval(() => {
    rolling.value = lo.value + Math.floor(Math.random() * size.value);
    if (++k >= 8) {
      clearInterval(timer);
      rolling.value = null;
      s.last = n;
      s.used = [n, ...s.used].slice(0, s.noRepeats ? 10000 : 12);
    }
  }, 60);
}
function reset() { s.used = []; s.last = null; }
function setBound(which, v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || Math.abs(n) > 1e9) return;
  s[which] = n;
  s.used = [];
}
</script>

<template>
  <div class="rn">
    <div class="bar">
      <label class="w-muted lab">{{ t('widgets.randomNumber.from') }} <input :value="s.min" v-keep-typing type="number" class="w-input n" :aria-label="t('widgets.randomNumber.from')" @change="setBound('min', $event.target.value)" /></label>
      <label class="w-muted lab">{{ t('widgets.randomNumber.to') }} <input :value="s.max" v-keep-typing type="number" class="w-input n" :aria-label="t('widgets.randomNumber.to')" @change="setBound('max', $event.target.value)" /></label>
      <label class="w-muted lab"><input v-model="s.noRepeats" type="checkbox" @change="s.used = []" /> {{ t('widgets.randomNumber.noRepeats') }}</label>
    </div>
    <div class="big" :class="{ rolling: rolling !== null }" aria-live="polite" data-test="number" :data-picks="s.used.length">{{ rolling !== null ? num(rolling) : s.last !== null ? num(s.last) : '?' }}</div>
    <div class="w-row">
      <button class="w-btn primary" :disabled="s.noRepeats && left <= 0" @click="pick">🎲 {{ t('widgets.randomNumber.pick') }}</button>
      <button class="w-btn" :disabled="!s.used.length" @click="reset">{{ t('widgets.randomNumber.reset') }}</button>
    </div>
    <p v-if="s.noRepeats" class="w-muted">{{ left > 0 ? t('widgets.randomNumber.left', { n: left }) : t('widgets.randomNumber.allDone') }}</p>
    <ol v-if="s.used.length > 1" class="past" :aria-label="t('widgets.randomNumber.past')">
      <li v-for="(n, i) in s.used.slice(1, 9)" :key="i">{{ num(n) }}</li>
    </ol>
  </div>
</template>

<style scoped>
.rn { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; padding: 3cqmin; }
.bar { flex: none; display: flex; flex-wrap: wrap; gap: 2cqmin; align-items: center; justify-content: center; }
.lab { display: inline-flex; align-items: center; gap: .4em; }
.n { width: 6em; }
.big { font: 800 clamp(28px, 30cqmin, 240px)/1 var(--font-head); color: var(--signal-ink); font-variant-numeric: tabular-nums; }
.big.rolling { color: var(--muted); }
.past { list-style: none; display: flex; flex-wrap: wrap; gap: 1.5cqmin; justify-content: center; font: 700 clamp(11px, 4.6cqmin, 28px) var(--font); color: var(--muted); font-variant-numeric: tabular-nums; }
</style>
