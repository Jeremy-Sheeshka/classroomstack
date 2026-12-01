<script setup>
// Rhythm builder: tap or drag note values (ta, ti-ti, ta-a, rests, tika-tika...) into bars of 2, 3 or 4
// beats, then play the rhythm back with a woodblock, a count-in and a moving highlight. Random fills
// the bars at a level; syllables or counting go under the notes. The notes are our own drawing.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { NOTES, LEVELS, barBeats, fits, randomBar, labelsFor, schedule } from '../../kit/data/rhythm.js';
import { audioContext } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { beats: 4, bars: 2, notes: [['q', 'q', 'e2', 'q'], ['e2', 'e2', 'h']], tempo: 90, level: 1, labels: 'syllables', loop: false });

const U = 64; // drawing units per beat
const bars = computed(() => Array.from({ length: s.bars }, (_, i) => (s.notes[i] || []).filter((id) => NOTES[id])));
const palette = computed(() => LEVELS[Math.max(0, Math.min(3, s.level - 1))].filter((id) => NOTES[id].beats <= s.beats));
const nameOf = (id) => NOTES[id].syllables.join(' ');
const message = ref('');

// ---- drawing one note value at x (its start), as noteheads, stems, beams, flags, dots or a rest
function glyph(id, x) {
  const n = NOTES[id];
  const hollow = id === 'h' || id === 'w' || id === 'dh';
  const heads = n.onsets.map((o) => ({ cx: x + 18 + o * U, hollow }));
  const stems = id === 'w' ? [] : heads.map((h) => ({ x: h.cx + 7 }));
  const beams = [];
  const flags = [];
  const sx = (i) => stems[i] && stems[i].x;
  if (id === 'e2') beams.push({ x1: sx(0), x2: sx(1), y: 16 });
  if (id === 's4') beams.push({ x1: sx(0), x2: sx(3), y: 16 }, { x1: sx(0), x2: sx(3), y: 27 });
  if (id === 'es') beams.push({ x1: sx(0), x2: sx(2), y: 16 }, { x1: sx(1), x2: sx(2), y: 27 });
  if (id === 'se') beams.push({ x1: sx(0), x2: sx(2), y: 16 }, { x1: sx(0), x2: sx(1), y: 27 });
  if (id === 'syn') flags.push({ x: sx(0) }, { x: sx(2) });
  const rest = id === 'qr' ? 'q' : id === 'hr' ? 'h' : null;
  return { heads, stems, beams, flags, dot: id === 'dh' ? heads[0].cx + 15 : null, rest, restX: x + 18 + (n.beats - 1) * U * 0.5, width: n.beats * U };
}
const drawn = computed(() => bars.value.map((bar) => {
  let at = 0;
  const labels = labelsFor(bar, s.labels);
  return bar.map((id, i) => { const g = { id, i, x: 8 + at * U, ...glyph(id, 8 + at * U), labels: labels[i] }; at += NOTES[id].beats; return g; });
}));
const barWidth = computed(() => s.beats * U + 16);

// ---- adding and taking out notes (tap the palette, or drag a note onto a bar; tap a note to take it out)
const chosenBar = ref(0);
function add(id, barIndex = null) {
  const order = barIndex == null ? [chosenBar.value, ...bars.value.keys()] : [barIndex];
  const target = order.find((b) => b < s.bars && fits(bars.value[b] || [], id, s.beats));
  if (target === undefined) { message.value = t('widgets.rhythmBuilder.full'); setTimeout(() => { message.value = ''; }, 2500); return; }
  const next = bars.value.map((b) => [...b]);
  next[target].push(id);
  s.notes = next;
  chosenBar.value = target;
}
function takeOut(b, i) { const next = bars.value.map((x) => [...x]); next[b].splice(i, 1); s.notes = next; chosenBar.value = b; }
function clear() { s.notes = bars.value.map(() => []); chosenBar.value = 0; }
function random() { s.notes = bars.value.map(() => randomBar(s.level, s.beats)); }
let drag = null;
function down(e, id) { drag = { id, x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture?.(e.pointerId); }
function move(e) { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.moved = true; }
function up(e) {
  const d = drag;
  drag = null;
  if (!d) return;
  if (!d.moved) { add(d.id); return; }
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const zone = el && el.closest('[data-bar]');
  if (zone) add(d.id, Number(zone.dataset.bar));
}
function setBeats(b) { s.beats = b; s.notes = bars.value.map((bar) => { const out = []; for (const id of bar) if (fits(out, id, b)) out.push(id); return out; }); }
function setBars(n) { s.bars = n; s.notes = Array.from({ length: n }, (_, i) => bars.value[i] || []); chosenBar.value = Math.min(chosenBar.value, n - 1); }

// ---- playing it: a bar of clicks to count in, then each sound with a woodblock
const playing = ref(false);
const now = ref(null); // { bar, note } sounding now
let timers = [];
function woodblock(ac, at, accent, count = false) {
  for (const [f, g] of [[count ? 1000 : accent ? 1900 : 1500, accent ? 0.5 : 0.35], [count ? 700 : 1200, 0.12]]) {
    const o = ac.createOscillator(), gain = ac.createGain();
    o.frequency.setValueAtTime(f, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(g, at + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
    o.connect(gain).connect(ac.destination);
    o.start(at);
    o.stop(at + 0.1);
  }
}
function play(countIn = true) {
  const ac = audioContext();
  if (!ac) return;
  stop();
  playing.value = true;
  const spb = 60 / Math.max(40, Math.min(200, s.tempo));
  const start = ac.currentTime + 0.12 + (countIn ? s.beats * spb : 0);
  if (countIn) for (let b = 0; b < s.beats; b++) woodblock(ac, start - (s.beats - b) * spb, b === 0, true);
  const sounds = schedule(bars.value, s.beats);
  for (const x of sounds) {
    const at = start + x.at * spb;
    woodblock(ac, at, x.accent);
    timers.push(setTimeout(() => { now.value = { bar: x.bar, note: x.note }; }, Math.max(0, (at - ac.currentTime) * 1000)));
  }
  const end = start + s.bars * s.beats * spb;
  timers.push(setTimeout(() => { now.value = null; if (s.loop && playing.value) play(false); else playing.value = false; }, Math.max(0, (end - ac.currentTime) * 1000)));
}
function stop() { timers.forEach(clearTimeout); timers = []; playing.value = false; now.value = null; }
onUnmounted(stop);
const isNow = (b, i) => now.value && now.value.bar === b && now.value.note === i;
</script>

<template>
  <div class="rb" @pointermove="move" @pointerup="up" @pointercancel="drag = null">
    <div class="palette" role="group" :aria-label="t('widgets.rhythmBuilder.notes')">
      <button v-for="id in palette" :key="id" class="pal" :aria-label="t('widgets.rhythmBuilder.add', { name: nameOf(id) })" @pointerdown="down($event, id)" @keydown.enter.prevent="add(id)" @keydown.space.prevent="add(id)">
        <svg :viewBox="`0 0 ${glyph(id, 0).width + 4} 70`" aria-hidden="true">
          <line x1="0" :x2="glyph(id, 0).width + 4" y1="60" y2="60" class="staff" />
          <template v-for="(g, k) in [glyph(id, 0)]" :key="k">
            <ellipse v-for="(h, j) in g.heads" :key="'h' + j" :cx="h.cx" cy="60" rx="8" ry="6" :class="h.hollow ? 'head hollow' : 'head'" :transform="`rotate(-20 ${h.cx} 60)`" />
            <line v-for="(st, j) in g.stems" :key="'s' + j" :x1="st.x" :x2="st.x" y1="58" y2="16" class="stem" />
            <rect v-for="(bm, j) in g.beams" :key="'b' + j" :x="bm.x1 - 1" :y="bm.y" :width="bm.x2 - bm.x1 + 2" height="6" class="beam" />
            <path v-for="(f, j) in g.flags" :key="'f' + j" :d="`M${f.x} 16 q 12 9 7 24`" class="flag" />
            <circle v-if="g.dot" :cx="g.dot" cy="56" r="3" class="beam" />
            <path v-if="g.rest === 'q'" :d="`M${g.restX - 4} 34 l 8 9 l -7 6 l 8 9 q -10 -4 -7 7`" class="rest" />
            <rect v-if="g.rest === 'h'" :x="g.restX - 10" y="52" width="20" height="8" class="beam" />
          </template>
        </svg>
        <span>{{ nameOf(id) }}</span>
      </button>
    </div>
    <p class="hint w-muted" role="status">{{ message || t('widgets.rhythmBuilder.hint') }}</p>
    <div class="bars">
      <div v-for="(bar, b) in drawn" :key="b" class="bar" :class="{ chosen: chosenBar === b }" :data-bar="b" @click.self="chosenBar = b">
        <svg :viewBox="`0 0 ${barWidth} 96`" class="bar-svg" role="group" :aria-label="t('widgets.rhythmBuilder.bar', { n: b + 1, beats: barBeats(bars[b]), total: s.beats })">
          <rect x="0" y="0" :width="barWidth" height="96" class="bar-bg" @click="chosenBar = b" />
          <line v-for="k in s.beats - 1" :key="'g' + k" :x1="8 + k * U" :x2="8 + k * U" y1="30" y2="66" class="grid" />
          <line x1="0" :x2="barWidth" y1="60" y2="60" class="staff" />
          <g v-for="g in bar" :key="g.i" class="note" :class="{ now: isNow(b, g.i) }" role="button" tabindex="0" :aria-label="t('widgets.rhythmBuilder.takeOut', { name: nameOf(g.id) })" @click.stop="takeOut(b, g.i)" @keydown.enter.prevent="takeOut(b, g.i)">
            <rect :x="g.x" y="4" :width="g.width" height="90" class="hit" />
            <ellipse v-for="(h, j) in g.heads" :key="'h' + j" :cx="h.cx" cy="60" rx="8" ry="6" :class="h.hollow ? 'head hollow' : 'head'" :transform="`rotate(-20 ${h.cx} 60)`" />
            <line v-for="(st, j) in g.stems" :key="'s' + j" :x1="st.x" :x2="st.x" y1="58" y2="16" class="stem" />
            <rect v-for="(bm, j) in g.beams" :key="'b' + j" :x="bm.x1 - 1" :y="bm.y" :width="bm.x2 - bm.x1 + 2" height="6" class="beam" />
            <path v-for="(f, j) in g.flags" :key="'f' + j" :d="`M${f.x} 16 q 12 9 7 24`" class="flag" />
            <circle v-if="g.dot" :cx="g.dot" cy="56" r="3" class="beam" />
            <path v-if="g.rest === 'q'" :d="`M${g.restX - 4} 34 l 8 9 l -7 6 l 8 9 q -10 -4 -7 7`" class="rest" />
            <rect v-if="g.rest === 'h'" :x="g.restX - 10" y="52" width="20" height="8" class="beam" />
            <text v-for="(l, j) in g.labels" :key="'l' + j" :x="(g.heads[j] ? g.heads[j].cx : g.restX)" y="88" class="label">{{ l }}</text>
          </g>
        </svg>
      </div>
    </div>
    <div class="w-row controls">
      <button v-if="!playing" class="w-btn primary" @click="play()">▶ {{ t('widgets.rhythmBuilder.play') }}</button>
      <button v-else class="w-btn primary" @click="stop">■ {{ t('widgets.rhythmBuilder.stop') }}</button>
      <button class="w-btn" @click="random">🎲 {{ t('widgets.rhythmBuilder.random') }}</button>
      <button class="w-btn" @click="clear">{{ t('widgets.rhythmBuilder.clear') }}</button>
      <label class="w-muted">{{ t('widgets.rhythmBuilder.level') }}
        <select v-model.number="s.level" class="w-input"><option v-for="l in 4" :key="l" :value="l">{{ l }}</option></select>
      </label>
      <label class="w-muted">{{ t('widgets.rhythmBuilder.time') }}
        <select class="w-input" :value="s.beats" @change="setBeats(Number($event.target.value))"><option v-for="b in [2, 3, 4]" :key="b" :value="b">{{ b }}/4</option></select>
      </label>
      <label class="w-muted">{{ t('widgets.rhythmBuilder.bars') }}
        <select class="w-input" :value="s.bars" @change="setBars(Number($event.target.value))"><option v-for="n in 4" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <label class="w-muted">{{ t('widgets.rhythmBuilder.under') }}
        <select v-model="s.labels" class="w-input">
          <option value="syllables">{{ t('widgets.rhythmBuilder.syllables') }}</option>
          <option value="counting">{{ t('widgets.rhythmBuilder.counting') }}</option>
          <option value="none">{{ t('widgets.rhythmBuilder.nothing') }}</option>
        </select>
      </label>
      <label class="w-muted tempo">♩ = {{ s.tempo }} <input v-model.number="s.tempo" type="range" min="50" max="160" step="5" :aria-label="t('widgets.rhythmBuilder.tempo')" /></label>
      <button class="w-btn" :aria-pressed="s.loop" @click="s.loop = !s.loop">↻ {{ t('widgets.media.loop') }}</button>
    </div>
  </div>
</template>

<style scoped>
.rb { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; padding: 3cqmin; }
.palette { display: flex; flex-wrap: wrap; gap: 1.2cqmin; }
.pal { display: flex; flex-direction: column; align-items: center; gap: .1em; padding: .3em .5em; border-radius: 1.5cqmin; border: 1px solid var(--line-strong); background: var(--surface); font: 700 clamp(9px, 3cqmin, 16px)/1 var(--font); color: var(--ink); touch-action: none; }
.pal:hover { background: var(--cloud); }
.pal svg { height: clamp(26px, 9cqmin, 60px); width: auto; }
.hint { font-size: clamp(9px, 3cqmin, 16px); }
.bars { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 1.5cqmin; align-content: center; }
.bar { border: 2px solid var(--line-strong); border-radius: 2cqmin; background: var(--surface); padding: .5cqmin; }
.bar.chosen { border-color: var(--signal); }
.bar-svg { width: 100%; height: auto; display: block; }
.bar-bg { fill: transparent; }
.staff { stroke: var(--ink); stroke-width: 1.5; }
.grid { stroke: var(--line-strong); stroke-width: 1; stroke-dasharray: 3 4; }
.head { fill: var(--ink); }
.head.hollow { fill: var(--surface); stroke: var(--ink); stroke-width: 2.5; }
.stem { stroke: var(--ink); stroke-width: 2.4; }
.beam { fill: var(--ink); }
.flag, .rest { fill: none; stroke: var(--ink); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.hit { fill: transparent; }
.note { cursor: pointer; }
.note:hover .hit, .note:focus-visible .hit { fill: var(--red-soft); }
.note.now .head, .note.now .beam { fill: var(--signal); }
.note.now .stem, .note.now .flag, .note.now .rest { stroke: var(--signal); }
.note.now .head.hollow { fill: var(--signal-soft); stroke: var(--signal); }
.label { font: 700 13px var(--font); text-anchor: middle; fill: var(--muted); }
.controls { flex: none; justify-content: flex-start; gap: 1.5cqmin; }
.controls label { display: inline-flex; align-items: center; gap: .3em; }
.tempo input { width: 16cqw; }
</style>
