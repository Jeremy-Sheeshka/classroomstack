<script setup>
// Lessons: the plan for one lesson. Learning goals, how it goes, notes, materials from the Library and
// the stacks it uses. Changes save as you type. Keep a lesson as a template, copy it for another day,
// or print it.
import { ref, computed, watch, onUnmounted } from 'vue';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { act } from '../../data/status.js';
import { saveSoon, saveNow, dropSave } from '../../data/widgetData.js';
import { pickFiles } from '../../data/ui.js';
import { openFile } from '../../data/library.js';
import { today } from '../../kit/day.js';
import { chosenLesson, niceDate } from '../../data/classroom.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ cls: Object, classId: String, list: Object, students: Array });
const emit = defineEmits(['open-stack']);
const live = useLive(async () => ({
  lessons: await repo.lessons.list({ classId: props.classId }),
  stacks: (await repo.stacks.list()).sort((a, b) => a.title.localeCompare(b.title)),
  files: await repo.files.list(),
}), ['lessons', 'stacks', 'files'], () => props.classId);
const data = computed(() => live.value.value || { lessons: [], stacks: [], files: [] });
const selected = computed(() => data.value.lessons.find((l) => l.id === chosenLesson.value) || null);
const draft = ref(null);
watch(selected, (l) => { if (l && (!draft.value || draft.value.id !== l.id)) draft.value = { ...l, materials: [...l.materials], stackIds: [...l.stackIds] }; else if (!l) draft.value = null; }, { immediate: true });

const keyOf = (d) => 'lesson:' + d.id;
function changed() { // saved shortly after typing stops
  const d = draft.value;
  const { title, subject, date, objectives, steps, notes, materials, stackIds, isTemplate } = d;
  saveSoon(keyOf(d), () => repo.lessons.update(d.id, { title: title.trim() || t('classroom.lessons.untitled'), subject, date: date || null, objectives, steps, notes, materials, stackIds, isTemplate }));
}
watch(() => draft.value && draft.value.id, (id, old) => { if (old && old !== id) saveNow('lesson:' + old); });
onUnmounted(() => { if (draft.value) saveNow(keyOf(draft.value)); });
async function create() {
  const l = await act(null, () => repo.lessons.create({ title: t('classroom.lessons.untitled'), classId: props.classId, date: today() }));
  if (l) chosenLesson.value = l.id;
}
async function addMaterials() {
  const docs = await pickFiles({ title: t('classroom.lessons.pickMaterials'), max: 20 });
  if (!docs || !draft.value) return;
  draft.value.materials = [...new Set([...draft.value.materials, ...docs.map((d) => d.id)])];
  changed();
}
const fileOf = (id) => data.value.files.find((f) => f.id === id);
const removeMaterial = (id) => { draft.value.materials = draft.value.materials.filter((x) => x !== id); changed(); };
const stackOf = (id) => data.value.stacks.find((s) => s.id === id);
function addStack(e) { const id = e.target.value; e.target.value = ''; if (id && !draft.value.stackIds.includes(id)) { draft.value.stackIds = [...draft.value.stackIds, id]; changed(); } }
const removeStack = (id) => { draft.value.stackIds = draft.value.stackIds.filter((x) => x !== id); changed(); };
async function copy() {
  const date = window.prompt(t('classroom.lessons.copyDate'), today());
  if (date === null) return;
  const l = await act(null, () => repo.lessons.duplicate(draft.value.id, { date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null, isTemplate: false }));
  if (l) chosenLesson.value = l.id;
}
async function remove() {
  if (!window.confirm(t('classroom.lessons.removeConfirm', { title: draft.value.title }))) return;
  const id = draft.value.id;
  dropSave(keyOf(draft.value));
  await act(null, () => repo.lessons.remove(id));
  chosenLesson.value = '';
}
function printLesson() {
  const d = draft.value;
  const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const block = (label, text) => (text && text.trim() ? `<h2>${esc(label)}</h2><p>${esc(text).replace(/\n/g, '<br>')}</p>` : '');
  const mats = d.materials.map(fileOf).filter(Boolean).map((f) => `<li>${esc(f.name)}</li>`).join('');
  const stacks = d.stackIds.map(stackOf).filter(Boolean).map((s) => `<li>${esc(s.title)}</li>`).join('');
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(d.title)}</title><style>body{font-family:sans-serif;margin:18mm;font-size:13px;line-height:1.45}h1{font-size:20px;margin-bottom:2px}h2{font-size:14px;margin:14px 0 4px}.meta{color:#555}</style>
    <h1>${esc(d.title)}</h1><div class="meta">${esc([props.cls.title, d.subject, d.date ? niceDate(d.date) : ''].filter(Boolean).join(' · '))}</div>
    ${block(t('classroom.lessons.objectives'), d.objectives)}${block(t('classroom.lessons.steps'), d.steps)}
    ${mats ? `<h2>${esc(t('classroom.lessons.materials'))}</h2><ul>${mats}</ul>` : ''}${stacks ? `<h2>${esc(t('classroom.lessons.stacks'))}</h2><ul>${stacks}</ul>` : ''}${block(t('classroom.lessons.notes'), d.notes)}`);
  win.document.close();
  win.print();
}
const lessons = computed(() => data.value.lessons.filter((l) => !l.isTemplate));
const templates = computed(() => data.value.lessons.filter((l) => l.isTemplate));
</script>

<template>
  <section class="ls">
    <aside class="list">
      <button class="btn-primary" @click="create">+ {{ t('classroom.lessons.new') }}</button>
      <h3>{{ t('classroom.lessons.list') }}</h3>
      <button v-for="l in lessons" :key="l.id" class="item" :class="{ on: chosenLesson === l.id }" :aria-current="chosenLesson === l.id ? 'true' : undefined" @click="chosenLesson = l.id">
        <span class="it">{{ l.title }}</span><small>{{ l.date ? niceDate(l.date, { month: 'short', day: 'numeric' }) : t('classroom.lessons.noDate') }}{{ l.subject ? ' · ' + l.subject : '' }}</small>
      </button>
      <p v-if="!data.lessons.length" class="w-muted">{{ t('classroom.lessons.empty') }}</p>
      <template v-if="templates.length">
        <h3>{{ t('classroom.lessons.templates') }}</h3>
        <button v-for="l in templates" :key="l.id" class="item" :class="{ on: chosenLesson === l.id }" :aria-current="chosenLesson === l.id ? 'true' : undefined" @click="chosenLesson = l.id"><span class="it">{{ l.title }}</span><small>{{ l.subject }}</small></button>
      </template>
    </aside>
    <div v-if="draft" class="editor">
      <input v-model="draft.title" class="title" :aria-label="t('classroom.lessons.titleLabel')" @input="changed" />
      <div class="row">
        <label class="f">{{ t('classroom.lessons.subject') }}<input v-model="draft.subject" @input="changed" /></label>
        <label class="f">{{ t('classroom.lessons.date') }}<input v-model="draft.date" type="date" @change="changed" /></label>
        <label class="check"><input v-model="draft.isTemplate" type="checkbox" @change="changed" /> {{ t('classroom.lessons.template') }}</label>
      </div>
      <label class="f">{{ t('classroom.lessons.objectives') }}<textarea v-model="draft.objectives" rows="3" @input="changed"></textarea></label>
      <label class="f">{{ t('classroom.lessons.steps') }}<textarea v-model="draft.steps" rows="7" @input="changed"></textarea></label>
      <div class="f">
        <span>{{ t('classroom.lessons.materials') }}</span>
        <div class="chips">
          <span v-for="id in draft.materials" :key="id" class="chip">
            <button class="open" :disabled="!fileOf(id)" :aria-label="t('classroom.lessons.openFile', { name: fileOf(id) ? fileOf(id).name : '?' })" @click="openFile(fileOf(id))">{{ fileOf(id) ? fileOf(id).name : '?' }}</button>
            <button class="x" :aria-label="t('classroom.lessons.removeFile', { name: fileOf(id) ? fileOf(id).name : '?' })" @click="removeMaterial(id)">×</button>
          </span>
          <button class="btn-ghost sm" @click="addMaterials">{{ t('classroom.lessons.addMaterials') }}</button>
        </div>
      </div>
      <div class="f">
        <span>{{ t('classroom.lessons.stacks') }}</span>
        <div class="chips">
          <span v-for="id in draft.stackIds" :key="id" class="chip">
            <button class="open" :disabled="!stackOf(id)" :aria-label="t('classroom.lessons.openStack', { name: stackOf(id) ? stackOf(id).title : '?' })" @click="emit('open-stack', id)">📚 {{ stackOf(id) ? stackOf(id).title : '?' }}</button>
            <button class="x" :aria-label="t('classroom.lessons.removeStack', { name: stackOf(id) ? stackOf(id).title : '?' })" @click="removeStack(id)">×</button>
          </span>
          <select class="sel" :aria-label="t('classroom.lessons.addStack')" @change="addStack"><option value="">{{ t('classroom.lessons.addStack') }}…</option><option v-for="s in data.stacks.filter((x) => !draft.stackIds.includes(x.id))" :key="s.id" :value="s.id">{{ s.title }}</option></select>
        </div>
      </div>
      <label class="f">{{ t('classroom.lessons.notes') }}<textarea v-model="draft.notes" rows="3" @input="changed"></textarea></label>
      <div class="actions">
        <button class="btn-ghost" @click="copy">{{ t('classroom.lessons.copy') }}</button>
        <button class="btn-ghost" @click="printLesson">{{ t('classroom.lessons.print') }}</button>
        <button class="btn-ghost danger" @click="remove">{{ t('classroom.lessons.remove') }}</button>
      </div>
    </div>
    <p v-else class="w-muted pick">{{ t('classroom.lessons.choose') }}</p>
  </section>
</template>

<style scoped>
.ls { display: grid; grid-template-columns: 260px 1fr; gap: 18px; align-items: start; }
.list { display: flex; flex-direction: column; gap: 6px; }
.list h3 { font: 700 13px var(--font); color: var(--muted); margin-top: 8px; }
.item { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); text-align: left; }
.item.on { border-color: var(--signal); box-shadow: 0 0 0 2px var(--signal); }
.it { font-weight: 700; color: var(--ink); }
.item small { color: var(--muted); font-size: 12px; }
.editor { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); }
.title { border: none; border-bottom: 2px solid var(--line); padding: 4px 0; font: 800 22px var(--font-head); color: var(--ink); background: none; }
.row { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
.f { display: flex; flex-direction: column; gap: 5px; font-size: 13px; font-weight: 700; color: var(--muted); }
.f input, .f textarea, .sel { border: 1px solid var(--line-strong); border-radius: 10px; padding: 7px 10px; font: inherit; font-size: 14px; font-weight: 400; color: var(--ink); }
.check { display: flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 600; padding-bottom: 8px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.chip { display: inline-flex; align-items: center; border: 1px solid var(--line-strong); border-radius: 999px; background: var(--surface); }
.chip .open { padding: 5px 4px 5px 11px; font-size: 13px; font-weight: 600; color: var(--ink); }
.chip .x { width: 26px; color: var(--muted); }
.sm { font-size: 13px; padding: 6px 11px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.danger { color: #B42318; }
.pick { padding: 20px; }
@media (max-width: 860px) { .ls { grid-template-columns: 1fr; } }
</style>
