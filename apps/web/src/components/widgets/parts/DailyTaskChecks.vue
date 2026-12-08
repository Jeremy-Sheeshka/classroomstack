<script setup>
import { computed, ref, watch } from 'vue';
import { useWidgetState } from '../../../kit/widgetState.js';
import { t } from '../../../kit/i18n.js';
import { csv, download } from '../../../data/classroom.js';

const props = defineProps({ widget: Object, students: Array, today: String });
const state = useWidgetState(props, { taskChecks: [] });
const date = ref(props.today);
const title = ref('');
const selectedTitle = ref('');
const tasks = computed(() => state.taskChecks.filter(task =>
  task?.date === date.value && typeof task.title === 'string' && Array.isArray(task.done)));
const current = computed(() => tasks.value.find(task => task.title === selectedTitle.value) || tasks.value.at(-1));
const marked = computed(() => props.students.filter(student => current.value?.done.includes(student.id)).length);
watch(() => props.today, (next, previous) => { if (date.value === previous) date.value = next; });
watch(date, () => { title.value = ''; selectedTitle.value = ''; });

function addTask() {
  const name = title.value.trim();
  if (!name || !date.value || date.value > props.today) return;
  const existing = tasks.value.find(task => task.title.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (!existing) state.taskChecks = [...state.taskChecks, { date: date.value, title: name, done: [] }];
  selectedTitle.value = existing?.title || name;
  title.value = '';
}
function toggle(id) {
  const task = current.value;
  const done = task.done.includes(id) ? task.done.filter(person => person !== id) : [...task.done, id];
  state.taskChecks = state.taskChecks.map(item => item === task ? { ...task, done } : item);
}
function exportTask() {
  const { title: name, date: day, done } = current.value;
  const rows = [[t('widgets.participation.taskRoster'), day + ' · ' + name, t('widgets.participation.taskLegend')]];
  for (const student of props.students) rows.push([student.name, done.includes(student.id) ? '✓' : '', '']);
  download('task-' + day + '.csv', csv(rows));
}
</script>

<template>
  <div class="daily-tasks">
    <div class="task-fields">
      <label>{{ t('widgets.participation.taskDate') }} <input v-model="date" class="w-input" type="date" :max="today" required /></label>
      <label v-if="tasks.length">{{ t('widgets.participation.task') }}
        <select class="w-input" :value="current.title" @change="selectedTitle = $event.target.value">
          <option v-for="task in tasks" :key="task.title">{{ task.title }}</option>
        </select>
      </label>
    </div>
    <form class="task-fields" @submit.prevent="addTask">
      <input v-model="title" class="w-input" maxlength="80" :aria-label="t('widgets.participation.taskName')" :placeholder="t('widgets.participation.taskName')" />
      <button class="w-btn" :disabled="!title.trim() || !date || date > today">{{ t('widgets.participation.addTask') }}</button>
    </form>
    <template v-if="current">
      <strong role="status">{{ t('widgets.participation.taskSum', { n: marked, total: students.length }) }}</strong>
      <div class="task-people" role="group" :aria-label="current.title">
        <label v-for="student in students" :key="student.id">
          <input type="checkbox" :checked="current.done.includes(student.id)" @change="toggle(student.id)" /> {{ student.name }}
        </label>
      </div>
      <button class="w-btn" @click="exportTask">{{ t('widgets.participation.taskExport') }}</button>
      <p>{{ t('widgets.participation.taskLegend') }}</p>
    </template>
  </div>
</template>

<style scoped>
.daily-tasks { display: grid; gap: 10px; align-content: start; min-width: 0; }
.task-fields, .task-people { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.task-fields label { display: flex; align-items: center; gap: 6px; max-width: 100%; }
.task-fields input, .task-fields select { min-width: 0; max-width: 100%; }
.task-people label { display: flex; align-items: center; gap: 7px; padding: 7px 11px; border: 1px solid var(--line-strong); border-radius: 8px; cursor: pointer; }
.task-people label:has(:checked) { background: var(--green-soft); border-color: var(--green-ink); }
.daily-tasks > button { justify-self: start; }
.daily-tasks p { color: var(--muted); }
</style>
