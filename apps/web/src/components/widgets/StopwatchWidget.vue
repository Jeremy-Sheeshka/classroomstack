<script setup>
// Stopwatch with laps. Keeps running across screen changes (it stores when it started).
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, decimalMark } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { startedAt: null, elapsedMs: 0, laps: [] });
const now = ref(Date.now());
let tick = null;
const running = computed(() => s.startedAt !== null);
const total = computed(() => s.elapsedMs + (running.value ? now.value - s.startedAt : 0));
watch(running, (r) => { clearInterval(tick); tick = r ? setInterval(() => (now.value = Date.now()), 50) : null; }, { immediate: true });
onUnmounted(() => clearInterval(tick));

function fmt(ms) {
  const d = Math.floor(ms / 100); // tenths of a second
  const tenths = d % 10, sec = Math.floor(d / 10) % 60, min = Math.floor(d / 600);
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}${decimalMark()}${tenths}`;
}
function toggle() {
  if (running.value) { s.elapsedMs = total.value; s.startedAt = null; }
  else { s.startedAt = Date.now(); now.value = Date.now(); }
}
function lap() { s.laps = [total.value, ...s.laps].slice(0, 20); }
function reset() { s.startedAt = null; s.elapsedMs = 0; s.laps = []; }
</script>

<template>
  <div class="sw w-fill">
    <div class="time" aria-live="off">{{ fmt(total) }}</div>
    <div class="w-row">
      <button class="w-btn primary" @click="toggle">{{ running ? t('widgets.stopwatch.stop') : total ? t('widgets.timer.resume') : t('widgets.timer.start') }}</button>
      <button class="w-btn" :disabled="!running" @click="lap">{{ t('widgets.stopwatch.lap') }}</button>
      <button class="w-btn" :disabled="!total" @click="reset">{{ t('widgets.common.reset') }}</button>
    </div>
    <ol v-if="s.laps.length" class="laps">
      <li v-for="(l, i) in s.laps" :key="i"><span>{{ t('widgets.stopwatch.lapN', { n: s.laps.length - i }) }}</span><span>{{ fmt(l) }}</span></li>
    </ol>
  </div>
</template>

<style scoped>
.time { font: 800 min(20cqw, 34cqh)/1 var(--font-head); font-variant-numeric: tabular-nums; }
.laps { list-style: none; width: 80%; max-height: 30cqh; overflow: auto; font-size: clamp(10px, 4cqmin, 22px); font-variant-numeric: tabular-nums; }
.laps li { display: flex; justify-content: space-between; border-bottom: 1px solid var(--line); padding: .15em 0; }
</style>
