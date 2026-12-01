<script setup>
// Map of Canada: the provinces and territories (drawn from Natural Earth, public domain). Explore: tap
// one to see its name and capital. Colour: tap to fill with a colour. Quiz: find a province or
// territory by its name or by its capital, each once a round. Names and capitals can be shown.
import { ref, shallowRef, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { nextTarget } from '../../kit/data/mapquiz.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { mode: 'explore', names: 'short', capitals: false, fills: {}, colour: '#E13A8A', kind: 'names', target: null, asked: [], right: 0 });
const map = shallowRef(null);
import('../../kit/data/maps/canada.js').then((m) => { map.value = m.CANADA; });

const IDS = ['BC', 'AB', 'SK', 'MB', 'ON', 'QC', 'NB', 'NS', 'PE', 'NL', 'YT', 'NT', 'NU'];
// the Maritimes are small: their labels sit a little apart, joined by a line
const NUDGE = { PE: [34, -26], NS: [40, 16], NB: [-30, 26] };
const SMALL = new Set(['PE', 'NS', 'NB']);
const COLOURS = ['#E13A8A', '#2B5CE6', '#12A05A', '#E0A106', '#E8611B', '#8A3FE0'];
const name = (id) => t('widgets.maps.ca.' + id);
const labelOf = (id) => (s.names === 'full' && !SMALL.has(id) ? name(id) : t('widgets.maps.caShort.' + id));
const labelAt = (r) => { const n = NUDGE[r.id] || [0, 0]; return [r.label[0] + n[0], r.label[1] + n[1]]; };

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
  return s.kind === 'capitals' ? t('widgets.maps.findCapital', { city: t('widgets.maps.capitals.' + s.target) }) : t('widgets.maps.find', { name: name(s.target) });
});
function start() { s.asked = []; s.right = 0; s.target = nextTarget(IDS, []); feedback.value = null; }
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
    setTimeout(() => { s.target = nextTarget(IDS, asked); feedback.value = null; }, 900);
  } else {
    firstTry = false;
    feedback.value = { id, ok: false };
    playSound('pop', { volume: 0.4 });
  }
}
function setMode(m) { s.mode = m; picked.value = null; feedback.value = null; if (m === 'quiz' && !s.target) start(); }
const regionClass = (id) => ({ picked: picked.value === id && s.mode === 'explore', right: feedback.value && feedback.value.ok && feedback.value.id === id, wrong: feedback.value && !feedback.value.ok && feedback.value.id === id });
const fillOf = (id, i) => s.fills[id] || ['#FFE3D6', '#D9F3E4', '#E8E1FB', '#FCF1D2', '#D8ECFA', '#FBDDE6', '#E3F4D6'][i % 7];
</script>

<template>
  <div class="cm">
    <div class="w-row bar" role="radiogroup" :aria-label="t('widgets.maps.mode')">
      <button v-for="m in ['explore', 'colour', 'quiz']" :key="m" class="w-btn" role="radio" :aria-checked="s.mode === m" :class="{ primary: s.mode === m }" @click="setMode(m)">{{ t('widgets.maps.' + m) }}</button>
      <label class="w-muted">{{ t('widgets.maps.names') }}
        <select v-model="s.names" class="w-input"><option value="short">{{ t('widgets.maps.short') }}</option><option value="full">{{ t('widgets.maps.full') }}</option><option value="none">{{ t('widgets.maps.none') }}</option></select>
      </label>
      <label class="w-muted"><input v-model="s.capitals" type="checkbox" /> {{ t('widgets.maps.capitalsLabel') }}</label>
    </div>
    <div class="info" role="status">
      <template v-if="s.mode === 'explore'">{{ picked ? name(picked) + ' · ' + t('widgets.maps.capitalOf', { city: t('widgets.maps.capitals.' + picked) }) : t('widgets.maps.tapToLearn') }}</template>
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
    <svg v-if="map" class="map" :viewBox="`0 0 ${map.width} ${map.height}`" role="group" :aria-label="t('widgets.maps.canadaMap')">
      <rect :width="map.width" :height="map.height" class="water" />
      <path v-for="(r, i) in map.regions" :key="r.id" :d="r.path" class="region" :class="regionClass(r.id)" :style="{ fill: fillOf(r.id, i) }" role="button" tabindex="0" :aria-label="s.mode === 'quiz' ? t('widgets.maps.region', { n: i + 1 }) : name(r.id)" @click="tap(r.id)" @keydown.enter.prevent="tap(r.id)" />
      <g v-if="s.names !== 'none' && s.mode !== 'quiz'" class="labels" aria-hidden="true">
        <template v-for="r in map.regions" :key="'l' + r.id">
          <line v-if="NUDGE[r.id]" :x1="r.label[0]" :y1="r.label[1]" :x2="labelAt(r)[0]" :y2="labelAt(r)[1]" class="leader" />
          <text :x="labelAt(r)[0]" :y="labelAt(r)[1]" class="label">{{ labelOf(r.id) }}</text>
        </template>
      </g>
      <g v-if="s.capitals" aria-hidden="true">
        <template v-for="c in map.capitals" :key="'c' + c.of">
          <path v-if="c.of === 'CA'" :d="`M${c.at[0]} ${c.at[1] - 9} l2.6 6 6.4.6-4.8 4.3 1.4 6.3-5.6-3.3-5.6 3.3 1.4-6.3-4.8-4.3 6.4-.6z`" class="ottawa" />
          <circle v-else :cx="c.at[0]" :cy="c.at[1]" r="5" class="capital" />
          <text v-if="s.mode !== 'quiz'" :x="c.at[0] + 9" :y="c.at[1] + 5" class="cap-name">{{ t('widgets.maps.capitals.' + c.of) }}</text>
        </template>
      </g>
    </svg>
    <div v-else class="w-muted loading">…</div>
  </div>
</template>

<style scoped>
.cm { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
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
.region { stroke: #3d4650; stroke-width: 1.2; cursor: pointer; transition: fill .2s; }
.region:hover, .region:focus-visible { stroke-width: 2.5; outline: none; }
.region.picked { stroke: var(--signal); stroke-width: 3; }
.region.right { fill: var(--green) !important; }
.region.wrong { fill: var(--red-soft) !important; stroke: var(--red); stroke-width: 2.5; }
.label { font: 800 22px var(--font-head); fill: #1d232a; text-anchor: middle; paint-order: stroke; stroke: rgba(255,255,255,.85); stroke-width: 4px; pointer-events: none; }
.leader { stroke: #1d232a; stroke-width: 1; }
.capital { fill: #1d232a; stroke: #fff; stroke-width: 1.5; pointer-events: none; }
.ottawa { fill: var(--red); stroke: #fff; stroke-width: 1.2; pointer-events: none; }
.cap-name { font: 600 15px var(--font); fill: #1d232a; paint-order: stroke; stroke: rgba(255,255,255,.9); stroke-width: 3px; pointer-events: none; }
.loading { flex: 1; display: grid; place-items: center; }
</style>
