<script setup>
// Classroom jobs: jobs go round the class fairly. "Next week" moves everyone along one job.
import { ref, computed } from 'vue';
import { lines } from '../../kit/lines.js';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { jobs: tl('widgets.jobs.defaults'), rotation: 0, names: [] });
const roster = useClassList(props);
const people = computed(() => (roster.present.value.length ? roster.present.value.map((p) => p.name) : s.names));
const assignments = computed(() => {
  const n = people.value.length;
  return s.jobs.map((job, i) => ({ job, who: n ? people.value[(i + s.rotation) % n] : '—' }));
});
const COLOURS = ['var(--blue-soft)', 'var(--green-soft)', 'var(--orange-soft)', 'var(--purple-soft)', 'var(--yellow-soft)', 'var(--pink-soft)', 'var(--cyan-soft)', 'var(--red-soft)'];
function rotate(d) { const n = Math.max(1, people.value.length); s.rotation = (s.rotation + d + n) % n; }

const editing = ref(false);
const draft = ref('');
function editJobs() { draft.value = s.jobs.join('\n'); editing.value = true; }
function saveJobs() { s.jobs = lines(draft.value); editing.value = false; }
</script>

<template>
  <div class="cj">
    <template v-if="editing">
      <div class="w-label">{{ t('widgets.jobs.label') }}</div>
      <textarea v-model="draft" class="w-input jobs-edit" :aria-label="t('widgets.jobs.label')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="saveJobs">{{ t('widgets.jobs.save') }}</button></div>
    </template>
    <template v-else-if="!people.length">
      <div class="w-label">{{ t('widgets.jobs.title') }}</div>
      <div class="w-muted">{{ t('widgets.jobs.empty') }}</div>
      <button class="w-btn primary" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.common.addStudents') }}</button>
    </template>
    <template v-else>
      <div class="list">
        <div v-for="(a, i) in assignments" :key="a.job" class="row" :style="{ background: COLOURS[i % COLOURS.length] }">
          <span class="job">{{ a.job }}</span><span class="who">{{ a.who }}</span>
        </div>
      </div>
      <div class="w-row">
        <button class="w-btn" :aria-label="t('widgets.jobs.back')" @click="rotate(-1)">‹</button>
        <button class="w-btn primary" @click="rotate(1)">{{ t('widgets.jobs.next') }}</button>
        <button class="w-btn" @click="editJobs">{{ t('widgets.jobs.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cj { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; justify-content: center; text-align: center; }
.list { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 1.2cqmin; }
.row { display: flex; align-items: center; gap: 2cqmin; padding: 1.2cqmin 2.5cqmin; border-radius: 2cqmin; font-size: clamp(11px, 4.4cqmin, 28px); text-align: left; }
.job { flex: 1; color: var(--muted); font-weight: 600; }
.who { font-weight: 800; }
.jobs-edit { flex: 1; resize: none; }
</style>
