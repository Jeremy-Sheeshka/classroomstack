<script setup>
// Problem generator: a fresh question for the class, answer hidden until you reveal it. The current
// question is saved, so it's still there after switching screens or reloading. A one-minute sprint
// shows fact after fact (the class answers aloud), each answer for a moment, and counts them.
import { ref, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });

const OPS = [
  { id: 'add', sym: '+', label: 'widgets.problem.ops.add' },
  { id: 'sub', sym: '−', label: 'widgets.problem.ops.sub' },
  { id: 'mul', sym: '×', label: 'widgets.problem.ops.mul' },
  { id: 'div', sym: '÷', label: 'widgets.problem.ops.div' },
  { id: 'mixed', sym: t('widgets.problem.mix'), label: 'widgets.problem.ops.mixed' },
];
const DIFFS = [
  { id: 'easy', label: 'widgets.problem.levels.easy', addMin: 1, addMax: 10, fMin: 2, fMax: 10 },
  { id: 'medium', label: 'widgets.problem.levels.medium', addMin: 5, addMax: 20, fMin: 3, fMax: 12 },
  { id: 'hard', label: 'widgets.problem.levels.hard', addMin: 10, addMax: 100, fMin: 6, fMax: 20 },
];
const SYM = { add: '+', sub: '−', mul: '×', div: '÷' };

const s = useWidgetState(props, { op: 'add', diff: 'easy', a: null, b: null, kind: 'add', answer: null, revealed: false, pace: 5 });

const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
function generate() {
  const d = DIFFS.find((x) => x.id === s.diff) || DIFFS[0];
  const kind = s.op === 'mixed' ? ['add', 'sub', 'mul', 'div'][rnd(0, 3)] : s.op;
  let a, b, answer;
  if (kind === 'add') { a = rnd(d.addMin, d.addMax); b = rnd(d.addMin, d.addMax); answer = a + b; }
  else if (kind === 'sub') { a = rnd(d.addMin, d.addMax); b = rnd(d.addMin, a); answer = a - b; }
  else if (kind === 'mul') { a = rnd(d.fMin, d.fMax); b = rnd(d.fMin, d.fMax); answer = a * b; }
  else { answer = rnd(d.fMin, d.fMax); b = rnd(d.fMin, d.fMax); a = answer * b; } // whole-number division
  Object.assign(s, { a, b, kind, answer, revealed: false });
}
function setOp(id) { s.op = id; generate(); }
function setDiff(id) { s.diff = id; generate(); }
if (s.a === null) generate();

// the sprint (not saved: a reload ends it)
const sprint = ref(null); // { endsAt, count, left, done }
let factTimer = null, clockTimer = null;
function stopSprint(done = false) {
  clearTimeout(factTimer); clearInterval(clockTimer);
  if (sprint.value) sprint.value = done ? { ...sprint.value, left: 0, done: true } : null;
}
function nextFact() {
  if (!sprint.value || sprint.value.done) return;
  generate();
  factTimer = setTimeout(() => {
    s.revealed = true;
    sprint.value = { ...sprint.value, count: sprint.value.count + 1 };
    factTimer = setTimeout(nextFact, 1200);
  }, Math.max(1, s.pace) * 1000);
}
function startSprint() {
  stopSprint();
  sprint.value = { endsAt: Date.now() + 60000, count: 0, left: 60, done: false };
  clockTimer = setInterval(() => {
    const left = Math.max(0, Math.ceil((sprint.value.endsAt - Date.now()) / 1000));
    sprint.value = { ...sprint.value, left };
    if (!left) stopSprint(true);
  }, 250);
  nextFact();
}
onUnmounted(() => stopSprint());
</script>

<template>
  <div class="pg w-fill">
    <div class="pg-question" aria-live="polite">
      <span>{{ s.a }}</span><span class="pg-sym">{{ SYM[s.kind] }}</span><span>{{ s.b }}</span><span class="pg-eq">=</span>
      <span class="pg-ans" :class="{ on: s.revealed }">{{ s.revealed ? s.answer : '?' }}</span>
    </div>
    <div class="w-row" role="group" :aria-label="t('widgets.problem.kind')">
      <button v-for="o in OPS" :key="o.id" class="w-btn opt" :class="{ on: s.op === o.id }" :aria-pressed="s.op === o.id" :aria-label="t(o.label)" @click="setOp(o.id)">{{ o.sym }}</button>
    </div>
    <div class="w-row">
      <button v-for="d in DIFFS" :key="d.id" class="w-btn opt small" :class="{ on: s.diff === d.id }" :aria-pressed="s.diff === d.id" @click="setDiff(d.id)">{{ t(d.label) }}</button>
      <span class="gap" aria-hidden="true"></span>
      <button class="w-btn" @click="generate">{{ t('widgets.problem.new') }}</button>
      <button class="w-btn primary" @click="s.revealed = !s.revealed">{{ s.revealed ? t('widgets.problem.hide') : t('widgets.problem.reveal') }}</button>
    </div>
    <div class="w-row sprint">
      <button v-if="!sprint || sprint.done" class="w-btn" @click="startSprint">⏱ {{ t('widgets.problem.sprint') }}</button>
      <button v-else class="w-btn" @click="stopSprint()">⏹ {{ t('widgets.problem.stopSprint') }}</button>
      <select v-model.number="s.pace" class="w-input" :aria-label="t('widgets.problem.pace')">
        <option v-for="n in [3, 5, 8]" :key="n" :value="n">{{ t('widgets.problem.paceN', { n }) }}</option>
      </select>
      <span v-if="sprint" class="w-muted" role="status">{{ sprint.done ? t('widgets.problem.sprintDone', { n: sprint.count }) : t('widgets.problem.sprintLeft', { n: sprint.left, count: sprint.count }) }}</span>
    </div>
  </div>
</template>

<style scoped>
.pg { justify-content: space-between; }
.pg-question { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; gap: .25em; font: 800 clamp(20px, min(22cqmin, 10cqw), 220px)/1 var(--font-head); font-variant-numeric: tabular-nums; color: var(--ink); }
.pg-sym { color: var(--signal); }
.pg-eq { color: var(--muted); }
.pg-ans { min-width: 1.2em; text-align: center; color: var(--muted); }
.pg-ans.on { color: var(--green-ink); }
.opt { min-width: 2.4em; }
.opt.small { font-size: clamp(10px, 4.4cqmin, 22px); }
.opt.on { background: var(--signal); border-color: var(--signal); color: #fff; }
.gap { width: 2cqmin; }
.sprint .w-btn, .sprint .w-input { font-size: clamp(10px, 3.8cqmin, 20px); }
</style>
