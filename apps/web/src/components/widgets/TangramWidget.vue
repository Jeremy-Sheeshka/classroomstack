<script setup>
// Tangrams: the seven pieces to drag onto the mat. Double-tap a piece (or press R) to turn it; Flip
// turns the parallelogram over. Pieces snap corner to corner. Pick a puzzle to fill its silhouette,
// from two pieces up to all seven; Hint places one piece for anyone who is stuck.
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import FitStage from '../../kit/FitStage.vue';
import { IDS, KIND, COLOURS, PUZZLES, cornersOf, solutionOf } from '../../kit/data/tangram.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const W = 1000, H = 640, SPLIT = 600;
const HOME = { big1: [712, 96], big2: [900, 96], mid: [690, 260], small1: [812, 250], small2: [900, 250], square: [710, 430], para: [870, 430] };
const home = () => IDS.map((id) => ({ id, x: HOME[id][0], y: HOME[id][1], r: 0, f: false }));
const s = useWidgetState(props, { puzzle: 'square2', pieces: home(), solved: [] });
const stage = ref(null);
const root = ref(null);
const selected = ref('');
const live = ref(null); // the piece being dragged, before it's saved

const puzzle = computed(() => PUZZLES.find((p) => p.id === s.puzzle) || null);
const origin = computed(() => (puzzle.value ? [Math.round(SPLIT / 2 - (puzzle.value.size[0] * 48) / 2), Math.round(H / 2 - (puzzle.value.size[1] * 48) / 2)] : [0, 0]));
const solution = computed(() => (puzzle.value ? solutionOf(puzzle.value, origin.value) : []));
const shown = computed(() => s.pieces.map((p) => (live.value && live.value.id === p.id ? live.value : p)));
const pts = (corners) => corners.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const solvedNow = ref(false);

function setPieces(next) { s.pieces = next; }
function update(id, change) { setPieces(s.pieces.map((p) => (p.id === id ? { ...p, ...change } : p))); }

// Drag a piece; on release it snaps its nearest corner to a corner of the silhouette or another piece.
let start = null, lastTap = { id: '', at: 0 };
function down(ev, p) {
  if (ev.button > 0) return;
  ev.preventDefault();
  ev.stopPropagation();
  selected.value = p.id;
  const at = stage.value.toLocal(ev);
  start = { id: p.id, dx: at.x - p.x, dy: at.y - p.y, sx: at.x, sy: at.y, moved: false };
  live.value = { ...p };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
}
function move(ev) {
  if (!start) return;
  const at = stage.value.toLocal(ev);
  if (Math.hypot(at.x - start.sx, at.y - start.sy) > 4) start.moved = true;
  live.value = { ...live.value, x: Math.max(20, Math.min(W - 20, at.x - start.dx)), y: Math.max(20, Math.min(H - 20, at.y - start.dy)) };
}
function stopListening() { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); }
function cancel() { stopListening(); start = null; live.value = null; }
function up() {
  stopListening();
  if (!start) return;
  const p = live.value, wasMoved = start.moved, id = start.id;
  start = null;
  live.value = null;
  if (!wasMoved) {
    const now = Date.now();
    if (lastTap.id === id && now - lastTap.at < 400) { turn(id); lastTap = { id: '', at: 0 }; } else lastTap = { id, at: now };
    return;
  }
  update(id, snap(p));
}
onUnmounted(stopListening);
function snap(p) {
  const mine = cornersOf(p);
  const others = [...solution.value.flatMap(cornersOf), ...s.pieces.filter((q) => q.id !== p.id).flatMap(cornersOf)];
  let best = null;
  for (const [x, y] of mine) for (const [ox, oy] of others) {
    const d = Math.hypot(ox - x, oy - y);
    if (d < 16 && (!best || d < best.d)) best = { d, dx: ox - x, dy: oy - y };
  }
  return best ? { x: p.x + best.dx, y: p.y + best.dy } : { x: p.x, y: p.y };
}
function turn(id = selected.value) { const p = s.pieces.find((q) => q.id === id); if (p) update(id, { r: (p.r + 45) % 360 }); }
function flip(id = selected.value) { const p = s.pieces.find((q) => q.id === id); if (p) update(id, { f: !p.f }); }
function nudge(id, dx, dy) { const p = s.pieces.find((q) => q.id === id); if (p) update(id, { x: p.x + dx, y: p.y + dy }); }
function onKey(ev, p) {
  selected.value = p.id;
  const step = ev.shiftKey ? 24 : 6;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[ev.key]) { ev.preventDefault(); nudge(p.id, ...moves[ev.key]); }
  else if (ev.key === 'r' || ev.key === 'R' || ev.key === 'Enter') { ev.preventDefault(); turn(p.id); }
  else if (ev.key === 'f' || ev.key === 'F') { ev.preventDefault(); flip(p.id); }
}

// Hint: put one piece exactly where it belongs (any piece of the right kind that isn't already used).
const same = (a, b) => cornersOf(a).every(([x, y]) => cornersOf(b).some(([u, v]) => Math.abs(u - x) < 3 && Math.abs(v - y) < 3));
function hint() {
  const sol = solution.value;
  const used = new Set();
  for (const spot of sol) { const hit = s.pieces.find((p) => !used.has(p.id) && KIND[p.id] === KIND[spot.id] && same({ ...p, id: spot.id }, spot)); if (hit) used.add(hit.id); }
  for (const spot of sol) {
    if (s.pieces.some((p) => used.has(p.id) && KIND[p.id] === KIND[spot.id] && same({ ...p, id: spot.id }, spot))) continue;
    const piece = s.pieces.find((p) => !used.has(p.id) && KIND[p.id] === KIND[spot.id]);
    if (!piece) continue;
    update(piece.id, { x: spot.x, y: spot.y, r: spot.r, f: spot.f });
    selected.value = piece.id;
    return;
  }
}
function choose(id) { Object.assign(s, { puzzle: id, pieces: home() }); selected.value = ''; }
function startAgain() { s.pieces = home(); selected.value = ''; }

// A puzzle is done when the pieces on the mat cover the silhouette and nothing sticks out (checked
// on a small drawing, so any way of filling the shape counts).
let checkTimer = null;
function check() {
  if (!puzzle.value || typeof document === 'undefined') { solvedNow.value = false; return; }
  const k = 0.25, w = W * k, h = H * k;
  const draw = (polys) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000';
    for (const poly of polys) { ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x * k, y * k) : ctx.moveTo(x * k, y * k))); ctx.closePath(); ctx.fill(); }
    return ctx.getImageData(0, 0, w, h).data;
  };
  const target = draw(solution.value.map(cornersOf));
  const mat = draw(s.pieces.map(cornersOf));
  let want = 0, covered = 0, extra = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < SPLIT * k; x++) {
    const i = (y * w + x) * 4 + 3, a = target[i] > 127, b = mat[i] > 127;
    if (a) { want++; if (b) covered++; } else if (b) extra++;
  }
  const ok = want > 0 && covered / want > 0.96 && extra / want < 0.04;
  if (ok && !solvedNow.value) {
    if (!s.solved.includes(puzzle.value.id)) s.solved = [...s.solved, puzzle.value.id];
    celebrate(root.value);
    playSound('chime', { volume: 0.6 });
  }
  solvedNow.value = ok;
}
watch(() => [s.puzzle, JSON.stringify(s.pieces)], () => { clearTimeout(checkTimer); checkTimer = setTimeout(check, 120); }, { immediate: true });
onUnmounted(() => clearTimeout(checkTimer));
const label = (p) => t('widgets.tangram.piece', { name: t('widgets.tangram.names.' + KIND[p.id]) });
</script>

<template>
  <div ref="root" class="tg">
    <div class="bar">
      <select :value="s.puzzle" class="w-input" :aria-label="t('widgets.tangram.puzzle')" @change="choose($event.target.value)">
        <option value="">{{ t('widgets.tangram.free') }}</option>
        <option v-for="p in PUZZLES" :key="p.id" :value="p.id">{{ s.solved.includes(p.id) ? '✓ ' : '' }}{{ t('widgets.tangram.puzzles.' + p.id) }}</option>
      </select>
      <button class="w-btn" :disabled="!selected" @click="turn()">↻ {{ t('widgets.tangram.turn') }}</button>
      <button class="w-btn" :disabled="!selected" @click="flip()">⇋ {{ t('widgets.tangram.flip') }}</button>
      <button v-if="puzzle" class="w-btn" :disabled="solvedNow" @click="hint">{{ t('widgets.tangram.hint') }}</button>
      <button class="w-btn" @click="startAgain">{{ t('widgets.tangram.startAgain') }}</button>
    </div>
    <div class="status" aria-live="polite">{{ solvedNow ? t('widgets.tangram.solved') : puzzle ? t('widgets.tangram.fill') : t('widgets.tangram.help') }}</div>
    <div class="stage">
      <FitStage ref="stage" :width="W" :height="H">
        <svg :width="W" :height="H" class="mat">
          <rect :width="SPLIT" :height="H" fill="#FCFCFA" />
          <rect :x="SPLIT" :width="W - SPLIT" :height="H" fill="#EEF0F4" />
          <line :x1="SPLIT" :x2="SPLIT" y1="0" :y2="H" stroke="#C4CAD6" stroke-width="2" stroke-dasharray="8 6" />
          <g v-if="puzzle" class="silhouette" :class="{ solved: solvedNow }">
            <polygon v-for="spot in solution" :key="'s' + spot.id" :points="pts(cornersOf(spot))" />
          </g>
          <g v-for="p in shown" :key="p.id" class="piece" :class="{ sel: selected === p.id, lifted: live && live.id === p.id }" role="button" tabindex="0" :aria-label="label(p)"
            @pointerdown="down($event, p)" @keydown="onKey($event, p)" @focus="selected = p.id">
            <polygon :points="pts(cornersOf(p))" :fill="COLOURS[p.id]" />
          </g>
        </svg>
      </FitStage>
    </div>
  </div>
</template>

<style scoped>
.tg { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); min-height: 2em; padding: .25em .55em; }
.status { flex: none; font: 700 clamp(10px, 3.2cqmin, 19px)/1.2 var(--font); color: var(--ink); }
.stage { flex: 1 1 0; min-height: 0; border: 1px solid var(--line); border-radius: 1.2cqmin; overflow: hidden; }
.mat { position: absolute; left: 0; top: 0; }
.silhouette polygon { fill: #3C424B; stroke: #3C424B; stroke-width: 1.5; stroke-linejoin: round; }
.silhouette.solved polygon { fill: #12A05A; stroke: #12A05A; }
.piece { cursor: grab; outline: none; touch-action: none; }
.piece polygon { stroke: rgba(0, 0, 0, .55); stroke-width: 2; stroke-linejoin: round; }
.piece.sel polygon { stroke: #131722; stroke-width: 4; }
.piece:focus-visible polygon { stroke: #F2B705; stroke-width: 5; }
.piece.lifted { filter: drop-shadow(0 6px 10px rgba(0, 0, 0, .3)); cursor: grabbing; }
</style>
