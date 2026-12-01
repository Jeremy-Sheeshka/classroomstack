<script setup>
// Today on the home screen: the planner's periods for today that link a stack, in order, with what's on
// now and one tap to present it. Without a plan for today it shows its fallback (Continue where you left
// off), so the home screen looks exactly as it did.
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { repo } from '../data/repo.js';
import { useLive } from '../data/live.js';
import { periodsOf } from '../data/classroom.js';
import { today } from '../kit/day.js';
import { periodTimes } from '@classroomstack/core';
import { t } from '../kit/i18n.js';

const props = defineProps({ stacks: { type: Array, default: () => [] } });
const emit = defineEmits(['open', 'present']);

const clock = ref(new Date());
let timer = null;
onMounted(() => { timer = setInterval(() => { clock.value = new Date(); }, 30000); });
onUnmounted(() => clearInterval(timer));


const planned = useLive(async () => {
  const now = new Date();
  const date = today(now);
  const day = (now.getDay() + 6) % 7; // Monday is 0; the planner has no weekend
  if (day > 4) return [];
  const out = [];
  for (const cls of await repo.classes.list()) {
    const plan = await repo.plans.forWeek(cls.id, date);
    if (!plan) continue;
    const periods = periodsOf(cls);
    const times = periodTimes(periods); // afternoon times read in the day's order
    periods.forEach((p, i) => {
      const cell = plan.cells[`${day}:${i}`];
      if (cell && cell.stackId) out.push({ key: `${cls.id}:${i}`, cls, label: p.label, at: p.start, ...times[i], stackId: cell.stackId });
    });
  }
  return out.sort((a, b) => (a.start ?? 1e9) - (b.start ?? 1e9));
}, ['plans', 'classes']);

const rows = computed(() => {
  const list = (planned.value.value || []).map((r) => ({ ...r, stack: props.stacks.find((s) => s.id === r.stackId) })).filter((r) => r.stack);
  const now = clock.value.getHours() * 60 + clock.value.getMinutes();
  const current = list.findIndex((r) => r.start != null && r.end != null && now >= r.start && now < r.end);
  const next = current < 0 ? list.findIndex((r) => r.start != null && r.start > now) : -1;
  return list.map((r, i) => ({ ...r, now: i === current, next: i === next }));
});
const severalClasses = computed(() => new Set(rows.value.map((r) => r.cls.id)).size > 1);
</script>

<template>
  <section v-if="rows.length" class="today" :aria-label="t('home.todayPlan')">
    <span class="today-label">{{ t('home.todayPlan') }}</span>
    <ol class="today-list">
      <li v-for="r in rows" :key="r.key" :class="{ now: r.now }">
        <span class="today-at">{{ r.at }}</span>
        <span class="today-what">
          <strong>{{ r.stack.title }}</strong>
          <span>{{ r.label }}<template v-if="severalClasses"> · {{ r.cls.title }}</template></span>
        </span>
        <span v-if="r.now" class="today-tag">{{ t('home.nowTag') }}</span>
        <span v-else-if="r.next" class="today-tag soft">{{ t('home.nextTag') }}</span>
        <button v-if="r.now || r.next" class="btn-primary" @click="emit('present', r.stack.id)">{{ t('home.present') }}</button>
        <button v-else class="btn-ghost" @click="emit('open', r.stack.id)">{{ t('home.open') }}</button>
      </li>
    </ol>
  </section>
  <slot v-else />
</template>

<style scoped>
.today { padding: 14px 18px; margin-bottom: 22px; border-radius: 16px; background: var(--signal-soft); border: 1px solid var(--line); }
.today-label { display: block; font-size: 12px; font-weight: 700; color: var(--signal-ink); margin-bottom: 6px; }
.today-list { list-style: none; display: flex; flex-direction: column; }
.today-list li { display: flex; align-items: center; gap: 12px; padding: 7px 0; border-top: 1px solid var(--line); }
.today-list li:first-child { border-top: none; }
.today-at { flex: none; width: 3.2em; font-size: 13px; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
.today-what { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.today-what strong { font: 700 15px/1.25 var(--font-head); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.today-what span { font-size: 12.5px; color: var(--muted); }
.today-list li.now .today-what strong { font-size: 17px; }
.today-tag { flex: none; font-size: 11.5px; font-weight: 700; padding: 3px 8px; border-radius: 999px; background: var(--signal); color: #fff; }
.today-tag.soft { background: var(--surface); color: var(--signal-ink); border: 1px solid var(--line); }
.today-list button { flex: none; }
</style>
