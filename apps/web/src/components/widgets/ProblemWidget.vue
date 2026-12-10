<script setup>
// Problem generator: a fresh question for the class, answer hidden until you reveal it. The current
// question is saved, so it's still there after switching screens or reloading. A one-minute sprint
// shows fact after fact (the class answers aloud), each answer for a moment, and counts them.
// A set for the class: numbered problems, all different, so each student takes one or two; the set is
// saved (students keep their numbers), and its answers stay hidden until you show them.
import { ref, computed, watch, nextTick, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { makeProblem, makeSet } from '../../kit/data/problems.js';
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
  { id: 'easy', label: 'widgets.problem.levels.easy' },
  { id: 'medium', label: 'widgets.problem.levels.medium' },
  { id: 'hard', label: 'widgets.problem.levels.hard' },
];
const SYM = { add: '+', sub: '−', mul: '×', div: '÷' };
const COUNTS = [10, 15, 20, 25, 30, 40, 50];

const s = useWidgetState(props, { op: 'add', diff: 'easy', a: null, b: null, kind: 'add', answer: null, revealed: false, pace: 5, mode: 'one', count: 25, set: [], setShown: false });
const inSet = computed(() => s.mode === 'set');

function generate() { Object.assign(s, makeProblem(s.op, s.diff), { revealed: false }); }
function newSet() { Object.assign(s, { set: makeSet(s.op, s.diff, s.count), setShown: false }); }
function fresh() { if (inSet.value) newSet(); else generate(); }
function setOp(id) { s.op = id; fresh(); }
function setDiff(id) { s.diff = id; fresh(); }
function setMode(mode) { stopSprint(); s.mode = mode; if (mode === 'set' && !s.set.length) newSet(); }
if (s.a === null) generate();

// The set's columns: however many give the biggest numbers in the space there is (a wide board takes
// more columns, a tall one more rows), measured again whenever the tool or the set changes size.
const setEl = ref(null);
const fit = ref({ cols: 5, font: 16 });
function fitSet() {
  const el = setEl.value, n = s.set.length;
  if (!el || !n) return;
  const longest = Math.max(...s.set.map((p, i) => `${i + 1}. ${p.a} + ${p.b} = ${p.answer}`.length));
  let best = { cols: 1, font: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const font = Math.min(el.clientWidth / cols / (longest * 0.62 + 1.4), el.clientHeight / Math.ceil(n / cols) / 1.5);
    if (font > best.font) best = { cols, font };
  }
  fit.value = { cols: best.cols, font: Math.max(8, Math.min(best.font, 140)) };
}
let ro = null;
watch(setEl, (el) => {
  if (ro) ro.disconnect();
  ro = el && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fitSet) : null;
  if (ro) ro.observe(el);
  fitSet();
});
watch(() => s.set, () => nextTick(fitSet));
onUnmounted(() => ro && ro.disconnect());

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
    <ol v-if="inSet" ref="setEl" class="pg-set" :style="{ '--cols': fit.cols, fontSize: fit.font + 'px' }" :aria-label="t('widgets.problem.setList')">
      <li v-for="(p, i) in s.set" :key="i"><span class="pg-n">{{ i + 1 }}.</span>&nbsp;{{ p.a }}&nbsp;<span class="pg-sym">{{ SYM[p.kind] }}</span>&nbsp;{{ p.b }}&nbsp;<span class="pg-eq">=</span><span v-if="s.setShown" class="pg-set-ans">&nbsp;{{ p.answer }}</span></li>
    </ol>
    <div v-else class="pg-question" aria-live="polite">
      <span>{{ s.a }}</span><span class="pg-sym">{{ SYM[s.kind] }}</span><span>{{ s.b }}</span><span class="pg-eq">=</span>
      <span class="pg-ans" :class="{ on: s.revealed }">{{ s.revealed ? s.answer : '?' }}</span>
    </div>
    <div class="w-row" role="group" :aria-label="t('widgets.problem.kind')">
      <button v-for="o in OPS" :key="o.id" class="w-btn opt" :class="{ on: s.op === o.id }" :aria-pressed="s.op === o.id" :aria-label="t(o.label)" @click="setOp(o.id)">{{ o.sym }}</button>
    </div>
    <div class="w-row">
      <button v-for="d in DIFFS" :key="d.id" class="w-btn opt small" :class="{ on: s.diff === d.id }" :aria-pressed="s.diff === d.id" @click="setDiff(d.id)">{{ t(d.label) }}</button>
      <span class="gap" aria-hidden="true"></span>
      <template v-if="inSet">
        <button class="w-btn" @click="newSet">{{ t('widgets.problem.newSet') }}</button>
        <button class="w-btn primary" @click="s.setShown = !s.setShown">{{ s.setShown ? t('widgets.problem.hideAnswers') : t('widgets.problem.showAnswers') }}</button>
      </template>
      <template v-else>
        <button class="w-btn" @click="generate">{{ t('widgets.problem.new') }}</button>
        <button class="w-btn primary" @click="s.revealed = !s.revealed">{{ s.revealed ? t('widgets.problem.hide') : t('widgets.problem.reveal') }}</button>
      </template>
    </div>
    <div v-if="inSet" class="w-row sprint">
      <select v-model.number="s.count" class="w-input" :aria-label="t('widgets.problem.howMany')" @change="newSet">
        <option v-for="n in COUNTS" :key="n" :value="n">{{ t('widgets.problem.count', { n }) }}</option>
      </select>
      <span v-if="s.set.length < s.count" class="w-muted" role="status">{{ t('widgets.problem.fewer', { n: s.set.length }) }}</span>
      <span class="gap grow" aria-hidden="true"></span>
      <button class="w-btn" @click="setMode('one')">{{ t('widgets.problem.one') }}</button>
    </div>
    <div v-else class="w-row sprint">
      <button v-if="!sprint || sprint.done" class="w-btn" @click="startSprint">⏱ {{ t('widgets.problem.sprint') }}</button>
      <button v-else class="w-btn" @click="stopSprint()">⏹ {{ t('widgets.problem.stopSprint') }}</button>
      <select v-model.number="s.pace" class="w-input" :aria-label="t('widgets.problem.pace')">
        <option v-for="n in [3, 5, 8]" :key="n" :value="n">{{ t('widgets.problem.paceN', { n }) }}</option>
      </select>
      <span v-if="sprint" class="w-muted" role="status">{{ sprint.done ? t('widgets.problem.sprintDone', { n: sprint.count }) : t('widgets.problem.sprintLeft', { n: sprint.left, count: sprint.count }) }}</span>
      <span class="gap grow" aria-hidden="true"></span>
      <button class="w-btn" @click="setMode('set')">{{ t('widgets.problem.set') }}</button>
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
.gap.grow { flex: 1; }
/* the set: numbered problems in as many columns as give the biggest numbers */
.pg-set { flex: 1; min-height: 0; align-self: stretch; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); column-gap: .8em; font-family: var(--font-head); font-weight: 750; font-variant-numeric: tabular-nums; color: var(--ink); }
.pg-set li { display: flex; align-items: center; white-space: nowrap; overflow: hidden; border-bottom: 1px solid var(--line); }
.pg-n { min-width: 1.8em; color: var(--muted); font-weight: 600; }
.pg-set-ans { color: var(--green-ink); }
.sprint .w-btn, .sprint .w-input { font-size: clamp(10px, 3.8cqmin, 20px); }
</style>
