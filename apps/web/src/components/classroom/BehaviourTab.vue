<script setup>
// Behaviour and points: choose one student, a few, or the whole class, then tap what you noticed.
// Positive buttons give points; concerns are logged without points (both are editable per class).
// The log can be filtered, downloaded as a CSV, or printed as a report (or saved as a PDF from the
// print dialog).
import { ref, computed } from 'vue';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { act, toast } from '../../data/status.js';
import { today } from '../../kit/day.js';
import { behavioursOf, behaviourLines, parseBehaviours, csv, download, niceDate } from '../../data/classroom.js';
import { mondayOf } from '@classroomstack/core';
import { t } from '../../kit/i18n.js';

const props = defineProps({ cls: Object, classId: String, list: Object, students: Array });
const buttons = computed(() => behavioursOf(props.cls));
const picked = ref([]);
const note = ref('');
const nameOf = (id) => (props.students.find((s) => s.id === id) || { name: '?' }).name;
const toggle = (id) => { picked.value = picked.value.includes(id) ? picked.value.filter((x) => x !== id) : [...picked.value, id]; };
const everyone = () => { picked.value = picked.value.length === props.students.length ? [] : props.students.map((s) => s.id); };

async function log(b) {
  if (!picked.value.length) { toast(t('classroom.behaviour.pickFirst')); return; }
  const ids = picked.value.slice();
  const done = await act(null, () => repo.log.add(ids, { classId: props.classId, date: today(), kind: b.kind, label: b.label, points: b.points, note: note.value.trim() }));
  if (done) {
    toast(t('classroom.behaviour.logged', { label: b.label, names: ids.length === props.students.length ? t('classroom.behaviour.everyone') : ids.map(nameOf).join(', ') }), { kind: 'success' });
    note.value = '';
    picked.value = []; // so the next tap can't land on the wrong student
  }
}
async function adjust() {
  if (!picked.value.length) { toast(t('classroom.behaviour.pickFirst')); return; }
  const n = Math.round(Number(window.prompt(t('classroom.behaviour.adjustPrompt', { names: picked.value.map(nameOf).join(', ') }), '1')));
  if (!n) return;
  await act(null, () => repo.log.add(picked.value.slice(), { classId: props.classId, date: today(), kind: 'adjust', label: t('classroom.behaviour.adjusted'), points: n, note: note.value.trim() }));
  note.value = '';
  picked.value = [];
}

// The log
const who = ref('');
const kind = ref('all');
const range = ref('week');
const from = computed(() => (range.value === 'week' ? mondayOf(today()) : range.value === 'month' ? today().slice(0, 8) + '01' : ''));
const logLive = useLive(() => repo.log.list(props.classId, { studentId: who.value || undefined, from: from.value || undefined }), ['logEntries'], () => [who.value, from.value].join('|'));
const entries = computed(() => (logLive.value.value || []).filter((e) => kind.value === 'all' || e.kind === kind.value));
const remove = (e) => act(null, () => repo.log.remove(e.id));

function rows() {
  return [[t('classroom.behaviour.date'), t('classroom.behaviour.student'), t('classroom.behaviour.kind'), t('classroom.behaviour.what'), t('classroom.behaviour.points'), t('classroom.behaviour.noteCol')],
    ...entries.value.map((e) => [e.date, nameOf(e.studentId), t('classroom.behaviour.kinds.' + e.kind), e.label, e.points, e.note])];
}
const exportCsv = () => download(`behaviour-${props.cls.title.replace(/[^\w-]+/g, '-')}-${today()}.csv`, csv(rows()));
function printReport() {
  const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const list = entries.value;
  const per = {};
  for (const e of list) { const p = (per[e.studentId] ||= { pos: 0, con: 0, pts: 0 }); if (e.kind === 'positive') p.pos++; if (e.kind === 'concern') p.con++; p.pts += e.points; }
  const dates = list.map((e) => e.date).sort();
  const summary = Object.entries(per).sort((a, b) => nameOf(a[0]).localeCompare(nameOf(b[0]))).map(([id, p]) => `<tr><td>${esc(nameOf(id))}</td><td>${p.pos}</td><td>${p.con}</td><td>${p.pts}</td></tr>`).join('');
  const body = list.map((e) => `<tr><td>${esc(e.date)}</td><td>${esc(nameOf(e.studentId))}</td><td>${esc(e.label)}</td><td>${e.points || ''}</td><td>${esc(e.note)}</td></tr>`).join('');
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(t('classroom.behaviour.reportTitle', { cls: props.cls.title }))}</title><style>body{font-family:sans-serif;margin:16mm;font-size:12px}h1{font-size:18px}table{border-collapse:collapse;width:100%;margin:10px 0 18px}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left}th{background:#eee}</style>
    <h1>${esc(t('classroom.behaviour.reportTitle', { cls: props.cls.title }))}</h1><p>${dates.length ? esc(t('classroom.behaviour.reportRange', { from: dates[0], to: dates[dates.length - 1] })) : ''}</p>
    <table><tr><th>${esc(t('classroom.behaviour.student'))}</th><th>${esc(t('classroom.behaviour.noticed'))}</th><th>${esc(t('classroom.behaviour.concerns'))}</th><th>${esc(t('classroom.behaviour.points'))}</th></tr>${summary}</table>
    <table><tr><th>${esc(t('classroom.behaviour.date'))}</th><th>${esc(t('classroom.behaviour.student'))}</th><th>${esc(t('classroom.behaviour.what'))}</th><th>${esc(t('classroom.behaviour.points'))}</th><th>${esc(t('classroom.behaviour.noteCol'))}</th></tr>${body}</table>`);
  win.document.close();
  win.print();
}

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = behaviourLines(buttons.value); editing.value = true; }
async function saveButtons() {
  const list = parseBehaviours(draft.value.split('\n'));
  if (list.length) await act(null, () => repo.classes.update(props.classId, { behaviours: list }));
  editing.value = false;
}
const shortDate = (d) => niceDate(d, { month: 'short', day: 'numeric' });
</script>

<template>
  <section class="beh">
    <div class="who">
      <span class="w-muted lbl">{{ t('classroom.behaviour.who') }}</span>
      <button class="chip" :class="{ on: picked.length === students.length }" :aria-pressed="picked.length === students.length" @click="everyone">{{ t('classroom.behaviour.everyone') }}</button>
      <button v-for="s in students" :key="s.id" class="chip" :class="{ on: picked.includes(s.id) }" :aria-pressed="picked.includes(s.id)" @click="toggle(s.id)">{{ s.name }}</button>
      <button v-if="picked.length" class="link-btn" @click="picked = []">{{ t('classroom.behaviour.clearPick') }}</button>
    </div>
    <div v-if="!editing" class="buttons">
      <div class="group">
        <span class="w-muted lbl">{{ t('classroom.behaviour.noticed') }}</span>
        <button v-for="b in buttons.filter((x) => x.kind === 'positive')" :key="b.label" class="bb positive" @click="log(b)">{{ b.emoji }} {{ b.label }} <small v-if="b.points">+{{ b.points }}</small></button>
      </div>
      <div class="group">
        <span class="w-muted lbl">{{ t('classroom.behaviour.concerns') }}</span>
        <button v-for="b in buttons.filter((x) => x.kind === 'concern')" :key="b.label" class="bb concern" @click="log(b)">{{ b.emoji }} {{ b.label }} <small v-if="b.points">{{ b.points }}</small></button>
      </div>
      <div class="group">
        <input v-model="note" class="note" :placeholder="t('classroom.behaviour.note')" :aria-label="t('classroom.behaviour.note')" />
        <button class="btn-ghost" @click="adjust">± {{ t('classroom.behaviour.adjust') }}</button>
        <button class="link-btn" @click="edit">{{ t('classroom.behaviour.editButtons') }}</button>
      </div>
    </div>
    <div v-else class="edit">
      <label class="w-muted">{{ t('classroom.behaviour.buttonsLabel') }}</label>
      <textarea v-model="draft" rows="8" :aria-label="t('classroom.behaviour.buttonsLabel')"></textarea>
      <div class="bar"><button class="btn-ghost" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="btn-primary" @click="saveButtons">{{ t('classroom.behaviour.save') }}</button></div>
    </div>

    <h3 class="log-title">{{ t('classroom.behaviour.log') }}</h3>
    <div class="bar">
      <select v-model="who" class="sel" :aria-label="t('classroom.behaviour.student')"><option value="">{{ t('classroom.behaviour.all') }}</option><option v-for="s in students" :key="s.id" :value="s.id">{{ s.name }}</option></select>
      <select v-model="kind" class="sel" :aria-label="t('classroom.behaviour.kind')"><option v-for="k in ['all', 'positive', 'concern', 'reward', 'adjust']" :key="k" :value="k">{{ t('classroom.behaviour.kinds.' + k) }}</option></select>
      <select v-model="range" class="sel" :aria-label="t('classroom.behaviour.date')"><option v-for="r in ['week', 'month', 'all']" :key="r" :value="r">{{ t('classroom.behaviour.range.' + r) }}</option></select>
      <button class="btn-ghost" :disabled="!entries.length" @click="exportCsv">{{ t('classroom.behaviour.csv') }}</button>
      <button class="btn-ghost" :disabled="!entries.length" @click="printReport">{{ t('classroom.behaviour.print') }}</button>
    </div>
    <ul v-if="entries.length" class="log">
      <li v-for="e in entries" :key="e.id" :class="e.kind">
        <span class="d">{{ shortDate(e.date) }}</span>
        <span class="n">{{ nameOf(e.studentId) }}</span>
        <span class="l">{{ e.label }}<small v-if="e.note" class="w-muted"> · {{ e.note }}</small></span>
        <span class="p">{{ e.points > 0 ? '+' + e.points : e.points || '' }}</span>
        <button class="x" :aria-label="t('classroom.behaviour.remove')" :title="t('classroom.behaviour.remove')" @click="remove(e)">×</button>
      </li>
    </ul>
    <p v-else class="w-muted">{{ t('classroom.behaviour.empty') }}</p>
  </section>
</template>

<style scoped>
.beh { display: flex; flex-direction: column; gap: 12px; }
.who, .group, .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.lbl { font-size: 13px; font-weight: 700; margin-right: 4px; }
.chip { padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line-strong); background: var(--surface); font-size: 13.5px; font-weight: 600; color: var(--ink); }
.chip.on { background: var(--signal); border-color: var(--signal); color: #fff; }
.buttons { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.bb { padding: 9px 14px; border-radius: 12px; font-size: 14px; font-weight: 700; border: 2px solid; }
.bb.positive { border-color: #9CD8B6; background: #EAF7F0; color: var(--green-ink); }
.bb.concern { border-color: #F4C9A8; background: #FFF1E7; color: #8A3A0A; }
.bb small { font-weight: 800; margin-left: 2px; }
.note, .sel { border: 1px solid var(--line-strong); border-radius: 10px; padding: 7px 10px; font: inherit; font-size: 13.5px; }
.note { min-width: 16em; }
.edit { display: flex; flex-direction: column; gap: 8px; }
.edit textarea { border: 1px solid var(--line-strong); border-radius: 10px; padding: 8px 10px; font: inherit; font-size: 14px; }
.log-title { font: 700 16px var(--font-head); margin-top: 6px; }
.log { list-style: none; display: flex; flex-direction: column; gap: 4px; }
.log li { display: grid; grid-template-columns: 5em minmax(90px, 160px) 1fr auto 28px; gap: 10px; align-items: center; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); font-size: 14px; }
.log .n { font-weight: 700; }
.log .p { font-weight: 800; }
.log li.positive .p, .log li.adjust .p { color: var(--green-ink); }
.log li.reward .p { color: #B42318; }
.x { width: 26px; height: 26px; border-radius: 8px; color: var(--muted); }
.x:hover { background: var(--cloud); color: var(--ink); }
</style>
