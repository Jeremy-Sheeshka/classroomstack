<script setup>
// My class: everything about one class beyond the screens. Students (profiles and points),
// attendance, behaviour and points, the prize store, a week planner and lessons, plus Progress
// (the "who has finished?" checklists). One class at a time; the choice is remembered.
import { computed, defineAsyncComponent } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import { repo } from '../data/repo.js';
import { useLive } from '../data/live.js';
import { act } from '../data/status.js';
import { chosenClass, chosenTab } from '../data/classroom.js';
import { openClassListEditor, listFor } from '../kit/classList.js';
import { t } from '../kit/i18n.js';
import { account } from '../data/account.js';

const emit = defineEmits(['open-stack']);
const TABS = {
  students: defineAsyncComponent(() => import('./classroom/StudentsTab.vue')),
  attendance: defineAsyncComponent(() => import('./classroom/AttendanceTab.vue')),
  behaviour: defineAsyncComponent(() => import('./classroom/BehaviourTab.vue')),
  rewards: defineAsyncComponent(() => import('./classroom/RewardsTab.vue')),
  planner: defineAsyncComponent(() => import('./classroom/PlannerTab.vue')),
  lessons: defineAsyncComponent(() => import('./classroom/LessonsTab.vue')),
  routines: defineAsyncComponent(() => import('./classroom/RoutinesTab.vue')),
  progress: defineAsyncComponent(() => import('./ProgressView.vue')),
};
const classesLive = useLive(() => repo.classes.list(), ['classes']);
const classes = computed(() => classesLive.value.value || []);
const classId = computed({
  get: () => (classes.value.some((c) => c.id === chosenClass.value) ? chosenClass.value : classes.value[0] ? classes.value[0].id : ''),
  set: (v) => { chosenClass.value = v; },
});
const cls = computed(() => classes.value.find((c) => c.id === classId.value) || null);
const listLive = useLive(() => (classId.value ? listFor(classId.value) : null), ['classLists'], () => classId.value);
const list = computed(() => listLive.value.value || null);
const students = computed(() => (list.value ? list.value.students.filter((s) => !s.hidden) : []));
function setSyncStudents(on) {
  if (on && !window.confirm(t('classroom.syncConfirm', { cls: cls.value.title }))) return;
  act(t('undo.syncStudents'), () => repo.classes.update(cls.value.id, { syncStudents: on }));
}
const tab = computed({ get: () => (TABS[chosenTab.value] ? chosenTab.value : 'students'), set: (v) => { chosenTab.value = v; } });
const needsStudents = computed(() => !['planner', 'lessons', 'routines', 'progress'].includes(tab.value));

async function makeClass() {
  const c = await act(null, () => repo.classes.create({ title: t('classroom.newClassName') }));
  if (c) chosenClass.value = c.id;
}
</script>

<template>
  <main class="board class-view">
    <div class="board-head">
      <div>
        <h2>{{ t('classroom.title') }}</h2>
        <p class="tc-sub">{{ t('classroom.subtitle') }}</p>
      </div>
      <div v-if="classes.length" class="board-head-actions">
        <label class="pick">{{ t('classroom.pickClass') }}
          <select v-model="classId" class="pick-select"><option v-for="c in classes" :key="c.id" :value="c.id">{{ c.title }}</option></select>
        </label>
        <button class="btn-ghost" @click="openClassListEditor(classId, cls && cls.title)"><WidgetIcon name="Group Maker" :size="14" />{{ list ? t('classroom.editList') : t('classroom.addList') }}</button>
      </div>
    </div>

    <div v-if="!classes.length && !classesLive.loading.value" class="empty">
      <p>{{ t('classroom.noClasses') }}</p>
      <button class="btn-primary" @click="makeClass">{{ t('classroom.makeClass') }}</button>
    </div>
    <template v-else-if="cls">
      <nav class="tabs" role="tablist" :aria-label="t('classroom.title')">
        <button v-for="(c, id) in TABS" :key="id" role="tab" class="tab" :class="{ on: tab === id }" :aria-selected="tab === id" @click="tab = id">{{ t('classroom.tabs.' + id) }}</button>
      </nav>
      <div v-if="needsStudents && !students.length && !listLive.loading.value" class="empty">
        <p>{{ t('classroom.noStudents') }}</p>
        <button class="btn-primary" @click="openClassListEditor(classId, cls.title)">{{ t('classroom.addList') }}</button>
      </div>
      <component :is="TABS[tab]" v-else :key="tab + classId" :cls="cls" :class-id="classId" :list="list" :students="students" role="tabpanel" @open-stack="emit('open-stack', $event)" />
      <p v-if="account.status !== 'signed-in'" class="privacy w-muted">🔒 {{ t('classroom.privacy') }}</p>
      <!-- With an account: student information stays on this computer unless the teacher chooses otherwise, class by class -->
      <label v-else class="privacy w-muted sync-students">
        <input type="checkbox" :checked="!cls.syncStudents" @change="setSyncStudents(!$event.target.checked)" />
        <span>🔒 {{ t('classroom.keepHere') }}<br /><small>{{ cls.syncStudents ? t('classroom.syncedHelp') : t('classroom.keepHereHelp') }}</small></span>
      </label>
    </template>
  </main>
</template>

<style scoped>
.class-view { display: flex; flex-direction: column; gap: 14px; }
.board-head-actions { flex-wrap: wrap; align-items: center; }
.pick { display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600; color: var(--muted); }
.pick-select { border: 1px solid var(--line-strong); border-radius: 10px; padding: 8px 10px; font: inherit; font-weight: 600; color: var(--ink); background: var(--surface); }
.tabs { display: flex; flex-wrap: wrap; gap: 6px; border-bottom: 1px solid var(--line); padding-bottom: 8px; }
.tab { padding: 8px 14px; border-radius: 999px; font-size: 14px; font-weight: 600; color: var(--muted); }
.tab:hover { background: var(--cloud); color: var(--ink); }
.tab.on { background: var(--ink); color: #fff; }
.empty { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 24px; border: 1px dashed var(--line-strong); border-radius: 14px; color: var(--muted); }
.privacy { font-size: 12.5px; margin-top: 4px; }
.sync-students { display: flex; align-items: flex-start; gap: 8px; cursor: pointer; }
.sync-students input { margin-top: 2px; }
</style>
