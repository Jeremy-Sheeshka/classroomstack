<script setup>
// Edit one routine: its name, when it starts (a clock time, or by one of the class's periods), on which
// days, and its steps (each some minutes after the start). Works on a copy; Save hands it back.
import { ref, computed, watch } from 'vue';
import { plain } from '@classroomstack/core';
import { repo } from '../../data/repo.js';
import { pickFiles } from '../../data/ui.js';
import { periodsOf } from '../../data/classroom.js';
import { playSound } from '../../kit/audio.js';
import { useDialogFocus } from '../../kit/dialogFocus.js';
import { t, tl, tx } from '../../kit/i18n.js';

const props = defineProps({ routine: Object, cls: Object, stacks: { type: Array, default: () => [] }, isNew: Boolean });
const emit = defineEmits(['save', 'cancel']);
const card = ref(null);
useDialogFocus(card);

const draft = ref(plain(props.routine));
const periods = computed(() => periodsOf(props.cls));
const DAY_NAMES = tl('routines.days.short');
const ACTIONS = ['open', 'timer', 'music', 'message', 'sound', 'stop-music', 'next-screen'];
const SOUNDS = [['chime', 'Chime'], ['bell', 'Bell'], ['gong', 'Gong'], ['beep', 'Beeps']];
const BUILT_IN = ['calm', 'focus', 'upbeat'];
/** A step's field, named with its step number ("Step 2: Minutes"), so every field has a name of its own. */
const sf = (i, field) => t('routines.editor.stepField', { n: i + 1, field: t('routines.editor.' + field) });

function toggleDay(d) {
  const set = new Set(draft.value.days);
  if (set.has(d)) set.delete(d); else set.add(d);
  draft.value.days = [...set].sort();
}
function setPeriod(i) {
  draft.value.start.period = Number(i);
  draft.value.start.periodLabel = (periods.value[i] && periods.value[i].label) || '';
}
// "before the end" is stored as a negative offset; the form shows minutes before
const before = computed({
  get: () => Math.max(0, -draft.value.start.offset),
  set: (v) => { draft.value.start.offset = -Math.max(0, Math.min(120, Number(v) || 0)); },
});
const after = computed({
  get: () => draft.value.start.offset,
  set: (v) => { draft.value.start.offset = Math.max(-120, Math.min(120, Number(v) || 0)); },
});
watch(() => draft.value.start.kind, (k) => {
  if (k === 'time' && !draft.value.start.time) draft.value.start.time = '08:40';
  if (k !== 'time') { draft.value.start.offset = k === 'period-end' ? -2 : 0; if (!draft.value.start.periodLabel) setPeriod(draft.value.start.period || 0); }
});

const blank = (action, at) => ({ at, action, stackId: null, screenId: null, minutes: action === 'music' ? 10 : 5, text: '', sound: 'chime', music: action === 'music' ? 'builtin:calm' : '' });
function addStep() {
  const last = draft.value.steps[draft.value.steps.length - 1];
  draft.value.steps.push(blank('timer', last ? last.at : 0));
}
function setAction(s, action) { Object.assign(s, blank(action, s.at), { text: s.text }); }
function move(i, d) { const st = draft.value.steps; const j = i + d; if (j < 0 || j >= st.length) return; [st[i], st[j]] = [st[j], st[i]]; }
function removeStep(i) { draft.value.steps.splice(i, 1); }

// screens of the stacks that steps open, for "which screen"
const screensOf = ref({});
watch(() => draft.value.steps.map((s) => s.stackId).filter(Boolean).join(','), async () => {
  for (const s of draft.value.steps) if (s.stackId && !screensOf.value[s.stackId]) screensOf.value = { ...screensOf.value, [s.stackId]: await repo.screens.list(s.stackId) };
}, { immediate: true });

// the music a step plays: built in, or the teacher's own songs (a playlist)
const fileNames = ref({});
async function nameMusic(src) {
  if (!src || src.startsWith('builtin:') || fileNames.value[src]) return;
  const ids = src.replace(/^files?:/, '').split(',').filter(Boolean);
  const first = await repo.files.get(ids[0]);
  const name = first ? first.name.replace(/\.[^.]+$/, '') : t('routines.editor.yourMusic');
  fileNames.value = { ...fileNames.value, [src]: ids.length > 1 ? t('music.playlistTitle', { first: name, n: ids.length - 1 }) : name };
}
watch(() => draft.value.steps.map((s) => s.music).join('|'), () => draft.value.steps.forEach((s) => nameMusic(s.music)), { immediate: true });
async function chooseMusic(s, value) {
  if (value !== 'choose') { s.music = value; return; }
  const files = await pickFiles({ kinds: ['audio'], title: t('routines.editor.chooseSongs'), folder: '/Music', max: 40 });
  if (files && files.length) s.music = (files.length > 1 ? 'files:' : 'file:') + files.map((f) => f.id).join(',');
}

const problem = computed(() => {
  const d = draft.value;
  if (!d.title.trim()) return t('routines.editor.needName');
  if (!d.days.length) return t('routines.editor.needDay');
  if (d.start.kind === 'time' && !/^\d{2}:\d{2}$/.test(d.start.time)) return t('routines.editor.needTime');
  if (!d.steps.length) return t('routines.editor.needStep');
  if (d.steps.some((s) => s.action === 'open' && !s.stackId)) return t('routines.editor.needStack');
  if (d.steps.some((s) => s.action === 'message' && !s.text.trim())) return t('routines.editor.needMessage');
  return '';
});
function save() {
  if (problem.value) return;
  const d = plain(draft.value);
  d.title = d.title.trim();
  d.steps = d.steps.map((s) => ({ ...s, at: Math.max(0, Math.min(600, Number(s.at) || 0)), minutes: Math.max(0.25, Math.min(240, Number(s.minutes) || 5)) }));
  emit('save', d);
}
</script>

<template>
  <div class="tc-modal" @click.self="emit('cancel')" @keydown.esc="emit('cancel')">
    <div ref="card" class="tc-modal-card re" tabindex="-1" role="dialog" :aria-label="isNew ? t('routines.editor.newTitle') : t('routines.editor.editTitle')">
      <div class="tc-modal-head"><h3>{{ isNew ? t('routines.editor.newTitle') : t('routines.editor.editTitle') }}</h3><button class="tc-modal-x" :aria-label="t('shortcuts.close')" @click="emit('cancel')">×</button></div>
      <div class="tc-modal-body re-body">
        <label class="f">{{ t('routines.editor.name') }}<input v-model="draft.title" maxlength="120" /></label>

        <fieldset class="f">
          <legend>{{ t('routines.editor.when') }}</legend>
          <div class="row">
            <select v-model="draft.start.kind" :aria-label="t('routines.editor.when')">
              <option value="time">{{ t('routines.editor.atTime') }}</option>
              <option value="period-start">{{ t('routines.editor.periodStart') }}</option>
              <option value="period-end">{{ t('routines.editor.periodEnd') }}</option>
            </select>
            <input v-if="draft.start.kind === 'time'" v-model="draft.start.time" type="time" :aria-label="t('routines.editor.time')" />
            <template v-else>
              <select :value="draft.start.period" :aria-label="t('routines.editor.period')" @change="setPeriod($event.target.value)">
                <option v-for="(p, i) in periods" :key="i" :value="i">{{ p.label }}{{ p.start ? ' (' + p.start + (p.end ? '–' + p.end : '') + ')' : '' }}</option>
              </select>
              <label v-if="draft.start.kind === 'period-end'" class="mini"><input v-model.number="before" type="number" min="0" max="120" :aria-label="t('routines.editor.minutesBefore')" />{{ t('routines.editor.minutesBefore') }}</label>
              <label v-else class="mini"><input v-model.number="after" type="number" min="-120" max="120" :aria-label="t('routines.editor.minutesAfter')" />{{ t('routines.editor.minutesAfter') }}</label>
            </template>
          </div>
          <p v-if="draft.start.kind !== 'time' && !periods.some((p) => p.start)" class="hint">{{ t('routines.editor.periodsNeedTimes') }}</p>
        </fieldset>

        <fieldset class="f">
          <legend>{{ t('routines.editor.days') }}</legend>
          <div class="days">
            <button v-for="(name, d) in DAY_NAMES" :key="d" type="button" class="day" :class="{ on: draft.days.includes(d) }" :aria-pressed="draft.days.includes(d)" @click="toggleDay(d)">{{ name }}</button>
          </div>
        </fieldset>

        <fieldset class="f">
          <legend>{{ t('routines.editor.steps') }}</legend>
          <ol class="steps">
            <li v-for="(s, i) in draft.steps" :key="i" class="step">
              <div class="row">
                <label class="mini">{{ t('routines.editor.after') }}<input v-model.number="s.at" type="number" min="0" max="600" step="0.5" :aria-label="t('routines.editor.afterMinutes', { n: i + 1 })" />{{ t('routines.editor.min') }}</label>
                <select :value="s.action" :aria-label="t('routines.editor.action', { n: i + 1 })" @change="setAction(s, $event.target.value)">
                  <option v-for="a in ACTIONS" :key="a" :value="a">{{ t('routines.action.' + a) }}</option>
                </select>
                <span class="spacer"></span>
                <button type="button" class="icon-btn" :disabled="i === 0" :aria-label="t('routines.editor.up', { n: i + 1 })" @click="move(i, -1)">↑</button>
                <button type="button" class="icon-btn" :disabled="i === draft.steps.length - 1" :aria-label="t('routines.editor.down', { n: i + 1 })" @click="move(i, 1)">↓</button>
                <button type="button" class="icon-btn" :aria-label="t('routines.editor.remove', { n: i + 1 })" @click="removeStep(i)">×</button>
              </div>
              <div v-if="s.action === 'open'" class="row">
                <select v-model="s.stackId" :aria-label="sf(i, 'stack')">
                  <option :value="null">{{ t('routines.editor.chooseStack') }}</option>
                  <option v-for="st in stacks" :key="st.id" :value="st.id">{{ st.title }}</option>
                </select>
                <select v-if="s.stackId && (screensOf[s.stackId] || []).length > 1" v-model="s.screenId" :aria-label="sf(i, 'screen')">
                  <option :value="null">{{ t('routines.editor.firstScreen') }}</option>
                  <option v-for="sc in screensOf[s.stackId]" :key="sc.id" :value="sc.id">{{ sc.title }}</option>
                </select>
              </div>
              <div v-else-if="s.action === 'timer'" class="row">
                <label class="mini"><input v-model.number="s.minutes" type="number" min="0.25" max="240" step="0.25" :aria-label="sf(i, 'minutes')" />{{ t('routines.editor.min') }}</label>
                <input v-model="s.text" class="grow" maxlength="300" :placeholder="t('routines.editor.timerLabel')" :aria-label="sf(i, 'timerLabel')" />
                <select v-model="s.sound" :aria-label="sf(i, 'endSound')"><option v-for="[id, label] in SOUNDS" :key="id" :value="id">🔔 {{ tx(label) }}</option></select>
              </div>
              <div v-else-if="s.action === 'music'" class="row">
                <select :value="s.music" :aria-label="sf(i, 'music')" @change="chooseMusic(s, $event.target.value); $event.target.value = s.music">
                  <option v-for="b in BUILT_IN" :key="b" :value="'builtin:' + b">{{ t('music.builtin.' + b) }}</option>
                  <option v-if="s.music && !s.music.startsWith('builtin:')" :value="s.music">{{ fileNames[s.music] || t('routines.editor.yourMusic') }}</option>
                  <option value="choose">{{ t('routines.editor.chooseSongs') }}</option>
                </select>
                <label class="mini">{{ t('routines.editor.for') }}<input v-model.number="s.minutes" type="number" min="0.25" max="240" step="0.25" :aria-label="sf(i, 'minutes')" />{{ t('routines.editor.min') }}</label>
              </div>
              <div v-else-if="s.action === 'message'" class="row">
                <textarea v-model="s.text" class="grow" rows="2" maxlength="300" :placeholder="t('routines.editor.message')" :aria-label="sf(i, 'message')"></textarea>
                <label class="mini">{{ t('routines.editor.for') }}<input v-model.number="s.minutes" type="number" min="0.25" max="240" step="0.25" :aria-label="sf(i, 'minutes')" />{{ t('routines.editor.min') }}</label>
              </div>
              <div v-else-if="s.action === 'sound'" class="row">
                <select v-model="s.sound" :aria-label="sf(i, 'sound')"><option v-for="[id, label] in SOUNDS" :key="id" :value="id">{{ tx(label) }}</option></select>
                <button type="button" class="btn-ghost" @click="playSound(s.sound, { force: true })">▶ {{ t('routines.editor.listen') }}</button>
              </div>
            </li>
          </ol>
          <button type="button" class="btn-ghost add" @click="addStep">+ {{ t('routines.editor.addStep') }}</button>
        </fieldset>
      </div>
      <div class="tc-modal-actions">
        <span v-if="problem" class="problem" role="status">{{ problem }}</span>
        <button class="btn-ghost" @click="emit('cancel')">{{ t('widgets.common.cancel') }}</button>
        <button class="btn-primary" :disabled="!!problem" @click="save">{{ t('routines.editor.save') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.re { width: min(760px, calc(100vw - 32px)); max-width: min(760px, calc(100vw - 32px)); }
.re-body { display: flex; flex-direction: column; gap: 14px; max-height: min(70vh, 720px); max-height: min(70dvh, 720px); overflow: auto; }
.f { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 700; color: var(--muted); border: none; }
.f legend { margin-bottom: 6px; }
.f input, .f select, .f textarea { border: 1px solid var(--line-strong); border-radius: 10px; padding: 7px 9px; font: inherit; font-weight: 500; font-size: 14px; color: var(--ink); background: var(--surface); }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.grow { flex: 1; min-width: 180px; resize: vertical; }
.mini { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; color: var(--muted); }
.mini input { width: 4.6em; text-align: center; }
.hint { font-weight: 500; color: var(--orange-ink); }
.days { display: flex; flex-wrap: wrap; gap: 6px; }
.day { padding: 7px 12px; border-radius: 999px; border: 1px solid var(--line-strong); font-weight: 600; font-size: 13px; color: var(--ink); }
.day.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.steps { list-style: none; display: flex; flex-direction: column; gap: 8px; }
.step { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid var(--line); border-radius: 12px; background: var(--cloud); }
.spacer { flex: 1; }
.icon-btn { width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--line-strong); background: var(--surface); font-weight: 700; color: var(--ink); }
.icon-btn:disabled { opacity: .4; cursor: default; }
.add { align-self: flex-start; }
.problem { margin-right: auto; font-size: 13px; color: var(--orange-ink); font-weight: 600; }
.btn-primary:disabled { opacity: .5; cursor: default; }
</style>
