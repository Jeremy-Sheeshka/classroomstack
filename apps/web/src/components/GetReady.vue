<script setup>
// Get your room ready: a short list for a teacher who's new here, ticked off by what they've done
// (students, the day's times, today's stacks in the planner, a routine, a backup). It goes away once
// everything is done, or when the teacher puts it away.
import { computed } from 'vue';
import { repo } from '../data/repo.js';
import { useLive } from '../data/live.js';
import { act } from '../data/status.js';
import { downloadBackup } from '../data/backups.js';
import { t } from '../kit/i18n.js';

const emit = defineEmits(['nav']);
const live = useLive(async () => {
  const [lists, classes, plans, routines, settings] = await Promise.all([repo.classLists.list(), repo.classes.list(), repo.store.list('plans'), repo.routines.list(), repo.settings.get()]);
  return {
    hidden: settings.getReadyHidden,
    steps: [
      { id: 'students', done: lists.some((l) => l.students.length > 0), go: 'class:students' },
      { id: 'times', done: classes.some((c) => c.periods && c.periods.length > 0), go: 'class:planner' },
      { id: 'planner', done: plans.some((p) => Object.values(p.cells || {}).some((c) => c && c.stackId)), go: 'class:planner' },
      { id: 'routine', done: routines.length > 0, go: 'class:routines' },
      { id: 'backup', done: !!settings.lastBackupAt, go: 'backup' },
    ],
  };
}, ['classLists', 'classes', 'plans', 'routines', 'settings']);
const data = computed(() => live.value.value);
const doneCount = computed(() => (data.value ? data.value.steps.filter((s) => s.done).length : 0));
const shown = computed(() => data.value && !data.value.hidden && doneCount.value < data.value.steps.length);
function go(step) { if (step.go === 'backup') downloadBackup(); else emit('nav', step.go); }
const hide = () => act(null, () => repo.settings.update({ getReadyHidden: true }));
</script>

<template>
  <section v-if="shown" class="ready" :aria-label="t('getReady.title')">
    <div class="ready-head">
      <strong>{{ t('getReady.title') }}</strong>
      <span class="w-muted">{{ t('getReady.count', { n: doneCount, total: data.steps.length }) }}</span>
      <span class="ready-bar" aria-hidden="true"><span :style="{ width: (doneCount / data.steps.length) * 100 + '%' }"></span></span>
      <button class="link-btn" @click="hide">{{ t('getReady.hide') }}</button>
    </div>
    <ol class="ready-steps">
      <li v-for="s in data.steps" :key="s.id" :class="{ done: s.done }">
        <span class="tick" aria-hidden="true">{{ s.done ? '✓' : '' }}</span>
        <span class="what">{{ t('getReady.steps.' + s.id) }}</span>
        <span v-if="s.done" class="visually-hidden">{{ t('getReady.done') }}</span>
        <button v-else class="btn-ghost" @click="go(s)">{{ t('getReady.go.' + s.id) }}</button>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.ready { padding: 14px 18px; margin-bottom: 22px; border-radius: 16px; border: 1px solid var(--line); background: var(--surface); }
.ready-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 8px; }
.ready-head strong { font: 700 15px var(--font-head); }
.ready-head .w-muted { font-size: 13px; }
.ready-bar { flex: 1; min-width: 80px; height: 8px; border-radius: 99px; background: var(--cloud); overflow: hidden; }
.ready-bar span { display: block; height: 100%; background: var(--green-ink); border-radius: inherit; }
.ready-steps { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 6px 16px; }
.ready-steps li { display: flex; align-items: center; gap: 10px; padding: 6px 0; font-size: 14px; }
.ready-steps li.done .what { color: var(--muted); text-decoration: line-through; }
.tick { flex: none; width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--line-strong); display: grid; place-items: center; font-size: 13px; font-weight: 800; color: #fff; }
li.done .tick { background: var(--green-ink); border-color: var(--green-ink); }
.what { flex: 1; min-width: 0; }
.ready-steps .btn-ghost { padding: 5px 10px; font-size: 12.5px; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
