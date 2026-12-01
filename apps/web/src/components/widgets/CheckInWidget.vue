<script setup>
// Check-in: students tap how they're feeling on the board. Only counts are kept, never names. Each
// day's totals are saved (60 days) for a simple trend, and results stay hidden until you show them.
import { ref, computed, onMounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const SETS = {
  feelings: [['great', '😄', '#12A05A'], ['good', '🙂', '#4FB477'], ['okay', '😐', '#E0A106'], ['low', '😕', '#E8611B'], ['talk', '💬', '#8A3FE0']],
  energy: [['full', '🔋', '#12A05A'], ['ready', '🙂', '#4FB477'], ['tired', '🥱', '#E0A106'], ['empty', '😴', '#E8611B']],
  thumbs: [['up', '👍', '#12A05A'], ['side', '🤔', '#E0A106'], ['down', '👎', '#E8611B']],
};
const s = useWidgetState(props, { set: 'feelings', question: t('widgets.checkin.question'), counts: {}, day: '', history: [], showResults: false });
const choices = computed(() => (SETS[s.set] || SETS.feelings).map(([id, emoji, colour]) => ({ id, emoji, colour, label: t('widgets.checkin.choices.' + id) })));
const total = computed(() => Object.values(s.counts).reduce((a, b) => a + b, 0));

/** Put the current counts into the day's history (one entry per day, at most 60 days). */
function archive() {
  if (!total.value) return;
  const day = s.day || today();
  const rest = s.history.filter((h) => h.day !== day);
  const same = s.history.find((h) => h.day === day);
  const merged = { ...(same ? same.counts : {}) };
  for (const [k, v] of Object.entries(s.counts)) merged[k] = (merged[k] || 0) + v;
  s.history = [...rest, { day, set: s.set, counts: merged }].sort((a, b) => a.day.localeCompare(b.day)).slice(-60);
}
// A new day starts a new round by itself.
onMounted(() => {
  if (s.day && s.day !== today()) { archive(); s.counts = {}; s.showResults = false; }
  s.day = today();
});

const thanked = ref(false);
let thanksTimer = null;
function tap(id) {
  s.day = today();
  s.counts = { ...s.counts, [id]: (s.counts[id] || 0) + 1 };
  playSound('pop', { volume: 0.5 });
  thanked.value = true;
  clearTimeout(thanksTimer);
  thanksTimer = setTimeout(() => { thanked.value = false; }, 900);
}
function newRound() { archive(); s.counts = {}; s.showResults = false; }

// Trend: the last 10 days (including today's answers so far), as stacked bars.
const trend = computed(() => {
  const days = [...s.history.filter((h) => h.set === s.set)];
  if (total.value) {
    const i = days.findIndex((h) => h.day === s.day);
    const counts = { ...(i >= 0 ? days[i].counts : {}) };
    for (const [k, v] of Object.entries(s.counts)) counts[k] = (counts[k] || 0) + v;
    if (i >= 0) days[i] = { ...days[i], counts }; else days.push({ day: s.day, set: s.set, counts });
  }
  return days.slice(-10).map((h) => {
    const sum = Object.values(h.counts).reduce((a, b) => a + b, 0) || 1;
    return { day: h.day, parts: choices.value.map((c) => ({ colour: c.colour, pct: ((h.counts[c.id] || 0) / sum) * 100 })) };
  });
});
</script>

<template>
  <div class="ci w-fill">
    <div class="w-label q">{{ s.question }}</div>
    <div class="choices" role="group" :aria-label="s.question">
      <button v-for="c in choices" :key="c.id" class="choice" :style="{ '--c': c.colour }" @click="tap(c.id)">
        <span class="emoji" aria-hidden="true">{{ c.emoji }}</span>
        <span class="lbl">{{ c.label }}</span>
        <span v-if="s.showResults" class="n">{{ s.counts[c.id] || 0 }}</span>
      </button>
    </div>
    <div class="thanks" aria-live="polite">{{ thanked ? t('widgets.checkin.thanks') : '' }}</div>
    <div v-if="s.showResults && trend.length > 1" class="trend" :aria-label="t('widgets.checkin.trend', { n: trend.length })" role="img">
      <div v-for="d in trend" :key="d.day" class="day" :title="d.day">
        <span v-for="(p, i) in d.parts" :key="i" :style="{ height: p.pct + '%', background: p.colour }"></span>
      </div>
    </div>
    <div class="w-row">
      <span class="w-muted">{{ t('widgets.checkin.answers', { n: total }) }}</span>
      <button class="w-btn" @click="s.showResults = !s.showResults">{{ s.showResults ? t('widgets.checkin.hide') : t('widgets.checkin.show') }}</button>
      <button class="w-btn" :disabled="!total" @click="newRound">{{ t('widgets.checkin.newRound') }}</button>
    </div>
    <div class="w-muted small">{{ t('widgets.checkin.private') }}</div>
  </div>
</template>

<style scoped>
.ci { justify-content: space-between; }
.q { font-size: clamp(12px, 6cqmin, 36px); }
.choices { flex: 1; min-height: 0; display: flex; gap: 2cqmin; justify-content: center; align-items: stretch; width: 100%; max-height: 52cqh; }
.choice { position: relative; flex: 1 1 0; min-width: 0; max-width: 24cqw; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .3em; padding: .6em .3em; border-radius: .8em; border: 2px solid color-mix(in srgb, var(--c) 45%, transparent); background: color-mix(in srgb, var(--c) 10%, var(--surface)); font: 700 clamp(10px, 3.6cqmin, 22px)/1.15 var(--font); color: var(--ink); }
.choice:active { transform: scale(.96); }
.emoji { font-size: clamp(22px, 14cqmin, 120px); line-height: 1; }
.n { position: absolute; top: -.6em; right: -.4em; min-width: 1.8em; padding: .2em .4em; border-radius: 99px; background: var(--ink); color: #fff; font-size: 1.1em; }
.thanks { min-height: 1.3em; font: 800 clamp(12px, 5cqmin, 30px)/1.3 var(--font-head); color: var(--green-ink); }
.trend { display: flex; gap: 1.2cqmin; align-items: stretch; height: 14cqmin; min-height: 28px; width: 80%; }
.day { flex: 1; display: flex; flex-direction: column-reverse; border-radius: .3em; overflow: hidden; background: var(--cloud); }
.small { font-size: clamp(9px, 3.2cqmin, 16px); }
@media (prefers-reduced-motion: reduce) { .choice:active { transform: none; } }
</style>
