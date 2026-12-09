<script setup>
// Grow a tree: the class grows a tree together. Each pupil taps "I've finished" when their work is done, and
// the tree grows a little; when the whole class has finished, it blossoms. Every tree stays in the forest, so
// the class can look back over a unit: the latest stand faintly behind today's tree, and the Forest view shows
// them all. Nobody's name is kept: it counts finishers, not who they were.
import { computed, inject, onMounted, onUnmounted, ref, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { growTree, treeAt, newSeed, TREE_BOX } from '../../kit/tree.js';
import { readableDay, today } from '../../kit/day.js';
import { t } from '../../kit/i18n.js';
import TreeForest from './parts/TreeForest.vue';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { classSize: 24, trees: [], currentId: '', view: 'tree' });
const classFacing = inject('classFacing', ref(false));

const MAX_TREES = 60;
const id = () => Math.random().toString(36).slice(2, 10);
const plant = () => ({ id: id(), title: '', planted: today(), done: 0, seed: newSeed() });
if (!Array.isArray(s.trees) || !s.trees.length) { const first = plant(); s.trees = [first]; s.currentId = first.id; }
const size = computed(() => Math.max(1, Math.min(60, Math.round(s.classSize) || 24)));
const current = computed(() => s.trees.find((x) => x.id === s.currentId) || s.trees[s.trees.length - 1]);
const number = (tree) => s.trees.indexOf(tree) + 1;
const nameOf = (tree) => tree.title || t('widgets.growTree.treeN', { n: number(tree) });
const complete = computed(() => current.value.done >= size.value);

// A tree's shape is worked out once per seed.
const shapes = new Map();
const shapeOf = (seed) => { if (!shapes.has(seed)) shapes.set(seed, growTree(seed)); return shapes.get(seed); };
const stageOf = (tree) => Math.min(1, tree.done / size.value);
const drawn = computed(() => treeAt(shapeOf(current.value.seed), stageOf(current.value)));

function update(patch) {
  s.trees = s.trees.map((x) => (x.id === current.value.id ? { ...x, ...patch } : x));
}
// A short pause after each tap, so one pupil's double tap counts once.
const resting = ref(false);
let restTimer = null;
const said = ref('');
function finished() {
  if (resting.value || complete.value) return;
  const done = current.value.done + 1;
  update({ done });
  said.value = done >= size.value ? t('widgets.growTree.allDone') : t('widgets.growTree.count', { n: done, total: size.value });
  resting.value = true;
  restTimer = setTimeout(() => { resting.value = false; }, 1200);
}
function undo() { if (current.value.done > 0) update({ done: current.value.done - 1 }); }
function newTree() {
  if (current.value.done === 0 && !current.value.title) return; // the empty one is already waiting
  const next = plant();
  s.trees = [...s.trees, next].slice(-MAX_TREES);
  s.currentId = next.id;
  s.view = 'tree';
}
function choose(tree) { s.currentId = tree.id; s.view = 'tree'; }
const chooseById = (treeId) => { const tree = s.trees.find((x) => x.id === treeId); if (tree) choose(tree); };
function setSize(event) {
  const n = event.target.valueAsNumber;
  if (Number.isFinite(n)) s.classSize = Math.max(1, Math.min(60, Math.round(n)));
  event.target.value = size.value;
}
onUnmounted(() => clearTimeout(restTimer));

const showControls = computed(() => !classFacing.value);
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
const field = computed(() => s.trees.map((tree) => ({ tree, drawn: thin(treeAt(shapeOf(tree.seed), stageOf(tree))) })));

// The forest, in three dimensions: the tree on the board at the front, the others behind it, the newest nearest.
// A computer without WebGL gets the flat field instead.
const flat = ref(false);
const forest = computed(() => {
  const others = s.trees.filter((x) => x.id !== current.value.id).reverse();
  return [current.value, ...others].map((tree) => {
    const n = Math.min(tree.done, size.value);
    return {
      id: tree.id, seed: tree.seed, stage: stageOf(tree), current: tree.id === current.value.id, name: nameOf(tree),
      meta: t('widgets.growTree.short', { n, total: size.value }) + ' · ' + readableDay(tree.planted, { short: true }),
      label: t('widgets.growTree.treeLabel', { name: nameOf(tree), n, total: size.value }),
    };
  });
});
const showForest = computed(() => s.view === 'field');
const showTree = computed(() => s.view === 'tree' || (classFacing.value && s.view !== 'field'));

// Behind today's tree, faintly, the latest ones before it, on a meadow that runs off into the distance:
// the newest nearest the middle. Their bases sit on the far edge of the meadow, so they read as further away.
const HORIZON = 209;
const SLOTS = [{ dx: -64, k: 0.34 }, { dx: 70, k: 0.32 }, { dx: -128, k: 0.3 }, { dx: 134, k: 0.29 }, { dx: -190, k: 0.27 }, { dx: 196, k: 0.26 }];
const behind = computed(() => s.trees.filter((x) => x.id !== current.value.id).slice(-SLOTS.length).reverse().map((tree, i) => {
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
      <label class="gt-size">{{ t('widgets.growTree.classSize') }} <input class="w-input" type="number" min="1" max="60" :value="size" v-keep-typing @change="setSize" /></label>
      <div class="gt-views" role="group" :aria-label="t('widgets.growTree.views')">
        <button v-for="v in ['tree', 'field', 'graph']" :key="v" class="w-btn" :aria-pressed="s.view === v" @click="s.view = v">{{ t('widgets.growTree.view.' + v) }}</button>
      </div>
    </header>
    <p v-else class="gt-name">{{ nameOf(current) }}</p>

    <div v-if="showTree" class="gt-stage">
      <div ref="stage" class="gt-picture">
      <svg class="gt-tree" :viewBox="`${wide.x} 0 ${wide.w} ${TREE_BOX.h}`" preserveAspectRatio="xMidYMax meet" role="img" :aria-label="t('widgets.growTree.treeLabel', { name: nameOf(current), n: current.done, total: size })">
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
      </svg>
      </div>
      <div class="gt-foot">
        <p class="gt-count" aria-hidden="true">{{ complete ? t('widgets.growTree.allDone') : t('widgets.growTree.count', { n: current.done, total: size }) }}</p>
        <button class="w-btn primary gt-done" :disabled="complete || resting" @click="finished">{{ t('widgets.growTree.finished') }}</button>
        <template v-if="showControls">
          <button class="w-btn" :disabled="!current.done" @click="undo">{{ t('widgets.growTree.undo') }}</button>
          <button class="w-btn" @click="newTree">{{ t('widgets.growTree.newTree') }}</button>
        </template>
        <button v-else-if="s.trees.length > 1" class="w-btn" @click="s.view = 'field'">{{ t('widgets.growTree.seeForest') }}</button>
      </div>
      <p class="visually-hidden" role="status">{{ said }}</p>
    </div>

    <div v-else-if="showForest && !flat" class="gt-forest">
      <TreeForest :trees="forest" :interactive="showControls" :label="t('widgets.growTree.view.field')" @choose="chooseById" @unsupported="flat = true" />
    </div>

    <div v-else-if="showForest" class="gt-field">
      <ol class="gt-row" :style="{ '--n': field.length }" :aria-label="t('widgets.growTree.view.field')">
        <li v-for="{ tree, drawn: d } in field" :key="tree.id">
          <button class="gt-plot" :aria-current="tree.id === current.id ? 'true' : undefined" :aria-label="t('widgets.growTree.treeLabel', { name: nameOf(tree), n: Math.min(tree.done, size), total: size })" @click="showControls && choose(tree)">
            <svg :viewBox="`0 0 ${TREE_BOX.w} ${TREE_BOX.ground}`" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
              <g class="branches"><line v-for="(b, i) in d.branches" :key="i" :x1="b.x1" :y1="b.y1" :x2="b.x2" :y2="b.y2" :stroke-width="b.w" /></g>
              <g class="leaves"><ellipse v-for="(l, i) in d.leaves" :key="i" :cx="l.x" :cy="l.y" :rx="l.r" :ry="l.r * 0.62" :fill="l.fill" :transform="`rotate(${l.rot} ${l.x} ${l.y})`" /></g>
              <g class="blossoms"><circle v-for="(b, i) in d.blossoms" :key="i" :cx="b.x" :cy="b.y" :r="b.r" /></g>
            </svg>
            <span class="gt-plot-label">
              <span class="gt-plot-name">{{ nameOf(tree) }}</span>
              <span class="gt-plot-meta">{{ t('widgets.growTree.short', { n: Math.min(tree.done, size), total: size }) }} · {{ readableDay(tree.planted, { short: true }) }}</span>
            </span>
          </button>
        </li>
      </ol>
    </div>

    <ol v-else class="gt-graph" :aria-label="t('widgets.growTree.view.graph')">
      <li v-for="tree in s.trees" :key="tree.id">
        <span class="gt-bar-name">{{ nameOf(tree) }}</span>
        <meter min="0" :max="size" :value="Math.min(tree.done, size)" :aria-label="t('widgets.growTree.treeLabel', { name: nameOf(tree), n: Math.min(tree.done, size), total: size })"></meter>
        <span class="gt-bar-count">{{ t('widgets.growTree.short', { n: Math.min(tree.done, size), total: size }) }}</span>
      </li>
    </ol>
    <button v-if="classFacing && showForest" class="w-btn gt-back" @click="s.view = 'tree'">{{ t('widgets.growTree.backToTree') }}</button>
  </div>
</template>

<style scoped>
.grow-tree { position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 2.6cqmin; background: #fbfcf8; color: #2f3a27; container-type: size; }
/* the teacher's controls stay quieter than the tree and the class's button */
.gt-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: clamp(11px, 3.6cqmin, 18px); }
.gt-bar .w-btn, .gt-bar .w-input { font-size: inherit; }
.gt-title { flex: 1 1 100%; min-width: 0; font-weight: 600; }
@container (min-width: 880px) { .gt-title { flex-basis: 14em; } }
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
.gt-back { position: absolute; right: 4cqmin; bottom: 4cqmin; z-index: 1001; font-size: clamp(13px, 3.6cqmin, 26px); box-shadow: var(--shadow-md); }
.gt-graph { list-style: none; flex: 1; min-height: 0; overflow: auto; display: grid; gap: 8px; align-content: start; }
.gt-graph li { display: grid; grid-template-columns: minmax(80px, 30%) 1fr auto; align-items: center; gap: 10px; }
.gt-bar-name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gt-graph meter { width: 100%; height: 22px; }
.gt-graph meter::-webkit-meter-bar { background: #e9eee2; border: 0; border-radius: 4px; }
.gt-graph meter::-webkit-meter-optimum-value { background: #5f8f40; border-radius: 4px; }
.gt-graph meter::-moz-meter-bar { background: #5f8f40; }
.gt-bar-count { font-variant-numeric: tabular-nums; font-size: 14px; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .leaves ellipse, .branches line { transition: none; } }
</style>
