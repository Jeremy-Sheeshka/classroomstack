<script setup>
// Grow a tree's forest: every tree the class has grown, drawn in three dimensions by kit/forest3d.js, with each
// tree's plant marker standing at its foot. With `focus`, the class's own tree close up (the Tree view), the others
// behind it and no markers. Without WebGL it says so, and the tool shows its flat drawing instead.
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { reducedMotion } from '../../../data/prefs.js';

const props = defineProps({
  trees: { type: Array, required: true }, // [{ id, seed, stage, current, name, meta, label }], the front one first
  interactive: Boolean, // at the desk a marker opens its tree; on the board the markers are only labels
  label: { type: String, default: '' },
  focus: Boolean,
  growthMs: { type: Number, default: 3800 },
});
const emit = defineEmits(['choose', 'unsupported']);
const host = ref(null);
const canvas = ref(null);
const ready = ref(false);
const markers = new Map();
const setMarker = (id, el) => { if (el) markers.set(id, el); else markers.delete(id); };
let forest = null, watcher = null, gone = false;

// Called after each picture with every marker, the nearest tree first: moves each to its tree's foot without going
// through Vue. A marker that would cover a nearer one stays hidden until the view turns and there's room for it.
function place(list) {
  const taken = [];
  list.forEach((m, i) => {
    const el = markers.get(m.id);
    if (!el) return;
    const w = el.offsetWidth * m.scale, h = el.offsetHeight * m.scale;
    const box = { l: m.x - w / 2 - 3, r: m.x + w / 2 + 3, t: m.y - 2, b: m.y + h + 2 };
    const free = m.opacity > 0 && !taken.some((o) => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t);
    if (free) taken.push(box);
    el.style.visibility = free ? '' : 'hidden';
    el.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px) translateX(-50%) scale(${m.scale.toFixed(3)})`;
    el.style.opacity = m.opacity.toFixed(2);
    el.style.zIndex = String(list.length - i);
  });
}
const plain = () => props.trees.map(({ id, seed, stage }) => ({ id, seed, stage, growthMs: props.growthMs }));

onMounted(async () => {
  try {
    const { createForest } = await import('../../../kit/forest3d.js');
    if (gone) return;
    forest = createForest(canvas.value, { calm: reducedMotion(), focus: props.focus, place, ready: () => { ready.value = true; } });
    const { width, height } = host.value.getBoundingClientRect();
    forest.resize(width, height);
    forest.setTrees(plain());
    if (typeof ResizeObserver !== 'undefined') {
      watcher = new ResizeObserver(([e]) => forest?.resize(e.contentRect.width, e.contentRect.height));
      watcher.observe(host.value);
    }
  } catch {
    if (!gone) emit('unsupported');
  }
});
watch(() => plain(), (next, before) => { if (JSON.stringify(next) !== JSON.stringify(before)) forest?.setTrees(next); });
onUnmounted(() => { gone = true; watcher?.disconnect(); forest?.dispose(); forest = null; });
</script>

<template>
  <div ref="host" class="forest" :class="{ ready }">
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <ol v-if="!focus" class="markers" :aria-label="label">
      <li v-for="tree in trees" :key="tree.id" :ref="(el) => setMarker(tree.id, el)" class="marker" :class="{ current: tree.current }">
        <button v-if="interactive" type="button" class="gt-plot" :aria-current="tree.current ? 'true' : undefined" :aria-label="tree.label" @click="emit('choose', tree.id)">
          <span class="name">{{ tree.name }}</span>
          <span class="meta">{{ tree.meta }}</span>
        </button>
        <span v-else class="gt-plot">
          <span class="name">{{ tree.name }}</span>
          <span class="meta">{{ tree.meta }}</span>
        </span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
/* Before the first picture, the sky and the meadow's horizon, so the opening isn't a blank box. */
.forest { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 8px; background: linear-gradient(#b9d2e1, #e6eadc 45%, #b4c88a 62%, #8fab60); }
canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; opacity: 0; transition: opacity .6s cubic-bezier(.16, 1, .3, 1); touch-action: none; cursor: grab; }
canvas:active { cursor: grabbing; }
.ready canvas { opacity: 1; }
.markers { list-style: none; margin: 0; padding: 0; position: absolute; inset: 0; pointer-events: none; visibility: hidden; }
.ready .markers { visibility: visible; }
.marker { position: absolute; left: 0; top: 0; transform-origin: 50% 0; will-change: transform; }
/* a plant marker: a little wooden sign pushed into the soil at the tree's foot */
.gt-plot { pointer-events: auto; display: grid; justify-items: center; gap: 1px; padding: 4px 10px 5px; border: 0; border-radius: 6px; background: #5d4630; color: #fbf7ef; font: 650 clamp(11px, 2.6cqmin, 17px)/1.2 var(--font); white-space: nowrap; box-shadow: 0 2px 6px rgba(35, 27, 15, .28); }
button.gt-plot { cursor: pointer; }
button.gt-plot:hover { background: #4b3825; }
.gt-plot:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.meta { font-weight: 500; font-size: .82em; opacity: .9; font-variant-numeric: tabular-nums; }
.current .gt-plot { background: #2f4a25; }
.current .name { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { canvas { transition: none; } }
</style>
