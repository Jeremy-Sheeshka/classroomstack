<script setup>
// Metric converter: type a value and its unit, and the place-value chart of units shows where its digits
// go (the ones digit under its unit), with the same amount in every unit beside it. Length, mass or
// capacity. Hide the answers to work them out together first.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { UNITS, tidy, convert, chart } from '../../kit/data/metric.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { kind: 'length', value: '2.5', unit: 'm', hideAnswers: false, shown: [] });

const point = computed(() => (1.5).toLocaleString(currentLocale()).charAt(1));
const local = (v) => (v == null ? '' : v.replace('.', point.value));
const units = computed(() => UNITS[s.kind]);
const valid = computed(() => tidy(s.value) !== null);
const table = computed(() => (valid.value ? chart(s.value, s.kind, s.unit) : null));
const rows = computed(() => (valid.value ? units.value.map((u) => ({ u, v: convert(s.value, s.kind, s.unit, u) })) : []));
const COMMON = { length: ['km', 'm', 'cm', 'mm'], mass: ['kg', 'g', 'mg'], capacity: ['L', 'mL'] };

function setKind(k) {
  s.kind = k;
  s.unit = { length: 'm', mass: 'g', capacity: 'L' }[k];
  s.shown = [];
}
function toggle(u) { s.shown = s.shown.includes(u) ? s.shown.filter((x) => x !== u) : [...s.shown, u]; }
const visible = (u) => !s.hideAnswers || u === s.unit || s.shown.includes(u);
</script>

<template>
  <div class="mt">
    <div class="bar" role="radiogroup" :aria-label="t('widgets.metric.kind')">
      <button v-for="k in ['length', 'mass', 'capacity']" :key="k" class="w-btn" role="radio" :aria-checked="s.kind === k" :class="{ primary: s.kind === k }" @click="setKind(k)">{{ t('widgets.metric.' + k) }}</button>
    </div>
    <div class="entry">
      <input v-model="s.value" class="w-input big" inputmode="decimal" :aria-label="t('widgets.metric.value')" />
      <select v-model="s.unit" class="w-input big" :aria-label="t('widgets.metric.unit')">
        <option v-for="u in units" :key="u" :value="u">{{ u }}</option>
      </select>
      <label class="w-muted opt"><input v-model="s.hideAnswers" type="checkbox" @change="s.shown = []" /> {{ t('widgets.metric.hide') }}</label>
    </div>
    <p v-if="!valid" class="w-muted" role="alert">{{ t('widgets.metric.notANumber') }}</p>
    <template v-else>
      <table class="chart" :aria-label="t('widgets.metric.chart')">
        <thead><tr><th v-for="(c, i) in table.cells" :key="c.unit" :class="{ ones: i === table.ones }">{{ c.unit }}</th></tr></thead>
        <tbody><tr><td v-for="(c, i) in table.cells" :key="c.unit" :class="{ ones: i === table.ones }">{{ c.digits }}<span v-if="i === table.ones && (table.cells.slice(i + 1).some((x) => x.digits) || c.frac)" class="sep">{{ point }}</span><small v-if="c.frac">{{ c.frac }}</small></td></tr></tbody>
      </table>
      <ul class="rows">
        <li v-for="r in rows.filter((x) => COMMON[s.kind].includes(x.u) && x.u !== s.unit)" :key="r.u">
          <span class="eq">{{ local(tidy(s.value)) }} {{ s.unit }} =&#32;</span>
          <button v-if="!visible(r.u)" class="w-btn ans" @click="toggle(r.u)">? {{ r.u }}</button>
          <strong v-else class="ans-v">{{ local(r.v) }} {{ r.u }}</strong>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.mt { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; overflow: auto; }
.bar, .entry { flex: none; display: flex; flex-wrap: wrap; gap: 1.5cqmin; align-items: center; }
.big { font-size: clamp(12px, 6cqmin, 36px); max-width: 40%; }
.opt { display: inline-flex; align-items: center; gap: .3em; }
.chart { flex: none; width: 100%; border-collapse: collapse; table-layout: fixed; font: 700 clamp(11px, 5.4cqmin, 34px)/1.2 var(--font-head); text-align: center; }
.chart th { font: 700 clamp(10px, 4cqmin, 24px) var(--font); background: var(--cloud); border: 1px solid var(--line-strong); padding: .3em 0; }
.chart td { border: 1px solid var(--line-strong); height: 1.8em; font-variant-numeric: tabular-nums; position: relative; }
.chart .ones { background: var(--signal-soft); }
.sep { color: var(--red); position: absolute; right: -.18em; bottom: -.05em; font-size: 1.5em; line-height: 1; z-index: 1; }
.chart small { font-size: .6em; color: var(--muted); }
.rows { flex: none; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1cqmin 3cqmin; font-size: clamp(11px, 4.6cqmin, 28px); }
.rows li { display: flex; align-items: center; gap: .4em; flex-wrap: wrap; }
.ans { font-size: inherit; padding: .2em .6em; min-height: 0; }
.ans-v { font-variant-numeric: tabular-nums; }
</style>
