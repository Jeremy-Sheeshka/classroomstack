<script setup>
// Planner: the week as days × periods. Each square holds notes and can link to a stack (open it from
// here) or a lesson. Copy last week to repeat a timetable; print the week for the sub folder.
import { ref, computed } from 'vue';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { act, toast } from '../../data/status.js';
import { today } from '../../kit/day.js';
import { mondayOf } from '@classroomstack/core';
import { periodsOf, periodLines, parsePeriods, addDays, niceDate, chosenTab, chosenLesson } from '../../data/classroom.js';
import { t, tl } from '../../kit/i18n.js';
import { useDialogFocus } from '../../kit/dialogFocus.js';
const dialogCard = ref(null);
useDialogFocus(dialogCard);

const props = defineProps({ cls: Object, classId: String, list: Object, students: Array });
const emit = defineEmits(['open-stack']);
const DAYS = tl('classroom.planner.days');
const week = ref(mondayOf(today()));
const periods = computed(() => periodsOf(props.cls));
const live = useLive(async () => ({
  plan: await repo.plans.forWeek(props.classId, week.value),
  stacks: (await repo.stacks.list()).sort((a, b) => Number(b.classId === props.classId) - Number(a.classId === props.classId) || a.title.localeCompare(b.title)),
  lessons: await repo.lessons.list({ classId: props.classId }),
}), ['plans', 'stacks', 'lessons'], () => week.value);
const data = computed(() => live.value.value || { plan: null, stacks: [], lessons: [] });
const cellOf = (d, p) => (data.value.plan ? data.value.plan.cells[`${d}:${p}`] : null) || null;
const stackName = (id) => (data.value.stacks.find((s) => s.id === id) || {}).title || '';
const lessonName = (id) => (data.value.lessons.find((l) => l.id === id) || {}).title || '';
const dayDate = (d) => addDays(week.value, d);

const editing = ref(null); // { d, p, text, stackId, lessonId }
function edit(d, p) { const c = cellOf(d, p) || {}; editing.value = { d, p, text: c.text || '', stackId: c.stackId || '', lessonId: c.lessonId || '' }; }
async function save() {
  const e = editing.value;
  await act(null, () => repo.plans.setCell(props.classId, week.value, `${e.d}:${e.p}`, { text: e.text, stackId: e.stackId || null, lessonId: e.lessonId || null }));
  editing.value = null;
}
async function clearCell() { const e = editing.value; await act(null, () => repo.plans.setCell(props.classId, week.value, `${e.d}:${e.p}`, null)); editing.value = null; }
async function copyLast() {
  const done = await act(null, () => repo.plans.copyWeek(props.classId, addDays(week.value, -7), week.value));
  toast(done ? t('classroom.planner.copied') : t('classroom.planner.nothingToCopy'), done ? { kind: 'success' } : undefined);
}
function openLesson(id) { chosenLesson.value = id; chosenTab.value = 'lessons'; }

const editingPeriods = ref(false);
const periodDraft = ref('');
function editPeriods() { periodDraft.value = periodLines(periods.value); editingPeriods.value = true; }
async function savePeriods() { const list = parsePeriods(periodDraft.value.split('\n')); if (list.length) await act(null, () => repo.classes.update(props.classId, { periods: list })); editingPeriods.value = false; }

function printWeek() {
  const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const head = '<tr><th></th>' + DAYS.map((d, i) => `<th>${esc(d)}<br><small>${esc(niceDate(dayDate(i), { month: 'short', day: 'numeric' }))}</small></th>`).join('') + '</tr>';
  const body = periods.value.map((p, pi) => `<tr><th>${esc(p.label)}<br><small>${esc([p.start, p.end].filter(Boolean).join('–'))}</small></th>` + DAYS.map((_, d) => {
    const c = cellOf(d, pi) || {};
    const links = [c.stackId && '📚 ' + stackName(c.stackId), c.lessonId && '📝 ' + lessonName(c.lessonId)].filter(Boolean).map(esc).join('<br>');
    return `<td>${esc(c.text).replace(/\n/g, '<br>')}${links ? '<div class="l">' + links + '</div>' : ''}</td>`;
  }).join('') + '</tr>').join('');
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(props.cls.title)}</title><style>@page{size:landscape;margin:10mm}body{font-family:sans-serif;font-size:11px}h1{font-size:16px}table{border-collapse:collapse;width:100%;table-layout:fixed}th,td{border:1px solid #999;padding:5px;vertical-align:top;text-align:left}th{background:#eee}.l{margin-top:4px;color:#555}</style><h1>${esc(props.cls.title)}: ${esc(t('classroom.planner.week', { date: niceDate(week.value) }))}</h1><table>${head}${body}</table>`);
  win.document.close();
  win.print();
}
</script>

<template>
  <section class="pl">
    <div class="bar">
      <button class="btn-ghost" :aria-label="t('classroom.planner.previous')" @click="week = addDays(week, -7)">‹</button>
      <strong class="when">{{ t('classroom.planner.week', { date: niceDate(week, { month: 'long', day: 'numeric', year: 'numeric' }) }) }}</strong>
      <button class="btn-ghost" :aria-label="t('classroom.planner.next')" @click="week = addDays(week, 7)">›</button>
      <button v-if="week !== mondayOf(today())" class="btn-ghost" @click="week = mondayOf(today())">{{ t('classroom.planner.thisWeek') }}</button>
      <span class="spacer"></span>
      <button class="btn-ghost" @click="copyLast">{{ t('classroom.planner.copyLast') }}</button>
      <button class="btn-ghost" @click="printWeek">{{ t('classroom.planner.print') }}</button>
      <button class="link-btn" @click="editPeriods">{{ t('classroom.planner.editPeriods') }}</button>
    </div>
    <div v-if="editingPeriods" class="periods-edit">
      <label class="w-muted">{{ t('classroom.planner.periodsLabel') }}</label>
      <textarea v-model="periodDraft" rows="7" :aria-label="t('classroom.planner.periodsLabel')"></textarea>
      <div class="bar"><button class="btn-ghost" @click="editingPeriods = false">{{ t('widgets.common.cancel') }}</button><button class="btn-primary" @click="savePeriods">{{ t('classroom.planner.save') }}</button></div>
    </div>
    <div class="grid-wrap">
      <table class="grid">
        <thead><tr><th></th><th v-for="(d, i) in DAYS" :key="d" :class="{ today: dayDate(i) === today() }">{{ d }}<small>{{ niceDate(dayDate(i), { month: 'short', day: 'numeric' }) }}</small></th></tr></thead>
        <tbody>
          <tr v-for="(p, pi) in periods" :key="p.label + pi">
            <th scope="row">{{ p.label }}<small v-if="p.start">{{ p.start }}{{ p.end ? '–' + p.end : '' }}</small></th>
            <td v-for="(d, di) in DAYS" :key="d">
              <button class="cell" :aria-label="t('classroom.planner.edit', { day: d, period: p.label })" @click="edit(di, pi)">
                <span v-if="cellOf(di, pi)" class="txt">{{ cellOf(di, pi).text }}</span>
                <span v-if="cellOf(di, pi) && cellOf(di, pi).stackId" class="link">📚 {{ stackName(cellOf(di, pi).stackId) }}</span>
                <span v-if="cellOf(di, pi) && cellOf(di, pi).lessonId" class="link">📝 {{ lessonName(cellOf(di, pi).lessonId) }}</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="editing" class="tc-modal" @click.self="editing = null" @keydown.esc="editing = null">
      <div ref="dialogCard" class="tc-modal-card" tabindex="-1" role="dialog" :aria-label="t('classroom.planner.cell', { day: DAYS[editing.d], period: periods[editing.p].label })">
        <div class="tc-modal-head"><h3>{{ t('classroom.planner.cell', { day: DAYS[editing.d], period: periods[editing.p].label }) }}</h3><button class="tc-modal-x" :aria-label="t('shortcuts.close')" @click="editing = null">×</button></div>
        <div class="tc-modal-body">
          <label class="f">{{ t('classroom.planner.notes') }}<textarea v-model="editing.text" rows="4"></textarea></label>
          <label class="f">{{ t('classroom.planner.stack') }}
            <select v-model="editing.stackId"><option value="">{{ t('classroom.planner.none') }}</option><option v-for="s in data.stacks" :key="s.id" :value="s.id">{{ s.title }}</option></select>
          </label>
          <button v-if="editing.stackId" class="link-btn" @click="emit('open-stack', editing.stackId)">{{ t('classroom.planner.openStack') }}</button>
          <label class="f">{{ t('classroom.planner.lesson') }}
            <select v-model="editing.lessonId"><option value="">{{ t('classroom.planner.none') }}</option><option v-for="l in data.lessons" :key="l.id" :value="l.id">{{ l.title }}</option></select>
          </label>
          <button v-if="editing.lessonId" class="link-btn" @click="openLesson(editing.lessonId)">{{ t('classroom.planner.openLesson') }}</button>
        </div>
        <div class="tc-modal-actions">
          <button class="btn-ghost" @click="clearCell">{{ t('classroom.planner.clear') }}</button>
          <button class="btn-primary" @click="save">{{ t('classroom.planner.save') }}</button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pl { display: flex; flex-direction: column; gap: 12px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.when { font: 700 15px var(--font-head); }
.spacer { flex: 1; }
.periods-edit { display: flex; flex-direction: column; gap: 6px; }
.periods-edit textarea, .f textarea, .f select { border: 1px solid var(--line-strong); border-radius: 10px; padding: 8px 10px; font: inherit; font-size: 14px; }
.grid-wrap { overflow: auto; }
.grid { width: 100%; border-collapse: separate; border-spacing: 4px; table-layout: fixed; min-width: 760px; }
.grid th { font: 700 13px var(--font-head); color: var(--ink); text-align: left; padding: 4px 6px; vertical-align: top; }
.grid th small { display: block; font: 500 11.5px var(--font); color: var(--muted); }
.grid th.today { color: var(--signal-ink); }
.grid th[scope='row'] { width: 130px; }
.grid td { padding: 0; vertical-align: top; }
.cell { width: 100%; min-height: 64px; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: 7px 8px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); text-align: left; font-size: 13px; color: var(--ink); }
.cell:hover { border-color: var(--signal); }
.txt { white-space: pre-line; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
.link { font-size: 12px; font-weight: 600; color: var(--signal-ink); }
.f { display: flex; flex-direction: column; gap: 5px; font-size: 13px; font-weight: 700; color: var(--muted); }
</style>
