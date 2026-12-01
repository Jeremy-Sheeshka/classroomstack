<script setup>
// Do now: the day's warm-up, ready when students walk in. One task per weekday, or a list that moves
// on by itself each school day. An optional short timer, and an answer to reveal when it's time.
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useCountdown, formatMs } from '../../kit/countdown.js';
import { todaysTask } from '../../kit/data/donow.js';
import { today } from '../../kit/day.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, {
  mode: 'week', // 'week' (Monday to Friday) or 'list' (the next one each school day)
  week: tl('widgets.doNow.starterWeek'),
  list: [],
  index: 0,
  since: null, // the day `index` was set (a list moves on from there)
  shown: null, // the day the answer was revealed (it hides again the next day)
  durationMs: 5 * 60000, label: '', sound: 'chime', countUp: false, endsAt: null, remainingMs: null,
});
const { running, leftMs, finished, start, pause, reset } = useCountdown(s);

const day = ref(today());
const dayTimer = setInterval(() => { day.value = today(); }, 60000);
onUnmounted(() => clearInterval(dayTimer));
const cur = computed(() => todaysTask(s, day.value));
const dayName = computed(() => new Date(day.value + 'T12:00:00').toLocaleDateString(currentLocale(), { weekday: 'long', month: 'long', day: 'numeric' }));
const revealed = computed(() => s.shown === day.value);
watch(() => cur.value.task, () => { if (s.shown && s.shown !== day.value) s.shown = null; });

// a list: step to another task (it then moves on from there each school day)
function step(d) {
  const n = s.list.filter((l) => l.trim()).length;
  if (!n) return;
  s.index = (((cur.value.index + d) % n) + n) % n;
  s.since = day.value;
  s.shown = null;
}

const editing = ref(false);
const draftWeek = ref([]);
const draftList = ref('');
const draftMode = ref('week');
const draftMinutes = ref(5);
const DAYS = tl('widgets.doNow.days');
function edit() {
  draftMode.value = s.mode;
  draftWeek.value = [0, 1, 2, 3, 4].map((i) => s.week[i] || '');
  draftList.value = s.list.join('\n');
  draftMinutes.value = Math.round((s.durationMs / 60000) * 4) / 4;
  editing.value = true;
}
function save() {
  s.mode = draftMode.value;
  s.week = draftWeek.value.map((x) => x.trim());
  s.list = draftList.value.split('\n').map((x) => x.trim()).filter(Boolean);
  if (s.mode === 'list') { s.index = 0; s.since = day.value; }
  const m = Number(draftMinutes.value);
  if (m >= 0.25 && m <= 60) { reset(); s.durationMs = Math.round(m * 60000); }
  s.shown = null;
  editing.value = false;
}
</script>

<template>
  <div class="dn">
    <template v-if="editing">
      <div class="dn-edit">
        <div class="w-row modes" role="radiogroup" :aria-label="t('widgets.doNow.how')">
          <button class="w-btn" role="radio" :aria-checked="draftMode === 'week'" :class="{ primary: draftMode === 'week' }" @click="draftMode = 'week'">{{ t('widgets.doNow.byWeekday') }}</button>
          <button class="w-btn" role="radio" :aria-checked="draftMode === 'list'" :class="{ primary: draftMode === 'list' }" @click="draftMode = 'list'">{{ t('widgets.doNow.fromList') }}</button>
        </div>
        <p class="w-muted">{{ t('widgets.doNow.answerHelp') }}</p>
        <template v-if="draftMode === 'week'">
          <label v-for="(d, i) in DAYS" :key="d" class="day-line"><span>{{ d }}</span><input v-model="draftWeek[i]" class="w-input" :aria-label="d" /></label>
        </template>
        <textarea v-else v-model="draftList" class="w-input list" :placeholder="t('widgets.common.onePerLine')" :aria-label="t('widgets.doNow.listLabel')"></textarea>
        <label class="w-muted mins">{{ t('widgets.doNow.timerMinutes') }} <input v-model.number="draftMinutes" class="w-input" type="number" min="0.25" max="60" step="0.25" /></label>
        <div class="w-row">
          <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
          <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="dn-head">
        <span class="dn-title">{{ t('widgets.doNow.title') }}</span>
        <span class="dn-day">{{ dayName }}</span>
      </div>
      <div class="dn-task" aria-live="polite">{{ cur.task || t('widgets.doNow.empty') }}</div>
      <div v-if="cur.answer && revealed" class="dn-answer" role="status">{{ cur.answer }}</div>
      <div class="w-row dn-controls">
        <template v-if="s.mode === 'list'">
          <button class="w-btn round" :aria-label="t('widgets.doNow.previous')" @click="step(-1)">‹</button>
          <button class="w-btn round" :aria-label="t('widgets.doNow.next')" @click="step(1)">›</button>
        </template>
        <button v-if="cur.answer" class="w-btn" :aria-pressed="revealed" @click="s.shown = revealed ? null : day">{{ revealed ? t('widgets.doNow.hideAnswer') : t('widgets.doNow.showAnswer') }}</button>
        <button v-if="!running && !finished" class="w-btn primary" @click="start">⏱ {{ formatMs(leftMs) }}</button>
        <button v-else-if="running" class="w-btn primary" :aria-label="t('widgets.timer.pause')" @click="pause">❚❚ {{ formatMs(leftMs) }}</button>
        <button v-else class="w-btn" @click="reset">{{ t('widgets.doNow.timeUp') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.common.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dn { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2.5cqmin; padding: 4cqmin 5cqmin; }
.dn-head { display: flex; align-items: baseline; justify-content: space-between; gap: 3cqmin; flex-wrap: wrap; }
.dn-title { font: 800 clamp(12px, 6cqmin, 40px)/1.1 var(--font-head); color: var(--signal-ink); text-transform: uppercase; letter-spacing: .04em; }
.dn-day { font-size: clamp(10px, 4cqmin, 22px); color: var(--muted); font-weight: 600; }
.dn-task { flex: 1; min-height: 0; overflow: auto; display: flex; align-items: center; font: 800 clamp(14px, 8cqmin, 64px)/1.2 var(--font-head); color: var(--ink); white-space: pre-line; }
.dn-answer { font: 700 clamp(12px, 6cqmin, 44px)/1.2 var(--font-head); color: var(--green-ink); background: var(--green-soft); border-radius: 2cqmin; padding: 1.5cqmin 3cqmin; }
.dn-controls { justify-content: flex-start; }
.dn-edit { display: flex; flex-direction: column; gap: 2cqmin; height: 100%; overflow: auto; }
.modes { justify-content: flex-start; }
.day-line { display: flex; align-items: center; gap: 2cqmin; font-size: clamp(10px, 4cqmin, 20px); font-weight: 600; }
.day-line span { width: 6em; flex: none; }
.day-line input { flex: 1; }
.list { flex: 1; min-height: 6em; resize: none; }
.mins { display: flex; align-items: center; gap: 2cqmin; }
.mins input { width: 5em; }
</style>
