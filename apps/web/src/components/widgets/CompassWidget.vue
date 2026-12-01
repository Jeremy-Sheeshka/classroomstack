<script setup>
// Compass rose: north, south, east and west, and the points between. Explore: tap a direction and the
// needle swings to it. Quiz: tap the direction asked for. Four or eight points.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { DIRECTIONS, nextTarget } from '../../kit/data/mapquiz.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { points: 8, mode: 'explore', needle: 0, target: null, asked: [], right: 0 });
const dirs = computed(() => DIRECTIONS.filter((d) => s.points === 8 || d.main));
const full = (id) => t('widgets.maps.compass.' + id);
const short = (id) => t('widgets.maps.compassShort.' + id);
const at = (angle, r) => { const a = ((angle - 90) * Math.PI) / 180; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; };
const star = (angle, long) => {
  const tip = at(angle, long ? 150 : 100), l = at(angle - 90, 18), r = at(angle + 90, 18);
  return `M${tip[0]} ${tip[1]} L${l[0]} ${l[1]} L200 200 Z M${tip[0]} ${tip[1]} L${r[0]} ${r[1]} L200 200 Z`;
};
const said = ref('');
const feedback = ref(null);
let firstTry = true;
function tap(d) {
  s.needle = d.angle;
  if (s.mode === 'explore') { said.value = full(d.id); return; }
  if (!s.target) return;
  if (d.id === s.target) {
    if (firstTry) s.right += 1;
    feedback.value = { id: d.id, ok: true };
    playSound('chime', { volume: 0.5 });
    const asked = [...s.asked, s.target];
    s.asked = asked;
    firstTry = true;
    setTimeout(() => { s.target = nextTarget(dirs.value.map((x) => x.id), asked); feedback.value = null; }, 800);
  } else {
    firstTry = false;
    feedback.value = { id: d.id, ok: false };
    playSound('pop', { volume: 0.4 });
  }
}
function start() { s.asked = []; s.right = 0; s.target = nextTarget(dirs.value.map((x) => x.id), []); feedback.value = null; }
function setMode(m) { s.mode = m; said.value = ''; feedback.value = null; if (m === 'quiz') start(); }
function setPoints(n) { s.points = n; if (s.mode === 'quiz') start(); }
</script>

<template>
  <div class="cp">
    <div class="w-row bar">
      <button v-for="m in ['explore', 'quiz']" :key="m" class="w-btn" :aria-pressed="s.mode === m" :class="{ primary: s.mode === m }" @click="setMode(m)">{{ t('widgets.maps.' + m) }}</button>
      <label class="w-muted">{{ t('widgets.maps.points') }}
        <select class="w-input" :value="s.points" @change="setPoints(Number($event.target.value))"><option :value="4">4</option><option :value="8">8</option></select>
      </label>
    </div>
    <div class="info" role="status">
      <template v-if="s.mode === 'explore'">{{ said || t('widgets.maps.tapDirection') }}</template>
      <template v-else>
        <span v-if="s.target" class="q">{{ t('widgets.maps.pointTo', { dir: full(s.target) }) }}</span>
        <span v-else class="q">{{ t('widgets.maps.allDone', { right: s.right, asked: s.asked.length }) }}</span>
        <span class="w-muted">{{ t('widgets.maps.score', { right: s.right, asked: s.asked.length }) }}</span>
        <button class="w-btn" @click="start">{{ t('widgets.maps.again') }}</button>
      </template>
    </div>
    <svg class="rose" viewBox="-6 -6 412 412" role="group" :aria-label="t('widgets.maps.compassRose')">
      <circle cx="200" cy="200" r="172" class="ring" />
      <circle cx="200" cy="200" r="122" class="ring thin" />
      <path v-for="d in DIRECTIONS.filter((x) => !x.main)" :key="'s' + d.id" :d="star(d.angle, false)" class="point small" />
      <path v-for="d in DIRECTIONS.filter((x) => x.main)" :key="'m' + d.id" :d="star(d.angle, true)" class="point" />
      <g class="needle" :style="{ transform: `rotate(${s.needle}deg)` }" aria-hidden="true">
        <path d="M200 70 L210 200 L190 200 Z" class="needle-n" />
        <path d="M200 330 L210 200 L190 200 Z" class="needle-s" />
        <circle cx="200" cy="200" r="9" class="hub" />
      </g>
      <g v-for="d in dirs" :key="d.id" class="dir" :class="{ right: feedback && feedback.ok && feedback.id === d.id, wrong: feedback && !feedback.ok && feedback.id === d.id }" role="button" tabindex="0" :aria-label="s.mode === 'quiz' ? short(d.id) : full(d.id)" @click="tap(d)" @keydown.enter.prevent="tap(d)">
        <circle :cx="at(d.angle, d.main ? 178 : 150)[0]" :cy="at(d.angle, d.main ? 178 : 150)[1]" :r="d.main ? 24 : 20" class="dir-bg" />
        <text :x="at(d.angle, d.main ? 178 : 150)[0]" :y="at(d.angle, d.main ? 178 : 150)[1] + (d.main ? 9 : 7)" :class="d.main ? 'dir-t' : 'dir-t small'">{{ short(d.id) }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.cp { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.bar { justify-content: flex-start; flex: none; }
.bar label { display: inline-flex; align-items: center; gap: .3em; }
.info { flex: none; min-height: 2.2em; display: flex; flex-wrap: wrap; align-items: center; gap: 2cqmin; font: 700 clamp(11px, 4.4cqmin, 28px)/1.2 var(--font-head); text-transform: none; }
.q { color: var(--signal-ink); }
.rose { flex: 1; min-height: 0; width: 100%; }
.ring { fill: #F7F3EA; stroke: #3d4650; stroke-width: 2; }
.ring.thin { fill: none; stroke-width: 1; stroke-dasharray: 4 5; }
.point { fill: #2B5CE6; stroke: #1d232a; stroke-width: 1.5; }
.point.small { fill: #E3DBFB; }
.needle { transform-origin: 200px 200px; transition: transform .6s cubic-bezier(.3, 1.4, .5, 1); }
@media (prefers-reduced-motion: reduce) { .needle { transition: none; } }
.needle-n { fill: #E23B2E; stroke: #1d232a; stroke-width: 1; }
.needle-s { fill: #fff; stroke: #1d232a; stroke-width: 1; }
.hub { fill: #1d232a; }
.dir { cursor: pointer; }
.dir-bg { fill: #fff; stroke: #3d4650; stroke-width: 2; }
.dir:hover .dir-bg, .dir:focus-visible .dir-bg { fill: var(--signal-soft); stroke: var(--signal); }
.dir:focus-visible { outline: none; }
.dir.right .dir-bg { fill: var(--green); }
.dir.wrong .dir-bg { fill: var(--red-soft); stroke: var(--red); }
.dir-t { font: 800 26px var(--font-head); text-anchor: middle; fill: #1d232a; pointer-events: none; }
.dir-t.small { font-size: 18px; }
</style>
