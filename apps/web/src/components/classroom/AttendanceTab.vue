<script setup>
// Attendance: one day at a time (present, late, absent, excused, with a note), or the month as a grid
// with totals that downloads as a CSV. "Use today's roll call" fills in who tapped in on a Roll call
// widget on this class's screens.
import { ref, computed } from 'vue';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { act, toast } from '../../data/status.js';
import { today } from '../../kit/day.js';
import { addDays, niceDate, csv, download } from '../../data/classroom.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ cls: Object, classId: String, list: Object, students: Array });
const MARKS = ['present', 'late', 'absent', 'excused'];
const view = ref('day');
const date = ref(today());
const month = ref(today().slice(0, 7));

const dayLive = useLive(() => repo.attendance.forDay(props.classId, date.value), ['attendance'], () => date.value);
const record = computed(() => dayLive.value.value || null);
const markOf = (s) => (record.value ? record.value.marks[s.id] || null : null);
const noteOf = (s) => (record.value ? record.value.notes[s.id] || '' : '');
const counts = computed(() => {
  const c = { present: 0, late: 0, absent: 0, excused: 0, none: 0 };
  for (const s of props.students) c[markOf(s) || 'none']++;
  return c;
});

const setMark = (s, m) => act(null, () => repo.attendance.mark(props.classId, date.value, { [s.id]: markOf(s) === m ? null : m }));
const setNote = (s, e) => { if (e.target.value !== noteOf(s)) act(null, () => repo.attendance.mark(props.classId, date.value, {}, { [s.id]: e.target.value.slice(0, 500) })); };
const allPresent = () => act(null, () => repo.attendance.mark(props.classId, date.value, Object.fromEntries(props.students.filter((s) => !markOf(s)).map((s) => [s.id, 'present']))));
const clearDay = () => act(null, () => repo.attendance.mark(props.classId, date.value, Object.fromEntries(props.students.map((s) => [s.id, null]))));

async function fromRollCall() {
  const stacks = new Set((await repo.stacks.list()).filter((st) => st.classId === props.classId).map((st) => st.id));
  const calls = (await repo.store.list('widgets', { where: { type: 'roll-call' } })).filter((w) => stacks.has(w.stackId) && w.data && w.data.day === date.value);
  const present = new Set(calls.flatMap((w) => Object.keys(w.data.present || {})));
  const ids = props.students.filter((s) => present.has(s.id)).map((s) => s.id);
  if (!ids.length) { toast(t('classroom.attendance.fromRollCallNone')); return; }
  await act(null, () => repo.attendance.mark(props.classId, date.value, Object.fromEntries(ids.map((id) => [id, 'present']))));
}

const monthLive = useLive(() => repo.attendance.between(props.classId, month.value + '-01', month.value + '-31'), ['attendance'], () => month.value);
const byDay = computed(() => Object.fromEntries((monthLive.value.value || []).map((r) => [r.date, r])));
// The month: every weekday, students down the side, and any weekend day that has marks (a Saturday
// event), so nothing marked is left out of the grid, its totals or the CSV.
const monthDays = computed(() => {
  const [y, m] = month.value.split('-').map(Number);
  const out = [];
  for (let d = new Date(Date.UTC(y, m - 1, 1)); d.getUTCMonth() === m - 1; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.toISOString().slice(0, 10);
    if (d.getUTCDay() % 6 !== 0 || Object.keys(byDay.value[day]?.marks || {}).length) out.push(day);
  }
  return out;
});
const cell = (s, d) => (byDay.value[d] ? byDay.value[d].marks[s.id] || '' : '');
const totals = (s) => { const c = { present: 0, late: 0, absent: 0, excused: 0 }; for (const d of monthDays.value) { const m = cell(s, d); if (m) c[m]++; } return c; };
function monthCsv() {
  const head = [t('classroom.behaviour.student'), ...monthDays.value, ...MARKS.map((m) => t('classroom.attendance.marks.' + m))];
  const rows = props.students.map((s) => { const c = totals(s); return [s.name, ...monthDays.value.map((d) => (cell(s, d) ? t('classroom.attendance.short.' + cell(s, d)) : '')), ...MARKS.map((m) => c[m])]; });
  download(`attendance-${props.cls.title.replace(/[^\w-]+/g, '-')}-${month.value}.csv`, csv([head, ...rows]));
}
</script>

<template>
  <section class="att">
    <div class="bar">
      <button v-for="v in ['day', 'month']" :key="v" class="chip" :class="{ on: view === v }" :aria-pressed="view === v" @click="view = v">{{ t('classroom.attendance.views.' + v) }}</button>
    </div>
    <template v-if="view === 'day'">
      <div class="bar">
        <button class="btn-ghost" :aria-label="t('classroom.attendance.previous')" @click="date = addDays(date, -1)">‹</button>
        <input v-model="date" type="date" class="date" :aria-label="t('classroom.attendance.date')" />
        <button class="btn-ghost" :aria-label="t('classroom.attendance.next')" @click="date = addDays(date, 1)">›</button>
        <button v-if="date !== today()" class="btn-ghost" @click="date = today()">{{ t('classroom.attendance.today') }}</button>
        <strong class="when">{{ niceDate(date) }}</strong>
      </div>
      <div class="bar">
        <button class="btn-primary" @click="allPresent">{{ t('classroom.attendance.allPresent') }}</button>
        <button class="btn-ghost" @click="fromRollCall">{{ t('classroom.attendance.fromRollCall') }}</button>
        <button class="btn-ghost" :disabled="!record" @click="clearDay">{{ t('classroom.attendance.clear') }}</button>
        <span class="w-muted summary" aria-live="polite">{{ t('classroom.attendance.summary', counts) }}</span>
      </div>
      <ul class="rows">
        <li v-for="s in students" :key="s.id" class="row">
          <span class="name">{{ s.name }}</span>
          <span class="marks" role="group" :aria-label="s.name">
            <button v-for="m in MARKS" :key="m" class="m" :class="[m, { on: markOf(s) === m }]" :aria-pressed="markOf(s) === m" :aria-label="t('classroom.attendance.mark', { mark: t('classroom.attendance.marks.' + m), name: s.name })" @click="setMark(s, m)">{{ t('classroom.attendance.marks.' + m) }}</button>
          </span>
          <input v-keep-typing :key="date + s.id" class="note" :value="noteOf(s)" :placeholder="t('classroom.attendance.note', { name: s.name })" :aria-label="t('classroom.attendance.note', { name: s.name })" @change="setNote(s, $event)" />
        </li>
      </ul>
    </template>
    <template v-else>
      <div class="bar">
        <label class="w-muted">{{ t('classroom.attendance.monthOf') }} <input v-model="month" type="month" class="date" :aria-label="t('classroom.attendance.monthOf')" /></label>
        <button class="btn-ghost" @click="monthCsv">{{ t('classroom.attendance.csv') }}</button>
      </div>
      <div class="grid-wrap">
        <table class="grid">
          <thead><tr><th></th><th v-for="d in monthDays" :key="d" :title="niceDate(d)">{{ Number(d.slice(8)) }}</th><th v-for="m in MARKS" :key="m" class="tot" :title="t('classroom.attendance.marks.' + m)">{{ t('classroom.attendance.short.' + m) }}</th></tr></thead>
          <tbody>
            <tr v-for="s in students" :key="s.id">
              <th scope="row">{{ s.name }}</th>
              <td v-for="d in monthDays" :key="d" :class="cell(s, d)">{{ cell(s, d) ? t('classroom.attendance.short.' + cell(s, d)) : '' }}</td>
              <td v-for="m in MARKS" :key="m" class="tot">{{ totals(s)[m] }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<style scoped>
.att { display: flex; flex-direction: column; gap: 12px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.chip { padding: 6px 13px; border-radius: 999px; border: 1px solid var(--line-strong); background: var(--surface); font-size: 13px; font-weight: 600; color: var(--ink); }
.chip.on { background: var(--ink); border-color: var(--ink); color: #fff; }
.date { border: 1px solid var(--line-strong); border-radius: 10px; padding: 7px 10px; font: inherit; }
.when { font: 700 15px var(--font-head); margin-left: 6px; }
.summary { font-size: 13.5px; }
.rows { list-style: none; display: flex; flex-direction: column; gap: 6px; }
.row { display: grid; grid-template-columns: minmax(120px, 200px) auto 1fr; gap: 10px; align-items: center; padding: 6px 10px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
.name { font-weight: 700; }
.marks { display: flex; gap: 4px; }
.m { padding: 6px 10px; border-radius: 8px; border: 1px solid var(--line-strong); font-size: 13px; font-weight: 600; color: var(--ink); background: var(--surface); }
.m.present.on { background: var(--green-soft); border-color: var(--green); color: var(--green-ink); }
.m.late.on { background: #FFF4D6; border-color: #E0A106; color: #6B4E00; }
.m.absent.on { background: #FDECEA; border-color: #D7261B; color: #B42318; }
.m.excused.on { background: var(--cloud); border-color: var(--ink); }
.note { border: 1px solid var(--line); border-radius: 8px; padding: 6px 9px; font: inherit; font-size: 13.5px; min-width: 0; }
.grid-wrap { overflow: auto; border: 1px solid var(--line); border-radius: 12px; }
.grid { border-collapse: collapse; font-size: 13px; }
.grid th, .grid td { border: 1px solid var(--line); padding: 4px 6px; text-align: center; min-width: 26px; }
.grid th[scope='row'] { text-align: left; white-space: nowrap; position: sticky; left: 0; background: var(--surface); }
.grid td.present { background: #E6F6EC; }
.grid td.late { background: #FFF4D6; }
.grid td.absent { background: #FDECEA; }
.grid td.excused { background: var(--cloud); }
.grid .tot { font-weight: 800; background: var(--cloud); }
@media (max-width: 760px) { .row { grid-template-columns: 1fr; } }
</style>
