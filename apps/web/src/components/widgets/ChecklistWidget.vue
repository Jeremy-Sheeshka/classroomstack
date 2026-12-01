<script setup>
// Checklist / routines: the steps the class works through (arrival, clean-up, dismissal). Tap a step
// to tick it. Ticks clear by themselves on a new day, so the morning routine is ready each morning.
import { ref, computed, onMounted } from 'vue';
import { lines } from '../../kit/lines.js';
import { useWidgetState } from '../../kit/widgetState.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const PRESETS = ['arrival', 'cleanup', 'dismissal', 'independent'];
const s = useWidgetState(props, {
  title: t('widgets.checklist.title'),
  items: tl('widgets.checklist.steps.arrival'),
  done: [], // indexes of ticked steps
  day: '',
  dailyReset: true,
});
const root = ref(null);

// A new day starts with nothing ticked.
onMounted(() => {
  if (s.dailyReset && s.day !== today() && s.done.length) s.done = [];
  s.day = today();
});

const doneCount = computed(() => s.done.filter((i) => i < s.items.length).length);
const pct = computed(() => (s.items.length ? Math.round((doneCount.value / s.items.length) * 100) : 0));
const isDone = (i) => s.done.includes(i);
function toggle(i) {
  s.day = today();
  if (isDone(i)) { s.done = s.done.filter((x) => x !== i); return; }
  s.done = [...s.done, i];
  playSound('pop', { volume: 0.6 });
  if (doneCount.value === s.items.length) { celebrate(root.value); playSound('chime', { volume: 0.5 }); }
}

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.items.join('\n'); editing.value = true; }
function usePreset(id) { draft.value = tl('widgets.checklist.steps.' + id).join('\n'); }
function save() {
  const items = lines(draft.value);
  if (items.length) { s.items = items; s.done = []; }
  editing.value = false;
}
</script>

<template>
  <div ref="root" class="cl w-fill">
    <template v-if="editing">
      <div class="w-row presets">
        <span class="w-muted">{{ t('widgets.checklist.startFrom') }}</span>
        <button v-for="p in PRESETS" :key="p" class="w-btn" @click="usePreset(p)">{{ t('widgets.checklist.presets.' + p) }}</button>
      </div>
      <textarea v-model="draft" class="w-input steps-edit" :aria-label="t('widgets.checklist.stepsLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.checklist.saveSteps') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="head">
        <input v-model="s.title" class="title" :aria-label="t('widgets.checklist.titleLabel')" />
        <span class="count">{{ doneCount }}/{{ s.items.length }}</span>
      </div>
      <div class="bar" role="progressbar" :aria-valuenow="pct" aria-valuemin="0" aria-valuemax="100" :aria-label="t('widgets.checklist.progress', { done: doneCount, total: s.items.length })"><span :style="{ width: pct + '%' }"></span></div>
      <ol class="steps">
        <li v-for="(item, i) in s.items" :key="i">
          <button class="step" :class="{ on: isDone(i) }" :aria-pressed="isDone(i)" @click="toggle(i)">
            <span class="box" aria-hidden="true">{{ isDone(i) ? '✓' : '' }}</span>
            <span class="txt">{{ item }}</span>
          </button>
        </li>
      </ol>
      <div class="w-row">
        <button class="w-btn" :disabled="!doneCount" @click="s.done = []">{{ t('widgets.checklist.clearTicks') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.checklist.editSteps') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cl { justify-content: flex-start; align-items: stretch; text-align: left; }
.head { display: flex; align-items: center; gap: 2cqmin; }
.title { flex: 1; min-width: 0; border: none; background: none; font: 800 clamp(12px, 6cqmin, 36px)/1.2 var(--font-head); color: var(--ink); outline: none; }
.title:focus { box-shadow: 0 2px 0 var(--signal); }
.count { font: 800 clamp(12px, 5.5cqmin, 32px)/1 var(--font-head); color: var(--signal-ink); font-variant-numeric: tabular-nums; }
.bar { height: 2.2cqmin; min-height: 6px; border-radius: 99px; background: var(--cloud); overflow: hidden; flex: none; }
.bar span { display: block; height: 100%; background: var(--green); transition: width .3s; }
.steps { list-style: none; flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 1.6cqmin; }
.step { width: 100%; display: flex; align-items: center; gap: .6em; text-align: left; padding: .5em .7em; border-radius: .6em; border: 1px solid var(--line); background: var(--surface); font: 600 clamp(12px, 5cqmin, 30px)/1.25 var(--font); color: var(--ink); }
.step.on { background: var(--green-soft); border-color: var(--green); color: var(--green-ink); }
.step.on .txt { text-decoration: line-through; text-decoration-thickness: 2px; }
.box { width: 1.2em; height: 1.2em; border-radius: .3em; border: 2px solid currentColor; display: grid; place-items: center; font-size: .85em; flex: none; }
.presets { justify-content: flex-start; }
.steps-edit { width: 100%; flex: 1; min-height: 0; resize: none; }
@media (prefers-reduced-motion: reduce) { .bar span { transition: none; } }
</style>
