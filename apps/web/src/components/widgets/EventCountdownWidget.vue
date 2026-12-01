<script setup>
// Countdown to an event: "12 days until the field trip".
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const inAWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const s = useWidgetState(props, { title: t('widgets.countdown.default'), date: inAWeek, unit: 'days' });
const today = ref(new Date());
let tick;
onMounted(() => { tick = setInterval(() => (today.value = new Date()), 60000); });
onUnmounted(() => clearInterval(tick));

const days = computed(() => {
  const [y, m, d] = s.date.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  const start = new Date(today.value.getFullYear(), today.value.getMonth(), today.value.getDate());
  return Math.round((target - start) / 86400000);
});
const editing = ref(false);
</script>

<template>
  <div class="ec w-fill">
    <template v-if="editing">
      <input v-model="s.title" class="w-input" :aria-label="t('widgets.countdown.what')" :placeholder="t('widgets.countdown.placeholder')" />
      <input v-model="s.date" class="w-input" type="date" :aria-label="t('widgets.countdown.date')" />
      <button class="w-btn primary" @click="editing = false">{{ t('widgets.countdown.done') }}</button>
    </template>
    <template v-else>
      <button class="num" :aria-label="t('widgets.countdown.label', { n: days, title: s.title })" @click="editing = true">{{ days > 0 ? days : days === 0 ? '🎉' : '✓' }}</button>
      <div class="lbl">{{ days > 0 ? t('widgets.countdown.until', { n: days }) : days === 0 ? t('widgets.countdown.today') : t('widgets.countdown.past') }}</div>
      <div class="title">{{ s.title }}</div>
    </template>
  </div>
</template>

<style scoped>
.ec { gap: 1cqmin; }
.num { font: 800 min(30cqw, 42cqh)/1 var(--font-head); color: var(--signal-ink); font-variant-numeric: tabular-nums; }
.lbl { font: 600 clamp(10px, 5cqmin, 30px)/1.2 var(--font); color: var(--muted); }
.title { font: 800 clamp(12px, 8cqmin, 60px)/1.1 var(--font-head); }
</style>
