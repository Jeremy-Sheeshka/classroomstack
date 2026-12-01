<script setup>
// Learning goals: "We are learning to…" for the lesson, and the "I can…" success criteria to tick off
// with the class as the lesson goes. Edit: the goal on the first line, a criterion on each line after.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { goal: t('widgets.learningGoals.sampleGoal'), criteria: tl('widgets.learningGoals.sampleCriteria'), done: [] });
const isDone = (i) => s.done.includes(i);
function toggle(i) { s.done = isDone(i) ? s.done.filter((x) => x !== i) : [...s.done, i]; }
const progress = computed(() => (s.criteria.length ? s.done.filter((i) => i < s.criteria.length).length : 0));

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = [s.goal, ...s.criteria].join('\n'); editing.value = true; }
function save() {
  const lines = draft.value.split('\n').map((x) => x.trim()).filter(Boolean);
  Object.assign(s, { goal: (lines[0] || '').slice(0, 200), criteria: lines.slice(1, 9).map((x) => x.slice(0, 160)), done: [] });
  editing.value = false;
}
</script>

<template>
  <div class="lg">
    <template v-if="editing">
      <p class="w-muted">{{ t('widgets.learningGoals.help') }}</p>
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.learningGoals.editLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="goal">
        <span class="lead">{{ t('widgets.learningGoals.weAre') }}</span>
        <span class="text">{{ s.goal }}</span>
      </div>
      <div v-if="s.criteria.length" class="crit">
        <span class="lead small">{{ t('widgets.learningGoals.iCan') }}</span>
        <ul class="list">
          <li v-for="(c, i) in s.criteria" :key="i">
            <button class="tick" role="checkbox" :aria-checked="isDone(i)" :aria-label="c" @click="toggle(i)">{{ isDone(i) ? '✓' : '' }}</button>
            <span :class="{ got: isDone(i) }">{{ c }}</span>
          </li>
        </ul>
      </div>
      <div class="w-row foot">
        <span v-if="s.criteria.length" class="w-muted">{{ t('widgets.learningGoals.progress', { n: progress, total: s.criteria.length }) }}</span>
        <button class="w-btn" :disabled="!s.done.length" @click="s.done = []">{{ t('widgets.learningGoals.untick') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.learningGoals.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.lg { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; }
.goal { flex: none; padding: 2cqmin 3cqmin; border-radius: 2cqmin; background: var(--signal-soft); display: flex; flex-direction: column; gap: .5cqmin; }
.lead { font: 800 clamp(10px, 3.8cqmin, 22px)/1.2 var(--font); color: var(--signal-ink); text-transform: uppercase; letter-spacing: .04em; }
.lead.small { font-size: clamp(10px, 3.4cqmin, 20px); }
.text { font: 800 clamp(14px, 6.6cqmin, 48px)/1.15 var(--font-head); color: var(--ink); }
.crit { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 1cqmin; }
.list { list-style: none; display: flex; flex-direction: column; gap: 1.2cqmin; }
.list li { display: flex; align-items: center; gap: 2cqmin; font: 600 clamp(12px, 5cqmin, 34px)/1.2 var(--font); }
.tick { flex: none; width: 1.3em; height: 1.3em; border-radius: .25em; border: 2px solid var(--line-strong); background: var(--surface); color: #fff; font: 800 1em/1 var(--font); display: grid; place-items: center; }
.tick[aria-checked='true'] { background: var(--green, #12A05A); border-color: var(--green, #12A05A); }
.got { color: var(--muted); }
.foot { flex: none; justify-content: flex-start; }
.foot .w-btn, .foot .w-muted { font-size: clamp(10px, 3.4cqmin, 18px); }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
