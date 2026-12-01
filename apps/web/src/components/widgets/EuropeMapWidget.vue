<script setup>
// Map of Europe: its countries (drawn from Natural Earth, public domain, with the borders Canada
// recognises). Explore: tap a country to see its name and capital. Colour: tap to fill with a colour.
// Quiz: find a country by its name or by its capital, each once a round. Names (or two-letter codes
// where a name doesn't fit), capitals and the seas can be shown. The smallest countries are dots, so
// they can be tapped too.
import { ref, shallowRef, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { nextTarget } from '../../kit/data/mapquiz.js';
import { placeLabels } from '../../kit/data/mapLabels.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { mode: 'explore', names: 'full', capitals: false, seas: true, fills: {}, colour: '#E13A8A', kind: 'names', target: null, asked: [], right: 0 });
const map = shallowRef(null);
import('../../kit/data/maps/europe.js').then((m) => { map.value = m.EUROPE; });

// the quiz asks for the countries big enough to find (not the dots)
const quizIds = computed(() => (map.value ? map.value.regions.filter((r) => !r.dot).map((r) => r.id) : []));
const COLOURS = ['#E13A8A', '#2B5CE6', '#12A05A', '#E0A106', '#E8611B', '#8A3FE0'];
const name = (id) => t('widgets.maps.eu.' + id);
const capital = (id) => t('widgets.maps.euCapitals.' + id);
const labels = computed(() => (map.value && s.names !== 'none' && s.mode !== 'quiz' ? placeLabels(map.value.regions, (r) => (s.names === 'short' ? r.id : name(r.id))) : new Map()));
const firstLineY = (r, l) => r.label[1] - ((l.lines.length - 1) * l.size * 1.05) / 2;

const picked = ref(null);
const feedback = ref(null); // { id, ok }
function tap(id) {
  if (s.mode === 'colour') { s.fills = { ...s.fills, [id]: s.colour === 'none' ? undefined : s.colour }; return; }
  if (s.mode === 'quiz') { answer(id); return; }
  picked.value = id;
}
// ---- the quiz
const question = computed(() => {
  if (!s.target) return '';
  return s.kind === 'capitals' ? t('widgets.maps.findCapital', { city: capital(s.target) }) : t('widgets.maps.find', { name: name(s.target) });
});
function start() { s.asked = []; s.right = 0; s.target = nextTarget(quizIds.value, []); feedback.value = null; }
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
    setTimeout(() => { s.target = nextTarget(quizIds.value, asked); feedback.value = null; }, 900);
  } else {
    firstTry = false;
    feedback.value = { id, ok: false };
    playSound('pop', { volume: 0.4 });
  }
}
function setMode(m) { s.mode = m; picked.value = null; feedback.value = null; if (m === 'quiz' && !s.target) start(); }
const regionClass = (id) => ({ picked: picked.value === id && s.mode === 'explore', right: feedback.value && feedback.value.ok && feedback.value.id === id, wrong: feedback.value && !feedback.value.ok && feedback.value.id === id });
const fillOf = (id, i) => s.fills[id] || ['#FFE3D6', '#D9F3E4', '#E8E1FB', '#FCF1D2', '#D8ECFA', '#FBDDE6', '#E3F4D6'][i % 7];
const regionLabel = (r, i) => (s.mode === 'quiz' ? t('widgets.maps.region', { n: i + 1 }) : name(r.id));
</script>

<template>
  <div class="em">
    <div class="w-row bar" role="radiogroup" :aria-label="t('widgets.maps.mode')">
      <button v-for="m in ['explore', 'colour', 'quiz']" :key="m" class="w-btn" role="radio" :aria-checked="s.mode === m" :class="{ primary: s.mode === m }" @click="setMode(m)">{{ t('widgets.maps.' + m) }}</button>
      <label class="w-muted">{{ t('widgets.maps.names') }}
        <select v-model="s.names" class="w-input"><option value="full">{{ t('widgets.maps.full') }}</option><option value="short">{{ t('widgets.maps.short') }}</option><option value="none">{{ t('widgets.maps.none') }}</option></select>
      </label>
      <label class="w-muted"><input v-model="s.capitals" type="checkbox" /> {{ t('widgets.maps.capitalsLabel') }}</label>
      <label class="w-muted"><input v-model="s.seas" type="checkbox" /> {{ t('widgets.maps.seasLabel') }}</label>
    </div>
    <div class="info" role="status">
      <template v-if="s.mode === 'explore'">{{ picked ? name(picked) + ' · ' + t('widgets.maps.capitalOf', { city: capital(picked) }) : t('widgets.maps.tapCountry') }}</template>
      <template v-else-if="s.mode === 'colour'">
        <span class="swatches">
          <button v-for="c in COLOURS" :key="c" class="sw" :style="{ background: c }" :aria-pressed="s.colour === c" :aria-label="t('widgets.maps.useColour', { c })" @click="s.colour = c"></button>
          <button class="sw eraser" :aria-pressed="s.colour === 'none'" :aria-label="t('widgets.maps.eraser')" @click="s.colour = 'none'">⌫</button>
          <button class="w-btn" @click="s.fills = {}">{{ t('widgets.maps.clear') }}</button>
        </span>
      </template>
      <template v-else>
        <span v-if="s.target" class="q">{{ question }}</span>
        <span v-else class="q">{{ t('widgets.maps.allDone', { right: s.right, asked: s.asked.length }) }}</span>
        <span class="w-muted">{{ t('widgets.maps.score', { right: s.right, asked: s.asked.length }) }}</span>
        <select v-model="s.kind" class="w-input" :aria-label="t('widgets.maps.kind')" @change="start"><option value="names">{{ t('widgets.maps.kindNames') }}</option><option value="capitals">{{ t('widgets.maps.kindCapitals') }}</option></select>
        <button class="w-btn" @click="start">{{ t('widgets.maps.again') }}</button>
      </template>
    </div>
    <svg v-if="map" class="map" :viewBox="`0 0 ${map.width} ${map.height}`" role="group" :aria-label="t('widgets.maps.europeMap')">
      <rect :width="map.width" :height="map.height" class="water" />
      <path :d="map.land" class="land" aria-hidden="true" />
      <path v-for="(r, i) in map.regions" :key="r.id" :d="r.path" class="region" :class="regionClass(r.id)" :style="{ fill: fillOf(r.id, i) }" :role="r.dot ? undefined : 'button'" :tabindex="r.dot ? undefined : 0" :aria-label="r.dot ? undefined : regionLabel(r, i)" :aria-hidden="r.dot ? 'true' : undefined" @click="tap(r.id)" @keydown.enter.prevent="tap(r.id)" />
      <!-- the smallest countries, as dots to tap -->
      <circle v-for="(r, i) in map.regions.filter((x) => x.dot)" :key="'d' + r.id" :cx="r.dot[0]" :cy="r.dot[1]" r="6" class="region dot" :class="regionClass(r.id)" :style="s.fills[r.id] ? { fill: s.fills[r.id] } : null" role="button" tabindex="0" :aria-label="s.mode === 'quiz' ? t('widgets.maps.region', { n: map.regions.length + i + 1 }) : name(r.id)" @click="tap(r.id)" @keydown.enter.prevent="tap(r.id)" />
      <g v-if="s.seas && s.mode !== 'quiz'" aria-hidden="true">
        <text v-for="sea in map.seas" :key="sea.id" :x="sea.at[0]" :y="sea.at[1]" class="sea">{{ t('widgets.maps.seas.' + sea.id) }}</text>
      </g>
      <g v-if="s.capitals" aria-hidden="true">
        <template v-for="c in map.capitals" :key="'c' + c.of">
          <circle :cx="c.at[0]" :cy="c.at[1]" r="3.2" class="capital" />
          <text v-if="s.mode !== 'quiz'" :x="c.at[0] + 5" :y="c.at[1] + 3.5" class="cap-name">{{ capital(c.of) }}</text>
        </template>
      </g>
      <g class="labels" aria-hidden="true">
        <template v-for="r in map.regions" :key="'l' + r.id">
          <text v-if="labels.get(r.id)" :x="r.label[0]" :y="firstLineY(r, labels.get(r.id))" class="label" :style="{ fontSize: labels.get(r.id).size + 'px' }">
            <tspan v-for="(line, k) in labels.get(r.id).lines" :key="k" :x="r.label[0]" :dy="k ? labels.get(r.id).size * 1.05 : 0">{{ line }}</tspan>
          </text>
        </template>
      </g>
    </svg>
    <div v-else class="w-muted loading">…</div>
  </div>
</template>

<style scoped>
.em { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.bar { justify-content: flex-start; flex: none; }
.bar label { display: inline-flex; align-items: center; gap: .3em; }
.info { flex: none; min-height: 2.2em; display: flex; flex-wrap: wrap; align-items: center; gap: 2cqmin; font: 700 clamp(11px, 4cqmin, 26px)/1.2 var(--font-head); }
.q { color: var(--signal-ink); }
.swatches { display: inline-flex; flex-wrap: wrap; gap: 1cqmin; align-items: center; }
.sw { width: 1.6em; height: 1.6em; border-radius: 50%; border: 2px solid var(--surface); box-shadow: 0 0 0 1px var(--line-strong); }
.sw[aria-pressed='true'] { box-shadow: 0 0 0 3px var(--ink); }
.eraser { background: var(--surface); font-size: .8em; }
.map { flex: 1; min-height: 0; width: 100%; }
.water { fill: #E3F1FA; }
.land { fill: #E4E2DC; stroke: #B9B6AE; stroke-width: .6; }
.region { stroke: #3d4650; stroke-width: 1; cursor: pointer; transition: fill .2s; }
.region:hover, .region:focus-visible { stroke-width: 2.2; outline: none; }
.region.picked { stroke: var(--signal); stroke-width: 3; }
.region.right { fill: var(--green) !important; }
.region.wrong { fill: var(--red-soft) !important; stroke: var(--red); stroke-width: 2.5; }
.dot { fill: #F4C6D8; stroke-width: 1.4; }
.label { font-family: var(--font-head); font-weight: 800; fill: #1d232a; text-anchor: middle; dominant-baseline: central; paint-order: stroke; stroke: rgba(255,255,255,.85); stroke-width: 3.5px; pointer-events: none; }
.sea { font: italic 600 15px var(--font); fill: #2A6390; text-anchor: middle; pointer-events: none; }
.capital { fill: #1d232a; stroke: #fff; stroke-width: 1.2; pointer-events: none; }
.cap-name { font: 600 11px var(--font); fill: #1d232a; paint-order: stroke; stroke: rgba(255,255,255,.9); stroke-width: 3px; pointer-events: none; }
.loading { flex: 1; display: grid; place-items: center; }
</style>
