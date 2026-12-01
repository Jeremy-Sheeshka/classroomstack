<script setup>
// Progress: every "who has finished?" Class list widget on this class's screens is a task; this adds
// up, per student, how many they've finished.
import { ref, computed } from 'vue';
import { repo } from '../data/repo.js';
import { useLive } from '../data/live.js';
import { t } from '../kit/i18n.js';

const props = defineProps({ classId: { type: String, default: '' }, students: { type: Array, default: () => [] } });
const sortBy = ref('pct');
const live = useLive(async () => {
  const stacks = (await repo.stacks.list()).filter((s) => !props.classId || s.classId === props.classId);
  const ids = new Set(stacks.map((s) => s.id));
  return (await repo.store.list('widgets', { where: { type: 'class-list' } })).filter((w) => ids.has(w.stackId)).map((w) => (w.data && w.data.completed) || {});
}, ['widgets', 'stacks'], () => props.classId);
const tasks = computed(() => live.value.value || []);
const rows = computed(() => {
  const out = props.students.map((s) => {
    const done = tasks.value.filter((c) => c[s.id]).length;
    return { id: s.id, name: s.name, done, total: tasks.value.length, pct: tasks.value.length ? Math.round((done / tasks.value.length) * 100) : 0 };
  });
  return out.sort(sortBy.value === 'pct' ? (a, b) => a.pct - b.pct || a.name.localeCompare(b.name) : (a, b) => a.name.localeCompare(b.name));
});
</script>

<template>
  <section class="progress">
    <div class="bar">
      <p class="w-muted">{{ t('classroom.progress.sub', { n: tasks.length }) }}</p>
      <label class="sort">{{ t('classroom.progress.sort') }}
        <select v-model="sortBy"><option value="pct">{{ t('classroom.progress.least') }}</option><option value="name">{{ t('classroom.progress.byName') }}</option></select>
      </label>
    </div>
    <div v-if="!tasks.length && !live.loading.value" class="empty">
      <strong>{{ t('classroom.progress.empty') }}</strong>
      <span>{{ t('classroom.progress.emptyText') }}</span>
    </div>
    <div v-else class="grid">
      <div v-for="s in rows" :key="s.id" class="card">
        <div class="top"><span class="name">{{ s.name }}</span><span class="count">{{ s.done }}/{{ s.total }}</span></div>
        <div class="track" role="progressbar" :aria-label="s.name" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="s.pct"><div class="fill" :class="{ full: s.pct === 100, half: s.pct >= 50 && s.pct < 100 }" :style="{ width: s.pct + '%' }"></div></div>
        <div class="pct">{{ t('classroom.progress.complete', { n: s.pct }) }}</div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.progress { display: flex; flex-direction: column; gap: 12px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.sort { display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600; color: var(--muted); }
.sort select { border: 1px solid var(--line-strong); border-radius: 10px; padding: 7px 10px; font: inherit; color: var(--ink); }
.empty { display: flex; flex-direction: column; gap: 6px; padding: 24px; border: 1px dashed var(--line-strong); border-radius: 14px; color: var(--muted); }
.empty strong { color: var(--ink); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; }
.card { padding: 12px 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.top { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.name { flex: 1; font-weight: 700; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.count { font-size: 12px; color: var(--muted); font-weight: 700; }
.track { height: 6px; background: var(--cloud); border-radius: 3px; overflow: hidden; }
.fill { height: 100%; border-radius: 3px; background: var(--orange); }
.fill.half { background: var(--signal); }
.fill.full { background: var(--green); }
.pct { font-size: 12px; color: var(--muted); margin-top: 4px; }
</style>
