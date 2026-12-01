<script setup>
// Routines: things that happen by themselves at set times while Classroom Stack is open on this
// computer (music, a timer, a message, the right stack). Today's timeline, the class's routines with
// an on switch, Try it now, edit, copy and delete, and five ideas to start from.
import { ref, computed, onUnmounted } from 'vue';
import RoutineEditor from './RoutineEditor.vue';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { act } from '../../data/status.js';
import { prefs } from '../../data/prefs.js';
import { routines as runner, startRoutines, tryNow, stopTrial, pauseUntil } from '../../data/routines.js';
import { IDEAS, routineFromIdea } from '../../data/routineIdeas.js';
import { periodsOf } from '../../data/classroom.js';
import { today } from '../../kit/day.js';
import { t, tl, tx, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ cls: Object, classId: String, list: Object, students: Array });
startRoutines();

const live = useLive(async () => ({ routines: await repo.routines.list(props.classId), stacks: await repo.stacks.list() }), ['routines', 'stacks']);
const routineList = computed(() => (live.value.value && live.value.value.routines) || []);
const stacks = computed(() => ((live.value.value && live.value.value.stacks) || []).slice().sort((a, b) => Number(b.classId === props.classId) - Number(a.classId === props.classId) || a.title.localeCompare(b.title)));
const stackTitle = (id) => (stacks.value.find((s) => s.id === id) || {}).title || t('routines.missingStack');
const periods = computed(() => periodsOf(props.cls));

// ---- when, in words
const DAY_NAMES = tl('routines.days.short');
function daysText(days) {
  const d = [...days].sort();
  if (d.length === 7) return t('routines.days.everyDay');
  if (d.join() === '0,1,2,3,4') return t('routines.days.weekdays');
  return d.map((i) => DAY_NAMES[i]).join(', ');
}
function clock(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(currentLocale(), { hour: 'numeric', minute: '2-digit', hour12: prefs.timeFormat === '12h' });
}
function periodName(r) {
  const p = periods.value[r.start.period];
  return r.start.periodLabel || (p && p.label) || '?';
}
function whenText(r) {
  const s = r.start, days = daysText(r.days);
  if (s.kind === 'time') return t('routines.when.time', { days, time: s.time ? clock(s.time) : '—' });
  const period = periodName(r);
  if (s.kind === 'period-start') {
    if (!s.offset) return t('routines.when.start', { days, period });
    return t(s.offset > 0 ? 'routines.when.afterStart' : 'routines.when.beforeStart', { days, period, n: Math.abs(s.offset) });
  }
  if (!s.offset) return t('routines.when.end', { days, period });
  return t(s.offset < 0 ? 'routines.when.beforeEnd' : 'routines.when.afterEnd', { days, period, n: Math.abs(s.offset) });
}
const ICON = { open: '📚', timer: '⏱️', music: '🎵', 'stop-music': '🔇', message: '💬', sound: '🔔', 'next-screen': '➡️' };
const SOUND = { chime: 'Chime', bell: 'Bell', gong: 'Gong', beep: 'Beeps' };
function stepText(s) {
  const min = (n) => t('routines.minutes', { n });
  switch (s.action) {
    case 'open': return stackTitle(s.stackId);
    case 'timer': return (s.text || t('routines.action.timer')) + ' · ' + min(s.minutes);
    case 'music': return (s.music.startsWith('builtin:') ? t('music.builtin.' + s.music.slice(8)) : t('routines.editor.yourMusic')) + ' · ' + min(s.minutes);
    case 'message': return s.text.length > 48 ? s.text.slice(0, 46) + '…' : s.text;
    case 'sound': return tx(SOUND[s.sound] || 'Chime');
    default: return t('routines.action.' + s.action);
  }
}

// ---- today
const todaySteps = computed(() => runner.steps.filter((p) => p.classId === props.classId && !String(p.key).startsWith('trial:')));
const nowMs = ref(Date.now());
const clockTimer = setInterval(() => { nowMs.value = Date.now(); }, 15000);
onUnmounted(() => clearInterval(clockTimer));
const paused = computed(() => !!runner.pausedUntil && runner.pausedUntil >= today());
const atText = (ms) => new Date(ms).toLocaleTimeString(currentLocale(), { hour: 'numeric', minute: '2-digit', hour12: prefs.timeFormat === '12h' });
const pausedText = computed(() => (runner.pausedUntil === today() ? t('routines.pausedToday') : t('routines.pausedThrough', { date: new Date(runner.pausedUntil + 'T12:00:00').toLocaleDateString(currentLocale(), { weekday: 'long', month: 'long', day: 'numeric' }) })));
const pauseDate = ref('');

// ---- editing
const editing = ref(null); // { routine, isNew }
function edit(r) { editing.value = { routine: r, isNew: false }; }
function newRoutine() {
  editing.value = { routine: { title: '', on: true, days: [0, 1, 2, 3, 4], start: { kind: 'time', time: '08:40', period: 0, periodLabel: '', offset: 0 }, steps: [] }, isNew: true };
}
function fromIdea(idea) {
  editing.value = { routine: routineFromIdea(idea, periods.value), isNew: true };
  ideasOpen.value = false;
}
async function saveRoutine(d) {
  const { isNew, routine } = editing.value;
  const fields = { title: d.title, on: d.on, days: d.days, start: d.start, steps: d.steps };
  const ok = await act(isNew ? t('undo.addRoutine') : t('undo.editRoutine'), () => (isNew ? repo.routines.create(props.classId, fields) : repo.routines.update(routine.id, fields)));
  if (ok) editing.value = null;
}
const toggle = (r) => act(t('undo.editRoutine'), () => repo.routines.setOn(r.id, !r.on));
const copy = (r) => act(t('undo.addRoutine'), () => repo.routines.duplicate(r.id, t('routines.copyName', { name: r.title })));
function remove(r) { if (window.confirm(t('routines.confirmDelete', { name: r.title }))) act(t('undo.deleteRoutine'), () => repo.routines.remove(r.id)); }
const ideasOpen = ref(false);
</script>

<template>
  <section class="rt">
    <div class="bar">
      <p class="intro">{{ t('routines.intro') }}</p>
      <span class="spacer"></span>
      <div class="ideas-wrap">
        <button class="btn-ghost" :aria-expanded="ideasOpen" @click="ideasOpen = !ideasOpen">💡 {{ t('routines.startFromIdea') }}</button>
        <div v-if="ideasOpen" class="ideas" role="menu">
          <button v-for="idea in IDEAS" :key="idea" role="menuitem" @click="fromIdea(idea)">
            <strong>{{ t('routines.ideas.' + idea + '.title') }}</strong><span>{{ t('routines.ideas.' + idea + '.about') }}</span>
          </button>
        </div>
      </div>
      <button class="btn-primary" @click="newRoutine">+ {{ t('routines.new') }}</button>
    </div>

    <div v-if="paused" class="paused" role="status">
      <span>⏸ {{ pausedText }}</span>
      <button class="btn-ghost" @click="pauseUntil(null)">{{ t('routines.resume') }}</button>
    </div>

    <section v-if="routineList.length" class="today" :aria-label="t('routines.today')">
      <h3>{{ t('routines.today') }}</h3>
      <ol v-if="todaySteps.length" class="timeline">
        <li v-for="p in todaySteps" :key="p.key" :class="{ past: (p.end || p.at) < nowMs, now: p.at <= nowMs && (p.end || p.at) >= nowMs }">
          <span class="at">{{ atText(p.at) }}</span>
          <span class="icon" aria-hidden="true">{{ ICON[p.step.action] }}</span>
          <span class="what"><strong>{{ p.title }}</strong> · {{ stepText(p.step) }}</span>
        </li>
      </ol>
      <p v-else class="none">{{ paused ? pausedText : t('routines.noneToday') }}</p>
      <div v-if="!paused" class="pause-row">
        <button class="btn-ghost" @click="pauseUntil(today())">⏸ {{ t('routines.pauseToday') }}</button>
        <label class="pause-until">{{ t('routines.pauseUntil') }} <input v-model="pauseDate" type="date" :min="today()" :aria-label="t('routines.pauseUntil')" /></label>
        <button class="btn-ghost" :disabled="!pauseDate" @click="pauseUntil(pauseDate); pauseDate = ''">{{ t('routines.pause') }}</button>
      </div>
    </section>

    <div v-if="!routineList.length && !live.loading.value" class="empty">
      <p>{{ t('routines.empty') }}</p>
      <div class="idea-cards">
        <button v-for="idea in IDEAS" :key="idea" class="idea-card" @click="fromIdea(idea)">
          <strong>{{ t('routines.ideas.' + idea + '.title') }}</strong>
          <span>{{ t('routines.ideas.' + idea + '.about') }}</span>
        </button>
      </div>
    </div>

    <ul v-else class="cards">
      <li v-for="r in routineList" :key="r.id" class="card" :class="{ off: !r.on }">
        <div class="card-head">
          <label class="switch" :title="r.on ? t('routines.turnOff') : t('routines.turnOn')">
            <input type="checkbox" role="switch" :checked="r.on" :aria-label="t('routines.onFor', { name: r.title })" @change="toggle(r)" />
            <span></span>
          </label>
          <div class="titles">
            <strong>{{ r.title }}</strong>
            <span class="when">{{ whenText(r) }}</span>
          </div>
        </div>
        <ul class="chips">
          <li v-for="(s, i) in r.steps" :key="i"><span aria-hidden="true">{{ ICON[s.action] }}</span> <template v-if="s.at">{{ t('routines.plusMinutes', { n: s.at }) }} · </template>{{ stepText(s) }}</li>
        </ul>
        <div class="actions">
          <button v-if="runner.trial && runner.trial.routineId === r.id" class="btn-ghost" @click="stopTrial">■ {{ t('routines.stopTrying') }}</button>
          <button v-else class="btn-ghost" @click="tryNow(r.id)">▶ {{ t('routines.tryNow') }}</button>
          <button class="btn-ghost" @click="edit(r)">{{ t('routines.edit') }}</button>
          <button class="btn-ghost" @click="copy(r)">{{ t('routines.copy') }}</button>
          <button class="btn-ghost" @click="remove(r)">{{ t('routines.delete') }}</button>
        </div>
      </li>
    </ul>
    <p class="note w-muted">{{ t('routines.note') }}</p>

    <RoutineEditor v-if="editing" :routine="editing.routine" :is-new="editing.isNew" :cls="cls" :stacks="stacks" @save="saveRoutine" @cancel="editing = null" />
  </section>
</template>

<style scoped>
.rt { display: flex; flex-direction: column; gap: 14px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.intro { font-size: 14px; color: var(--muted); max-width: 640px; }
.spacer { flex: 1; }
.ideas-wrap { position: relative; }
.ideas { position: absolute; right: 0; top: calc(100% + 6px); z-index: 20; width: 340px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; box-shadow: var(--shadow-lg); padding: 6px; display: flex; flex-direction: column; }
.ideas button { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; text-align: left; padding: 8px 10px; border-radius: 10px; }
.ideas button:hover { background: var(--cloud); }
.ideas strong { font: 700 14px var(--font-head); }
.ideas span { font-size: 12.5px; color: var(--muted); }
.paused { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px; background: var(--yellow-soft); color: var(--yellow-ink); font-weight: 600; font-size: 14px; }
.today { padding: 14px 16px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); display: flex; flex-direction: column; gap: 8px; }
.today h3 { font: 700 15px var(--font-head); }
.timeline { list-style: none; display: flex; flex-direction: column; gap: 2px; }
.timeline li { display: flex; align-items: baseline; gap: 10px; font-size: 13.5px; padding: 3px 0; }
.timeline li.past { color: var(--muted); }
.timeline li.now { color: var(--signal-ink); font-weight: 600; }
.at { flex: none; width: 5.6em; font-variant-numeric: tabular-nums; color: var(--muted); }
.icon { flex: none; }
.none { font-size: 13.5px; color: var(--muted); }
.pause-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 6px; border-top: 1px solid var(--line); }
.pause-until { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--muted); }
.pause-until input { border: 1px solid var(--line-strong); border-radius: 8px; padding: 6px 8px; font: inherit; }
.empty { display: flex; flex-direction: column; gap: 12px; padding: 20px; border: 1px dashed var(--line-strong); border-radius: 14px; color: var(--muted); }
.idea-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
.idea-card { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; text-align: left; padding: 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); color: var(--ink); }
.idea-card:hover { border-color: var(--signal); }
.idea-card strong { font: 700 15px var(--font-head); }
.idea-card span { font-size: 13px; color: var(--muted); }
.cards { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 12px; }
.card { display: flex; flex-direction: column; gap: 10px; padding: 14px; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); }
.card.off { background: var(--cloud); }
.card.off .titles strong { color: var(--muted); }
.card-head { display: flex; align-items: flex-start; gap: 12px; }
.titles { display: flex; flex-direction: column; min-width: 0; }
.titles strong { font: 700 16px var(--font-head); }
.when { font-size: 13px; color: var(--muted); }
.chips { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; }
.chips li { font-size: 12.5px; padding: 4px 9px; border-radius: 999px; background: var(--cloud); border: 1px solid var(--line); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.actions { display: flex; flex-wrap: wrap; gap: 6px; }
.actions .btn-ghost { padding: 6px 11px; font-size: 13px; }
.switch { position: relative; flex: none; width: 42px; height: 24px; margin-top: 2px; }
.switch input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; z-index: 1; }
.switch span { position: absolute; inset: 0; border-radius: 999px; background: var(--line-strong); transition: background .15s; }
.switch span::after { content: ''; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; box-shadow: var(--shadow-sm); transition: transform .15s; }
.switch input:checked + span { background: var(--green-ink); }
.switch input:checked + span::after { transform: translateX(18px); }
.switch input:focus-visible + span { outline: 2px solid var(--signal); outline-offset: 2px; }
.note { font-size: 12.5px; }
</style>
