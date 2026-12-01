<script setup>
// This month, with the class's events. Tap a day to add an event.
import { ref, computed } from 'vue';
import { repo } from '../../data/repo.js';
import { act } from '../../data/status.js';
import { useLive } from '../../data/live.js';
import { prefs } from '../../data/prefs.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
void props;
const today = new Date();
const month = ref(today.getMonth());
const year = ref(today.getFullYear());
const pad = (n) => String(n).padStart(2, '0');
const key = (d) => `${year.value}-${pad(month.value + 1)}-${pad(d)}`;
const live = useLive(() => repo.events.list({ from: key(1), to: key(31) }), ['events'], () => [year.value, month.value]);
const byDay = computed(() => {
  const m = {};
  for (const e of live.value.value || []) (m[e.date] = m[e.date] || []).push(e);
  return m;
});
const monthName = computed(() => new Date(year.value, month.value, 1).toLocaleDateString(currentLocale(), { month: 'long', year: 'numeric' }));
const monthOnly = computed(() => new Date(year.value, month.value, 1).toLocaleDateString(currentLocale(), { month: 'long' }));
const weekStart = computed(() => prefs.weekStart ?? 1);
const weekdays = computed(() => {
  const names = tl('widgets.calendar.days'); // Sunday first
  return Array.from({ length: 7 }, (_, i) => names[(i + weekStart.value) % 7]);
});
const cells = computed(() => {
  const first = new Date(year.value, month.value, 1).getDay();
  const blanks = (first - weekStart.value + 7) % 7;
  const days = new Date(year.value, month.value + 1, 0).getDate();
  return [...Array(blanks).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
});
const isToday = (d) => d === today.getDate() && month.value === today.getMonth() && year.value === today.getFullYear();
function shift(n) { const d = new Date(year.value, month.value + n, 1); month.value = d.getMonth(); year.value = d.getFullYear(); }

const adding = ref(null);
const draft = ref('');
function startAdd(d) { adding.value = d; draft.value = ''; }
async function saveEvent() {
  const title = draft.value.trim();
  if (title) await act(t('widgets.calendar.addLabel'), () => repo.events.create({ title, date: key(adding.value) }));
  adding.value = null;
}
async function removeEvent(e) { await act(t('widgets.calendar.removeLabel'), () => repo.events.remove(e.id)); }
</script>

<template>
  <div class="cal">
    <div class="head">
      <button class="w-btn round" :aria-label="t('widgets.calendar.previous')" @click="shift(-1)">‹</button>
      <strong>{{ monthName }}</strong>
      <button class="w-btn round" :aria-label="t('widgets.calendar.next')" @click="shift(1)">›</button>
    </div>
    <div v-if="adding" class="add">
      <input v-model="draft" class="w-input" :placeholder="t('widgets.calendar.whatsOn', { month: monthOnly, day: adding })" :aria-label="t('widgets.calendar.event')" @keydown.enter="saveEvent" @keydown.esc="adding = null" />
      <button class="w-btn primary" @click="saveEvent">{{ t('widgets.calendar.add') }}</button>
      <button class="w-btn" @click="adding = null">{{ t('widgets.common.cancel') }}</button>
      <ul v-if="byDay[key(adding)]" class="day-events">
        <li v-for="e in byDay[key(adding)]" :key="e.id">{{ e.title }} <button class="rm" :aria-label="t('widgets.calendar.remove', { title: e.title })" @click="removeEvent(e)">×</button></li>
      </ul>
    </div>
    <div v-else class="grid">
      <span v-for="w in weekdays" :key="w" class="wd">{{ w }}</span>
      <template v-for="(d, i) in cells" :key="i">
        <span v-if="d === null"></span>
        <button v-else class="day" :class="{ today: isToday(d), has: byDay[key(d)] }" :aria-label="t('widgets.calendar.day', { month: monthOnly, day: d }) + (byDay[key(d)] ? ': ' + byDay[key(d)].map((e) => e.title).join(', ') : '')" @click="startAdd(d)">
          <span class="n">{{ d }}</span>
          <span v-if="byDay[key(d)]" class="ev">{{ byDay[key(d)][0].title }}</span>
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.cal { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 3cqmin; }
.head { display: flex; align-items: center; justify-content: space-between; font: 800 clamp(12px, 5cqmin, 32px)/1 var(--font-head); }
.grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(7, 1fr); grid-auto-rows: 1fr; gap: .8cqmin; }
.wd { font-size: clamp(9px, 3.4cqmin, 20px); font-weight: 700; color: var(--muted); text-align: center; align-self: end; }
.day { border: 1px solid var(--line); border-radius: 1.5cqmin; background: var(--surface); display: flex; flex-direction: column; align-items: stretch; padding: .4cqmin .8cqmin; overflow: hidden; min-height: 0; }
.day .n { font-size: clamp(9px, 3.6cqmin, 22px); font-weight: 700; text-align: left; }
.day .ev { font-size: clamp(8px, 2.6cqmin, 16px); background: var(--green-soft); color: var(--green-ink); border-radius: .3em; padding: 0 .3em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.day.today { border: 2px solid var(--signal); }
.day.today .n { color: var(--signal-ink); }
.add { display: flex; flex-wrap: wrap; gap: 1.5cqmin; align-items: center; }
.add .w-input { flex: 1; min-width: 60%; }
.day-events { width: 100%; list-style: none; font-size: clamp(10px, 4cqmin, 22px); }
.rm { color: var(--muted); padding: 0 .4em; }
</style>
