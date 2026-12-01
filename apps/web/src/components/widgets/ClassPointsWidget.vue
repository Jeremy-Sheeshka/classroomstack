<script setup>
// Class points: a marble jar the whole class fills together toward a reward. No per-student tallies.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { reducedMotion } from '../../data/prefs.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { count: 0, goal: 20, reward: t('widgets.points.reward') });
const root = ref(null);
const goal = computed(() => Math.max(1, Math.min(200, Math.round(s.goal) || 20)));
const full = computed(() => s.count >= goal.value);
const COLOURS = ['#2B5CE6', '#E13A8A', '#12A05A', '#E0A106', '#8A3FE0', '#E8611B', '#0E9E9A'];

// Marbles packed into the jar from the bottom, in rows that fit its width (in jar units, 100 x 120).
const marbles = computed(() => {
  const n = Math.min(s.count, goal.value);
  const perRow = Math.max(4, Math.ceil(Math.sqrt(goal.value * 1.2)));
  const r = 40 / perRow;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / perRow), col = i % perRow;
    const offset = row % 2 ? r : 0;
    return { cx: 10 + r + col * 2 * r + offset * 0.5, cy: 112 - r - row * 1.75 * r, r: r * 0.92, fill: COLOURS[i % COLOURS.length] };
  });
});
const dropping = ref(false);
function add() {
  if (full.value) return;
  s.count = s.count + 1;
  playSound('pop', { volume: 0.6 });
  if (!reducedMotion()) { dropping.value = true; setTimeout(() => { dropping.value = false; }, 350); }
  if (s.count >= goal.value) { celebrate(root.value); playSound('chime'); }
}
function remove() { if (s.count > 0) s.count = s.count - 1; }
</script>

<template>
  <div ref="root" class="cp w-fill">
    <svg class="jar" :class="{ dropping }" viewBox="0 0 100 124" role="img" :aria-label="t('widgets.points.progress', { count: Math.min(s.count, goal), goal })">
      <path d="M22 6 h56 v10 q10 4 12 16 v74 q0 14 -14 14 h-52 q-14 0 -14 -14 v-74 q2 -12 12 -16 z" fill="#EEF3FB" stroke="#9AA9C4" stroke-width="2.5" />
      <rect x="20" y="2" width="60" height="8" rx="3" fill="#C9D3E3" />
      <circle v-for="(m, i) in marbles" :key="i" :cx="m.cx" :cy="m.cy" :r="m.r" :fill="m.fill" class="marble" />
    </svg>
    <div class="info">
      <div class="big">{{ Math.min(s.count, goal) }}<span class="of">/{{ goal }}</span></div>
      <div v-if="full" class="w-label done">{{ t('widgets.points.reached', { reward: s.reward }) }}</div>
      <div v-else class="w-muted">{{ s.reward }}</div>
      <div class="w-row">
        <button class="w-btn round" :aria-label="t('widgets.points.remove')" :disabled="!s.count" @click="remove">−</button>
        <button class="w-btn primary add" :disabled="full" @click="add">+ {{ t('widgets.points.add') }}</button>
      </div>
      <button v-if="full" class="w-btn" @click="s.count = 0">{{ t('widgets.points.newJar') }}</button>
    </div>
  </div>
</template>

<style scoped>
.cp { flex-direction: row; gap: 4cqmin; }
.jar { height: 92%; max-width: 50%; flex: none; }
.dropping .marble:last-child { animation: drop .35s ease-in; }
@keyframes drop { from { transform: translateY(-60px); } }
.info { display: flex; flex-direction: column; align-items: center; gap: 2.5cqmin; min-width: 0; }
.big { font: 800 clamp(24px, 22cqmin, 180px)/1 var(--font-head); font-variant-numeric: tabular-nums; color: var(--ink); }
.of { font-size: .4em; color: var(--muted); }
.done { color: var(--green-ink); }
.add { font-size: clamp(12px, 5.6cqmin, 30px); }
</style>
