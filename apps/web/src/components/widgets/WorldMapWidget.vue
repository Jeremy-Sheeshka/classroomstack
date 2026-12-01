<script setup>
// World map: the continents and the oceans (drawn from Natural Earth, public domain). Explore: tap a
// continent or the water to see its name. Colour: fill the continents. Quiz: find a continent or an
// ocean, each once a round. A tap on the water means the nearest ocean.
import { ref, shallowRef, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { nextTarget, nearestOcean } from '../../kit/data/mapquiz.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { mode: 'explore', names: true, fills: {}, colour: '#E13A8A', kind: 'continents', target: null, asked: [], right: 0 });
const map = shallowRef(null);
import('../../kit/data/maps/world.js').then((m) => { map.value = m.WORLD; });

const CONTINENTS = ['na', 'sa', 'eu', 'af', 'as', 'oc', 'an'];
const OCEANS = ['pacific', 'atlantic', 'indian', 'arctic', 'southern'];
const COLOURS = ['#E13A8A', '#2B5CE6', '#12A05A', '#E0A106', '#E8611B', '#8A3FE0'];
const BASE = { na: '#E8E1FB', sa: '#D8ECFA', eu: '#FBDDE6', af: '#D9F3E4', as: '#FCF1D2', oc: '#FFE3D6', an: '#EEF2F5' };
const nameOf = (id) => (OCEANS.includes(id) ? t('widgets.maps.oceans.' + id) : t('widgets.maps.world.' + id));
const oceanLabels = computed(() => (map.value ? map.value.oceans : []));

const svg = ref(null);
const picked = ref(null);
const feedback = ref(null);
function pointIn(e) {
  const el = svg.value;
  const p = el.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  const m = el.getScreenCTM();
  const q = m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  return [q.x, q.y];
}
function tapContinent(id) {
  if (s.mode === 'colour') { s.fills = { ...s.fills, [id]: s.colour === 'none' ? undefined : s.colour }; return; }
  if (s.mode === 'quiz') { answer(id); return; }
  picked.value = id;
}
function tapWater(e) {
  if (s.mode === 'colour') return;
  const id = nearestOcean(map.value.oceans, pointIn(e));
  if (s.mode === 'quiz') answer(id); else picked.value = id;
}
// ---- the quiz
const pool = computed(() => (s.kind === 'oceans' ? OCEANS : s.kind === 'both' ? [...CONTINENTS, ...OCEANS] : CONTINENTS));
function start() { s.asked = []; s.right = 0; s.target = nextTarget(pool.value, []); feedback.value = null; }
let firstTry = true;
function answer(id) {
  if (!s.target) return;
  if (id === s.target) {
    if (firstTry) s.right += 1;
    feedback.value = { id, ok: true };
    playSound('chime', { volume: 0.5 });
    const asked = [...s.asked, s.target];
    s.asked = asked;
    firstTry = true;
    setTimeout(() => { s.target = nextTarget(pool.value, asked); feedback.value = null; }, 900);
  } else {
    firstTry = false;
    feedback.value = { id, ok: false };
    playSound('pop', { volume: 0.4 });
  }
}
function setMode(m) { s.mode = m; picked.value = null; feedback.value = null; if (m === 'quiz' && !s.target) start(); }
const cls = (id) => ({ picked: picked.value === id && s.mode === 'explore', right: feedback.value && feedback.value.ok && feedback.value.id === id, wrong: feedback.value && !feedback.value.ok && feedback.value.id === id });
const oceanState = (id) => (feedback.value && feedback.value.id === id ? (feedback.value.ok ? 'right' : 'wrong') : picked.value === id && s.mode === 'explore' ? 'picked' : '');
</script>

<template>
  <div class="wm">
    <div class="w-row bar" role="radiogroup" :aria-label="t('widgets.maps.mode')">
      <button v-for="m in ['explore', 'colour', 'quiz']" :key="m" class="w-btn" role="radio" :aria-checked="s.mode === m" :class="{ primary: s.mode === m }" @click="setMode(m)">{{ t('widgets.maps.' + m) }}</button>
      <label class="w-muted"><input v-model="s.names" type="checkbox" /> {{ t('widgets.maps.names') }}</label>
    </div>
    <div class="info" role="status">
      <template v-if="s.mode === 'explore'">{{ picked ? nameOf(picked) : t('widgets.maps.tapWorld') }}</template>
      <template v-else-if="s.mode === 'colour'">
        <span class="swatches">
          <button v-for="c in COLOURS" :key="c" class="sw" :style="{ background: c }" :aria-pressed="s.colour === c" :aria-label="t('widgets.maps.useColour', { c })" @click="s.colour = c"></button>
          <button class="sw eraser" :aria-pressed="s.colour === 'none'" :aria-label="t('widgets.maps.eraser')" @click="s.colour = 'none'">⌫</button>
          <button class="w-btn" @click="s.fills = {}">{{ t('widgets.maps.clear') }}</button>
        </span>
      </template>
      <template v-else>
        <span v-if="s.target" class="q">{{ t('widgets.maps.find', { name: nameOf(s.target) }) }}</span>
        <span v-else class="q">{{ t('widgets.maps.allDone', { right: s.right, asked: s.asked.length }) }}</span>
        <span class="w-muted">{{ t('widgets.maps.score', { right: s.right, asked: s.asked.length }) }}</span>
        <select v-model="s.kind" class="w-input" :aria-label="t('widgets.maps.kind')" @change="start">
          <option value="continents">{{ t('widgets.maps.kindContinents') }}</option><option value="oceans">{{ t('widgets.maps.kindOceans') }}</option><option value="both">{{ t('widgets.maps.kindBoth') }}</option>
        </select>
        <button class="w-btn" @click="start">{{ t('widgets.maps.again') }}</button>
      </template>
    </div>
    <svg v-if="map" ref="svg" class="map" :viewBox="`0 0 ${map.width} ${map.height}`" role="group" :aria-label="t('widgets.maps.worldMap')">
      <path :d="map.outline" class="water" role="button" :aria-label="t('widgets.maps.water')" @click="tapWater" />
      <path v-for="c in map.continents" :key="c.id" :d="c.path" class="land" :class="cls(c.id)" :style="{ fill: s.fills[c.id] || BASE[c.id], stroke: s.fills[c.id] || BASE[c.id] }" role="button" tabindex="0" :aria-label="s.mode === 'quiz' ? t('widgets.maps.region', { n: CONTINENTS.indexOf(c.id) + 1 }) : nameOf(c.id)" @click="tapContinent(c.id)" @keydown.enter.prevent="tapContinent(c.id)" />
      <g v-if="s.names && s.mode !== 'quiz'" aria-hidden="true">
        <text v-for="c in map.continents" :key="'l' + c.id" :x="c.label[0]" :y="c.label[1]" class="label">{{ nameOf(c.id) }}</text>
        <text v-for="(o, i) in oceanLabels" :key="'o' + i" :x="o.at[0]" :y="o.at[1]" class="ocean" :class="oceanState(o.id)">{{ nameOf(o.id) }}</text>
      </g>
      <g v-else-if="s.mode === 'quiz'" aria-hidden="true">
        <circle v-for="(o, i) in oceanLabels" v-show="oceanState(o.id)" :key="'m' + i" :cx="o.at[0]" :cy="o.at[1]" r="16" class="ocean-mark" :class="oceanState(o.id)" />
      </g>
    </svg>
    <div v-else class="w-muted loading">…</div>
  </div>
</template>

<style scoped>
.wm { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.bar { justify-content: flex-start; flex: none; }
.bar label { display: inline-flex; align-items: center; gap: .3em; }
.info { flex: none; min-height: 2.2em; display: flex; flex-wrap: wrap; align-items: center; gap: 2cqmin; font: 700 clamp(11px, 4cqmin, 26px)/1.2 var(--font-head); }
.q { color: var(--signal-ink); }
.swatches { display: inline-flex; flex-wrap: wrap; gap: 1cqmin; align-items: center; }
.sw { width: 1.6em; height: 1.6em; border-radius: 50%; border: 2px solid var(--surface); box-shadow: 0 0 0 1px var(--line-strong); }
.sw[aria-pressed='true'] { box-shadow: 0 0 0 3px var(--ink); }
.eraser { background: var(--surface); font-size: .8em; }
.map { flex: 1; min-height: 0; width: 100%; }
.water { fill: #D6EBF7; stroke: #6b7c8a; stroke-width: 1; cursor: pointer; }
.land { stroke-width: .8; cursor: pointer; transition: fill .2s; }
.land:hover, .land:focus-visible { filter: brightness(.94); outline: none; }
.land.picked { stroke: var(--signal) !important; stroke-width: 2.5; }
.land.right { fill: var(--green) !important; }
.land.wrong { fill: var(--red-soft) !important; stroke: var(--red) !important; stroke-width: 2; }
.label { font: 800 20px var(--font-head); fill: #1d232a; text-anchor: middle; paint-order: stroke; stroke: rgba(255,255,255,.85); stroke-width: 4px; pointer-events: none; }
.ocean { font: italic 600 15px var(--font); fill: #2c5a78; text-anchor: middle; pointer-events: none; }
.ocean.picked { fill: var(--signal-ink); font-weight: 800; }
.ocean-mark { fill: none; stroke-width: 4; pointer-events: none; }
.ocean-mark.right { stroke: var(--green); }
.ocean-mark.wrong { stroke: var(--red); }
.loading { flex: 1; display: grid; place-items: center; }
</style>
