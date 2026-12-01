<script setup>
// "Who has finished?" checklist for the class. Students tap their own name when they're done.
// Progress (in the Progress view) adds these up across stacks.
import { ref, computed } from 'vue';
import { parseNames } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { title: t('widgets.roster.title'), names: [], completed: {} });
const roster = useClassList(props);

const people = computed(() => (roster.present.value.length
  ? roster.present.value.map((p) => ({ id: p.id, name: p.name }))
  : s.names.map((n) => ({ id: 'n:' + n.toLowerCase(), name: n }))).sort((a, b) => a.name.localeCompare(b.name)));
const done = computed(() => people.value.filter((p) => s.completed[p.id]).length);
const pct = computed(() => (people.value.length ? Math.round((done.value / people.value.length) * 100) : 0));

function toggle(p) {
  s.completed = { ...s.completed, [p.id]: !s.completed[p.id] };
  if (s.completed[p.id]) playSound('pop', { volume: 0.6 });
}
function resetAll() { s.completed = {}; }

const editingNames = ref(false);
const draft = ref('');
function editNames() { openClassListEditor(roster.info.value.classId, roster.info.value.className); }
function saveNames() { s.names = parseNames(draft.value); editingNames.value = false; }
</script>

<template>
  <div class="roster w-fill">
    <template v-if="editingNames">
      <textarea v-model="draft" class="w-input names-edit" :placeholder="t('widgets.common.onePerLine')" :aria-label="t('widgets.common.namesLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editingNames = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="saveNames">{{ t('widgets.common.saveNames') }}</button></div>
    </template>
    <template v-else-if="!people.length">
      <div class="w-label">{{ s.title }}</div>
      <div class="w-muted">{{ t('widgets.roster.empty') }}</div>
      <button class="w-btn primary" @click="editNames">{{ t('widgets.common.addStudents') }}</button>
    </template>
    <template v-else>
      <div class="head">
        <input v-model="s.title" class="title-input" :aria-label="t('widgets.roster.titleLabel')" />
        <span class="count">{{ done }}/{{ people.length }}</span>
      </div>
      <div class="bar" role="progressbar" :aria-valuenow="pct" aria-valuemin="0" aria-valuemax="100"><span :style="{ width: pct + '%' }"></span></div>
      <div class="names">
        <button v-for="p in people" :key="p.id" class="name" :class="{ done: s.completed[p.id] }" :aria-pressed="!!s.completed[p.id]" @click="toggle(p)">
          <span class="tick" aria-hidden="true">{{ s.completed[p.id] ? '✓' : '' }}</span>{{ p.name }}
        </button>
      </div>
      <div class="w-row">
        <button class="w-btn" :disabled="!done" @click="resetAll">{{ t('widgets.roster.clear') }}</button>
        <button class="w-btn" @click="editNames">{{ t('widgets.common.names') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.roster { justify-content: flex-start; align-items: stretch; }
.head { display: flex; align-items: center; gap: 2cqmin; }
.title-input { flex: 1; min-width: 0; border: none; background: none; font: 800 clamp(12px, 5.5cqmin, 32px)/1.2 var(--font-head); color: var(--ink); outline: none; }
.title-input:focus { box-shadow: 0 2px 0 var(--signal); }
.count { font: 800 clamp(12px, 5cqmin, 30px)/1 var(--font-head); color: var(--signal-ink); font-variant-numeric: tabular-nums; }
.bar { height: 2.2cqmin; min-height: 6px; border-radius: 99px; background: var(--cloud); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--green); transition: width .3s; }
.names { flex: 1; min-height: 0; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(max(90px, 26cqmin), 1fr)); gap: 1.5cqmin; align-content: start; }
.name { display: flex; align-items: center; gap: .4em; text-align: left; padding: .45em .6em; border-radius: .6em; border: 1px solid var(--line); background: var(--surface); font: 600 clamp(11px, 4.2cqmin, 24px)/1.2 var(--font); color: var(--ink); }
.name.done { background: var(--green-soft); border-color: var(--green); color: var(--green-ink); }
.tick { width: 1.1em; height: 1.1em; border-radius: .3em; border: 2px solid currentColor; display: grid; place-items: center; font-size: .8em; flex: none; }
.names-edit { width: 100%; flex: 1; resize: none; }
@media (prefers-reduced-motion: reduce) { .bar span { transition: none; } }
</style>
