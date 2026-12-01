<script setup>
// Fraction circles: one to three circles cut into equal pieces (halves to twelfths). Tap pieces to
// shade them; each circle shows its fraction (and the simplest form), and neighbours are compared
// with <, > or =.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#2B5CE6', '#E8611B', '#12A05A'];
const s = useWidgetState(props, { circles: [{ d: 4, on: [0] }, { d: 8, on: [0, 1] }], labels: false, compare: true });
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const R = 100;
function piecePath(d, k) {
  if (d === 1) return `M ${-R} 0 A ${R} ${R} 0 1 1 ${R} 0 A ${R} ${R} 0 1 1 ${-R} 0 Z`;
  const a0 = (k / d) * 2 * Math.PI - Math.PI / 2, a1 = ((k + 1) / d) * 2 * Math.PI - Math.PI / 2;
  const p = (a) => `${(R * Math.cos(a)).toFixed(2)} ${(R * Math.sin(a)).toFixed(2)}`;
  return `M 0 0 L ${p(a0)} A ${R} ${R} 0 ${d === 2 ? 0 : 0} 1 ${p(a1)} Z`;
}
const labelAt = (d, k) => { const a = ((k + 0.5) / d) * 2 * Math.PI - Math.PI / 2; return { x: Math.cos(a) * R * 0.62, y: Math.sin(a) * R * 0.62 + 6 }; };
const fractionOf = (c) => {
  const n = c.on.length, g = gcd(n, c.d) || 1;
  return { n, d: c.d, simple: n && g > 1 ? `${n / g}/${c.d / g}` : '', value: n / c.d };
};
const sign = (a, b) => (Math.abs(a.value - b.value) < 1e-9 ? '=' : a.value < b.value ? '<' : '>');

function patch(i, change) { s.circles = s.circles.map((c, k) => (k === i ? { ...c, ...change } : c)); }
function tap(i, k) { const c = s.circles[i]; patch(i, { on: c.on.includes(k) ? c.on.filter((x) => x !== k) : [...c.on, k] }); }
function setD(i, d) { patch(i, { d: Number(d), on: [] }); }
function addCircle() { if (s.circles.length < 3) s.circles = [...s.circles, { d: 2, on: [] }]; }
function removeCircle() { if (s.circles.length > 1) s.circles = s.circles.slice(0, -1); }
const fractions = computed(() => s.circles.map(fractionOf));
const say = (f) => (f.n === f.d ? t('widgets.fcircles.whole') : `${f.n}/${f.d}`);
</script>

<template>
  <div class="fc">
    <div class="bar">
      <button class="w-btn" :disabled="s.circles.length >= 3" @click="addCircle">{{ t('widgets.fcircles.add') }}</button>
      <button class="w-btn" :disabled="s.circles.length <= 1" @click="removeCircle">{{ t('widgets.fcircles.remove') }}</button>
      <label class="field"><input v-model="s.labels" type="checkbox" /> {{ t('widgets.fcircles.labels') }}</label>
      <label class="field"><input v-model="s.compare" type="checkbox" /> {{ t('widgets.fcircles.compare') }}</label>
    </div>
    <div class="row">
      <template v-for="(c, i) in s.circles" :key="i">
        <span v-if="i > 0 && s.compare" class="sign" :aria-label="t('widgets.fcircles.signLabel', { a: say(fractions[i - 1]), sign: sign(fractions[i - 1], fractions[i]), b: say(fractions[i]) })">{{ sign(fractions[i - 1], fractions[i]) }}</span>
        <div class="circle">
          <svg viewBox="-110 -110 220 220" class="disc" role="group" :aria-label="t('widgets.fcircles.circle', { n: i + 1 })">
            <g v-for="k in c.d" :key="k" role="button" tabindex="0" class="piece" :aria-pressed="c.on.includes(k - 1)" :aria-label="t('widgets.fcircles.piece', { n: i + 1, k, d: c.d })"
              @click="tap(i, k - 1)" @keydown.enter.prevent="tap(i, k - 1)" @keydown.space.prevent="tap(i, k - 1)">
              <path :d="piecePath(c.d, k - 1)" :fill="c.on.includes(k - 1) ? COLOURS[i] : '#fff'" stroke="#131722" stroke-width="2.5" stroke-linejoin="round" />
              <text v-if="s.labels && c.d > 1" :x="labelAt(c.d, k - 1).x" :y="labelAt(c.d, k - 1).y" text-anchor="middle" class="plabel" :fill="c.on.includes(k - 1) ? '#fff' : '#131722'">1/{{ c.d }}</text>
            </g>
          </svg>
          <div class="frac" aria-live="polite">
            <span class="big">{{ fractions[i].n }}/{{ fractions[i].d }}</span>
            <span v-if="fractions[i].simple" class="simple">= {{ fractions[i].simple }}</span>
          </div>
          <select :value="c.d" class="w-input" :aria-label="t('widgets.fcircles.pieces', { n: i + 1 })" @change="setD(i, $event.target.value)">
            <option v-for="d in 12" :key="d" :value="d">{{ d === 1 ? t('widgets.fcircles.oneWhole') : t('widgets.fcircles.parts', { n: d }) }}</option>
          </select>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.fc { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn { font-size: clamp(10px, 2.8cqmin, 16px); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.8cqmin, 16px)/1 var(--font); color: var(--muted); }
.row { flex: 1 1 0; min-height: 0; display: flex; align-items: center; justify-content: center; gap: 2cqmin; }
.circle { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 1cqmin; }
.disc { flex: 1 1 0; min-height: 0; width: 100%; }
.piece { cursor: pointer; outline: none; }
.piece:focus-visible path { stroke: #F2B705; stroke-width: 5; }
.plabel { font: 700 15px var(--font-head); pointer-events: none; }
.frac { display: flex; align-items: baseline; gap: .4em; font: 800 clamp(13px, 5.4cqmin, 40px)/1 var(--font-head); color: var(--ink); }
.simple { font-size: .7em; color: var(--muted); }
.circle .w-input { font-size: clamp(10px, 2.8cqmin, 16px); }
.sign { font: 800 clamp(18px, 9cqmin, 72px)/1 var(--font-head); color: var(--ink); }
</style>
