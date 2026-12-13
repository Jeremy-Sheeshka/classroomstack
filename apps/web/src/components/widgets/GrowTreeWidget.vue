<script setup>
// Grow a tree: the class grows a tree together. Each pupil taps "Water the tree" when their work is done: it
// rains on the tree and it grows a little, slowly, over a few seconds; when the whole class has finished, it
// blossoms. The button rests for a few seconds after each tap, so one pupil can't water it twice. The tree is
// drawn in three dimensions (kit/forest3d.js) with the class's earlier trees behind it; a computer without a
// graphics chip gets the flat drawing, which grows the same way. Every tree stays in the forest, so the class
// can look back over a unit: the teacher's Forest view shows them all. On the board the class only grows the
// tree. Nobody's name is kept: it counts finishers, not who they were.
import { computed, inject, onMounted, onUnmounted, ref, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { growTree, treeAt, newSeed, TREE_BOX } from '../../kit/tree.js';
import { readableDay, today } from '../../kit/day.js';
import { reducedMotion } from '../../data/prefs.js';
import { t } from '../../kit/i18n.js';
import TreeForest from './parts/TreeForest.vue';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { classSize: 24, trees: [], currentId: '', view: 'tree', cooldown: 6, shared: false, goalTitle: '' });
const classFacing = inject('classFacing', ref(false));

const MAX_TREES = 60;
const id = () => Math.random().toString(36).slice(2, 10);
const limit = n => Math.max(1, Math.min(60, Math.round(n) || 24));
const target = tree => limit(tree.target ?? s.classSize);
const plant = (grove = '', n = s.classSize, shared = s.shared, title = '') =>
  ({ id: id(), title, planted: today(), done: 0, seed: newSeed(), grove, target: limit(n), shared });
if (!s.trees.length) {
  const first = plant('', s.classSize, s.shared, s.goalTitle);
  s.trees = [first]; s.currentId = first.id;
}
// Old forests used one target. Freeze it on each tree before the teacher edits one.
if (s.trees.some(tree => !tree.target)) s.trees = s.trees.map(tree => ({ ...tree, target: target(tree) }));
const current = computed(() => s.trees.find((x) => x.id === s.currentId) || s.trees[s.trees.length - 1]);
const size = computed(() => target(current.value));
const grove = computed(() => current.value.grove || '');
const groves = computed(() => [...new Set(s.trees.map(tree => tree.grove || ''))]);
const trees = computed(() => s.trees.filter(tree => (tree.grove || '') === grove.value));
const number = tree => trees.value.indexOf(tree) + 1;
const settings = ref(false);
const newName = ref('');
const duration = computed(() => [1, 3, 6].includes(s.cooldown) ? s.cooldown * 1000 : 6000);
const nameOf = (tree) => tree.title || t('widgets.growTree.treeN', { n: number(tree) });
const complete = computed(() => current.value.done >= size.value);

const count = tree => ({ n: Math.min(tree.done, target(tree)), total: target(tree) });
const label = tree => t(tree.shared ? 'widgets.growTree.goalLabel' : 'widgets.growTree.treeLabel', { name: nameOf(tree), ...count(tree) });
function feedback(tree) {
  if (tree.done >= target(tree)) return t(tree.shared ? 'widgets.growTree.reached' : 'widgets.growTree.allDone');
  return t(tree.shared ? 'widgets.growTree.progress' : 'widgets.growTree.count', count(tree));
}

// A tree's shape is worked out once per seed.
const shapes = new Map();
const shapeOf = (seed) => { if (!shapes.has(seed)) shapes.set(seed, growTree(seed)); return shapes.get(seed); };
const stageOf = (tree) => Math.min(1, tree.done / target(tree));
// The flat drawing grows into its new size gradually too, a little while after the tap (as the rain falls).
const growMs = computed(() => Math.min(3800, duration.value * .75));
const shownStage = ref(stageOf(current.value));
const raining = ref(false);
let growFrame = 0, rainTimer = null;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
watch(() => [current.value.id, stageOf(current.value)], ([id, stage], [oldId]) => {
  cancelAnimationFrame(growFrame);
  if (id !== oldId || stage <= shownStage.value || reducedMotion()) { shownStage.value = stage; return; }
  raining.value = true;
  clearTimeout(rainTimer);
  rainTimer = setTimeout(() => { raining.value = false; }, 2600);
  const from = shownStage.value, start = performance.now() + Math.min(600, duration.value * .15);
  let drawnAt = 0;
  const step = (now) => {
    const p = Math.min(1, Math.max(0, (now - start) / growMs.value));
    if (p >= 1 || now - drawnAt > 50) { drawnAt = now; shownStage.value = from + (stage - from) * easeInOut(p); }
    if (p < 1) growFrame = requestAnimationFrame(step);
  };
  growFrame = requestAnimationFrame(step);
});
onUnmounted(() => { cancelAnimationFrame(growFrame); clearTimeout(rainTimer); });
const drawn = computed(() => treeAt(shapeOf(current.value.seed), shownStage.value));

function update(patch) {
  s.trees = s.trees.map((x) => (x.id === current.value.id ? { ...x, ...patch } : x));
}
// Rest briefly between taps. A new tree starts ready for the next group.
function wake() { clearTimeout(restTimer); resting.value = false; }
watch([() => current.value.id, duration], () => { wake(); said.value = ''; });
const resting = ref(false);
let restTimer = null;
const said = ref('');
function watered() {
  if (resting.value || complete.value) return;
  const done = current.value.done + 1;
  update({ done });
  said.value = feedback(current.value);
  resting.value = true;
  restTimer = setTimeout(wake, duration.value);
}
function undo() {
  if (current.value.done > 0) update({ done: current.value.done - 1 });
  wake(); said.value = feedback(current.value);
}
function newTree(name = grove.value) {
  if (name === grove.value && current.value.done === 0 && !current.value.title) return;
  const next = plant(name, size.value, !!current.value.shared);
  const previous = s.trees.filter(tree => (tree.grove || '') === name);
  // The history limit belongs to this forest. A different class keeps its own trees.
  const oldest = previous.length >= MAX_TREES ? previous[0] : null;
  s.trees = [...s.trees.filter(tree => tree !== oldest), next];
  choose(next);
}
function switchForest(name) {
  const last = s.trees.filter(tree => (tree.grove || '') === name).at(-1);
  if (last) choose(last);
  else if (name) newTree(name);
  newName.value = '';
  settings.value = false;
}
function choose(tree) { s.currentId = tree.id; s.view = 'tree'; }
const chooseById = (treeId) => { const tree = s.trees.find((x) => x.id === treeId); if (tree) choose(tree); };
function setSize(event) {
  const n = event.target.valueAsNumber;
  if (Number.isFinite(n)) update({ target: limit(n) });
  event.target.value = size.value;
}
onUnmounted(() => clearTimeout(restTimer));

const showControls = computed(() => !classFacing.value);
const RAIN = Array.from({ length: 16 }, (_, i) => ({ i, x: 62 + ((i * 37) % 116), y: -10 - ((i * 23) % 40), delay: ((i * 7) % 16) / 10 }));
// The ground runs the full width of the tool, whatever its shape: the picture widens to fit.
const stage = ref(null);
const aspect = ref(1.6);
let watcher = null;
onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return;
  watcher = new ResizeObserver(([e]) => { const { width, height } = e.contentRect; if (width && height) aspect.value = width / height; });
  if (stage.value) watcher.observe(stage.value);
});
// The picture comes and goes with the Field and Graph views: follow it each time it's back.
watch(stage, (el, old) => { if (!watcher) return; if (old) watcher.unobserve(old); if (el) watcher.observe(el); }, { flush: 'post' });
onUnmounted(() => watcher?.disconnect());
const wide = computed(() => {
  const w = Math.max(TREE_BOX.w, TREE_BOX.h * aspect.value);
  return { x: (TREE_BOX.w - w) / 2, w };
});
// In the field the trees are small, so each draws a third of its leaves, a little larger: a field of a whole
// year's trees stays quick to draw on an older classroom computer.
const thin = (d) => ({ ...d, leaves: d.leaves.filter((_, i) => i % 3 === 0).map((l) => ({ ...l, r: l.r * 1.45 })), blossoms: d.blossoms.filter((_, i) => i % 2 === 0).map((b) => ({ ...b, r: b.r * 1.3 })) });
const field = computed(() => trees.value.map((tree) => ({ tree, drawn: thin(treeAt(shapeOf(tree.seed), stageOf(tree))) })));

// The forest, in three dimensions: the tree on the board at the front, the others behind it, the newest nearest.
// A computer without WebGL gets the flat field instead.
const flat = ref(false);
const forest = computed(() => {
  const others = trees.value.filter((x) => x.id !== current.value.id).reverse();
  return [current.value, ...others].map((tree) => {
    return {
      id: tree.id, seed: tree.seed, stage: stageOf(tree), current: tree.id === current.value.id, name: nameOf(tree),
      meta: t('widgets.growTree.short', count(tree)) + ' · ' + readableDay(tree.planted, { short: true }),
      label: label(tree),
    };
  });
});
// On the board the class sees its tree and its button, whichever view the teacher left open at the desk.
const showForest = computed(() => s.view === 'field' && !classFacing.value);
const showTree = computed(() => s.view === 'tree' || classFacing.value);

// Behind today's tree, faintly, the latest ones before it, on a meadow that runs off into the distance:
// the newest nearest the middle. Their bases sit on the far edge of the meadow, so they read as further away.
const HORIZON = 209;
const SLOTS = [{ dx: -64, k: 0.34 }, { dx: 70, k: 0.32 }, { dx: -128, k: 0.3 }, { dx: 134, k: 0.29 }, { dx: -190, k: 0.27 }, { dx: 196, k: 0.26 }];
const behind = computed(() => trees.value.filter((x) => x.id !== current.value.id).slice(-SLOTS.length).reverse().map((tree, i) => {
  const { dx, k } = SLOTS[i];
  return { id: tree.id, drawn: thin(treeAt(shapeOf(tree.seed), stageOf(tree))), place: `translate(${(120 + dx - 120 * k).toFixed(1)} ${(HORIZON - TREE_BOX.ground * k).toFixed(1)}) scale(${k})` };
}));
const meadow = computed(() => {
  const { x, w } = wide.value;
  const points = [];
  for (let px = x; px <= x + w + 12; px += 12) points.push(`${px.toFixed(1)} ${(HORIZON - 3 + 2.6 * Math.sin(px * 0.045)).toFixed(1)}`);
  return `M ${x} ${TREE_BOX.ground} L ${points.join(' L ')} L ${x + w + 12} ${TREE_BOX.ground} Z`;
});
</script>

<template>
  <div class="grow-tree" :class="{ facing: classFacing }">
    <header v-if="showControls" class="gt-bar">
      <input v-keep-typing class="w-input gt-title" maxlength="60" :value="current.title" :placeholder="t('widgets.growTree.titlePlaceholder')" :aria-label="t('widgets.growTree.titleLabel')" @change="update({ title: $event.target.value.trim() })" />
      <label class="gt-size">{{ t(current.shared ? 'widgets.growTree.target' : 'widgets.growTree.classSize') }} <input class="w-input" type="number" min="1" max="60" :value="size" v-keep-typing @change="setSize" /></label>
      <button class="w-btn gt-settings" :aria-expanded="settings" @click="settings = !settings">{{ t('widgets.growTree.options') }}</button>
      <div class="gt-views" role="group" :aria-label="t('widgets.growTree.views')">
        <button v-for="v in ['tree', 'field', 'graph']" :key="v" class="w-btn" :aria-pressed="s.view === v" @click="s.view = v">{{ t('widgets.growTree.view.' + v) }}</button>
      </div>
      <div v-if="settings" class="gt-options">
        <label>{{ t('widgets.growTree.mode') }}
          <select class="w-input" :value="current.shared ? 'shared' : 'class'" @change="update({ shared: $event.target.value === 'shared' })">
            <option value="class">{{ t('widgets.growTree.finish') }}</option>
            <option value="shared">{{ t('widgets.growTree.shared') }}</option>
          </select>
        </label>
        <label>{{ t('widgets.growTree.delay') }}
          <select v-model.number="s.cooldown" class="w-input">
            <option v-for="seconds in [1, 3, 6]" :key="seconds" :value="seconds">{{ t('widgets.growTree.seconds', { n: seconds }) }}</option>
          </select>
        </label>
        <label>{{ t('widgets.growTree.forest') }}
          <select class="w-input" :value="grove" @change="switchForest($event.target.value)">
            <option v-for="name in groves" :key="name" :value="name">{{ name || t('widgets.growTree.first') }}</option>
          </select>
        </label>
        <form @submit.prevent="switchForest(newName.trim())">
          <input v-model="newName" class="w-input" maxlength="40" :aria-label="t('widgets.growTree.newForest')" :placeholder="t('widgets.growTree.newForest')" />
          <button class="w-btn" :disabled="!newName.trim()" type="submit">{{ t('widgets.growTree.plant') }}</button>
        </form>
      </div>
    </header>
    <p v-else class="gt-name">{{ nameOf(current) }}</p>

    <div v-if="showTree" class="gt-stage">
      <div v-if="!flat" class="gt-picture gt-3d" role="img" :aria-label="label(current)">
        <TreeForest :trees="forest" :growth-ms="growMs" focus :label="nameOf(current)" @unsupported="flat = true" />
      </div>
      <div v-else ref="stage" class="gt-picture">
      <svg class="gt-tree" :viewBox="`${wide.x} 0 ${wide.w} ${TREE_BOX.h}`" preserveAspectRatio="xMidYMax meet" role="img" :aria-label="label(current)">
        <g v-if="behind.length" class="gt-behind" aria-hidden="true">
          <path class="meadow" :d="meadow" />
          <g v-for="b in behind" :key="b.id" :transform="b.place">
            <g class="branches"><line v-for="(l, i) in b.drawn.branches" :key="i" :x1="l.x1" :y1="l.y1" :x2="l.x2" :y2="l.y2" :stroke-width="l.w" /></g>
            <g class="leaves"><ellipse v-for="(l, i) in b.drawn.leaves" :key="i" :cx="l.x" :cy="l.y" :rx="l.r" :ry="l.r * 0.62" :fill="l.fill" :transform="`rotate(${l.rot} ${l.x} ${l.y})`" /></g>
            <g class="blossoms"><circle v-for="(l, i) in b.drawn.blossoms" :key="i" :cx="l.x" :cy="l.y" :r="l.r" /></g>
          </g>
        </g>
        <rect class="ground" :x="wide.x" :y="TREE_BOX.ground" :width="wide.w" :height="TREE_BOX.h - TREE_BOX.ground" />
        <rect class="grass" :x="wide.x" :y="TREE_BOX.ground - 1.5" :width="wide.w" height="3" />
        <g class="branches"><line v-for="(b, i) in drawn.branches" :key="i" :x1="b.x1" :y1="b.y1" :x2="b.x2" :y2="b.y2" :stroke-width="b.w" /></g>
        <g class="leaves"><ellipse v-for="(l, i) in drawn.leaves" :key="i" :cx="l.x" :cy="l.y" :rx="l.r" :ry="l.r * 0.62" :fill="l.fill" :transform="`rotate(${l.rot} ${l.x} ${l.y})`" /></g>
        <g class="blossoms"><circle v-for="(b, i) in drawn.blossoms" :key="i" :cx="b.x" :cy="b.y" :r="b.r" /></g>
        <g v-if="raining" class="gt-rain" aria-hidden="true">
          <path v-for="d in RAIN" :key="d.i" :d="`M${d.x} ${d.y} q-2.2 4.6 0 6.2 q2.2 -1.6 0 -6.2z`" :style="{ animationDelay: d.delay + 's' }" />
        </g>
      </svg>
      </div>
      <div class="gt-foot">
        <p class="gt-count" aria-hidden="true">{{ feedback(current) }}</p>
        <button class="w-btn primary gt-done" :disabled="complete || resting" @click="watered">
          <svg class="can" viewBox="0 0 32 24" aria-hidden="true"><path d="M7 9h13l-1.4 12H8.4z" /><path d="M20 12l8-5.5 1.6 1.6L21 16" /><path d="M10 9a4.5 4 0 0 1 8 0" fill="none" /><circle cx="29.4" cy="6.4" r="1" /></svg>
          {{ t('widgets.growTree.water') }}
          <span v-if="resting && !complete" class="gt-wait" :style="{ animationDuration: duration + 'ms' }" aria-hidden="true"></span>
        </button>
        <template v-if="showControls">
          <button class="w-btn" :disabled="!current.done" @click="undo">{{ t('widgets.growTree.undo') }}</button>
          <button class="w-btn" @click="newTree()">{{ t('widgets.growTree.newTree') }}</button>
        </template>
      </div>
      <p class="visually-hidden" role="status">{{ said }}</p>
    </div>

    <div v-else-if="showForest && !flat" class="gt-forest">
      <TreeForest :trees="forest" :interactive="showControls" :label="t('widgets.growTree.view.field')" @choose="chooseById" @unsupported="flat = true" />
    </div>

    <div v-else-if="showForest" class="gt-field">
      <ol class="gt-row" :style="{ '--n': field.length }" :aria-label="t('widgets.growTree.view.field')">
        <li v-for="{ tree, drawn: d } in field" :key="tree.id">
          <button class="gt-plot" :aria-current="tree.id === current.id ? 'true' : undefined" :aria-label="label(tree)" @click="choose(tree)">
            <svg :viewBox="`0 0 ${TREE_BOX.w} ${TREE_BOX.ground}`" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
              <g class="branches"><line v-for="(b, i) in d.branches" :key="i" :x1="b.x1" :y1="b.y1" :x2="b.x2" :y2="b.y2" :stroke-width="b.w" /></g>
              <g class="leaves"><ellipse v-for="(l, i) in d.leaves" :key="i" :cx="l.x" :cy="l.y" :rx="l.r" :ry="l.r * 0.62" :fill="l.fill" :transform="`rotate(${l.rot} ${l.x} ${l.y})`" /></g>
              <g class="blossoms"><circle v-for="(b, i) in d.blossoms" :key="i" :cx="b.x" :cy="b.y" :r="b.r" /></g>
            </svg>
            <span class="gt-plot-label">
              <span class="gt-plot-name">{{ nameOf(tree) }}</span>
              <span class="gt-plot-meta">{{ t('widgets.growTree.short', count(tree)) }} · {{ readableDay(tree.planted, { short: true }) }}</span>
            </span>
          </button>
        </li>
      </ol>
    </div>

    <ol v-else class="gt-graph" :aria-label="t('widgets.growTree.view.graph')">
      <li v-for="tree in trees" :key="tree.id">
        <span class="gt-bar-name">{{ nameOf(tree) }}</span>
        <meter min="0" :max="target(tree)" :value="count(tree).n" :aria-label="label(tree)"></meter>
        <span class="gt-bar-count">{{ t('widgets.growTree.short', count(tree)) }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.grow-tree { position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 2.6cqmin; background: #fbfcf8; color: #2f3a27; container-type: size; }
/* the teacher's controls stay quieter than the tree and the class's button */
.gt-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: clamp(11px, 3.6cqmin, 18px); }
.gt-bar .w-btn, .gt-bar .w-input { font-size: inherit; }
.gt-title { flex: 1 1 100%; min-width: 0; font-weight: 600; }
@container (min-width: 880px) { .gt-title { flex-basis: 14em; } }
.gt-bar { max-height: 52%; overflow-y: auto; }
.gt-options { width: 100%; display: flex; flex-wrap: wrap; gap: 10px; align-items: end; padding: 10px; background: #ebf2e4; border-radius: 10px; }
.gt-options label { display: grid; flex: 1 1 9em; gap: 4px; min-width: 0; }
.gt-options form { display: flex; gap: 6px; flex: 1 1 15em; min-width: 0; }
.gt-options .w-input { width: 100%; min-width: 0; }
.gt-options button, .gt-options .w-input, .gt-done { min-height: 44px; }
.gt-views { display: flex; gap: 4px; margin-left: auto; }
.gt-views .w-btn[aria-pressed="true"] { background: #e2ead8; border-color: #6d8a4f; }
.gt-size { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.gt-size input { width: 4.2em; }
.gt-name { text-align: center; font: 700 clamp(14px, 5cqmin, 34px)/1.2 var(--font-head); }
.gt-stage { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; }
.gt-picture { flex: 1; min-height: 0; width: 100%; }
.gt-tree { display: block; width: 100%; height: 100%; }
.ground { fill: #8b6e4e; }
/* the trees before today's, faint on a meadow that fades into the distance */
.gt-behind { opacity: .42; }
.meadow { fill: #dfe7cb; }
.grass { fill: #6f8f45; }
.branches line { stroke: #5e4630; stroke-linecap: round; }
.blossoms circle { fill: #f4d7da; stroke: #d98d99; stroke-width: .6; }
.leaves ellipse, .branches line { transition: opacity .4s; }
.gt-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; }
.gt-count { font: 700 clamp(13px, 4.2cqmin, 30px)/1.2 var(--font-head); font-variant-numeric: tabular-nums; margin-right: 4px; }
.facing .gt-done { font-size: clamp(16px, 6cqmin, 40px); }
.gt-done { position: relative; overflow: hidden; display: inline-flex; align-items: center; gap: .45em; }
.can { width: 1.45em; height: 1.1em; flex: none; fill: currentColor; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; stroke-linecap: round; }
/* while it rests, a bar fills along the button's foot until it can be tapped again */
.gt-wait { position: absolute; left: 0; bottom: 0; height: 4px; width: 100%; background: rgba(255, 255, 255, .85); transform-origin: left; animation: gt-wait linear both; }
@keyframes gt-wait { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.gt-3d { position: relative; }
.gt-rain path { fill: #7cc3f0; opacity: 0; animation: gt-drop 1.1s ease-in 2 both; }
@keyframes gt-drop { 0% { transform: translateY(0); opacity: 0; } 12% { opacity: .9; } 100% { transform: translateY(150px); opacity: 0; } }
/* the field: one strip of soil under every tree, each tree's name on it like a plant marker. A few trees stand
   as tall as the field; as more are planted they share the width, then the field scrolls. */
.gt-field { flex: 1; min-height: 0; overflow-x: auto; overflow-y: hidden; display: flex; container-type: size; --band: clamp(40px, 12cqmin, 76px); }
.gt-row { list-style: none; position: relative; display: flex; align-items: flex-end; justify-content: space-evenly; min-width: 100%; width: max-content; margin: 0; padding: 0; }
.gt-row::before { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: var(--band); background: #8b6e4e; border-top: 3px solid #6f8f45; }
.gt-row li { position: relative; flex: 0 0 clamp(96px, min((100cqh - var(--band)) * 1.07, 100cqw / var(--n, 1), 46cqw), 46cqw); }
.gt-plot { width: 100%; display: grid; padding: 0; border: 0; background: none; text-align: center; cursor: pointer; color: inherit; }
.gt-plot:focus-visible { outline: 3px solid var(--signal); outline-offset: -3px; }
.gt-plot svg { display: block; width: 100%; aspect-ratio: 240 / 224; }
.gt-plot-label { height: var(--band); display: grid; align-content: center; gap: 1px; padding: 3px 6px 0; color: #fbf7ef; }
.gt-plot-name { font-weight: 650; font-size: clamp(11px, 3.6cqmin, 22px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gt-plot[aria-current="true"] .gt-plot-name { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
.gt-plot-meta { font-size: clamp(10px, 3cqmin, 18px); opacity: .9; }
.gt-forest { flex: 1; min-height: 0; position: relative; }
.gt-graph { list-style: none; flex: 1; min-height: 0; overflow: auto; display: grid; gap: 8px; align-content: start; }
.gt-graph li { display: grid; grid-template-columns: minmax(80px, 30%) 1fr auto; align-items: center; gap: 10px; }
.gt-bar-name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gt-graph meter { width: 100%; height: 22px; }
.gt-graph meter::-webkit-meter-bar { background: #e9eee2; border: 0; border-radius: 4px; }
.gt-graph meter::-webkit-meter-optimum-value { background: #5f8f40; border-radius: 4px; }
.gt-graph meter::-moz-meter-bar { background: #5f8f40; }
.gt-bar-count { font-variant-numeric: tabular-nums; font-size: 14px; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .leaves ellipse, .branches line { transition: none; } .gt-wait { animation: none; transform: none; } .gt-rain { display: none; } }
</style>
