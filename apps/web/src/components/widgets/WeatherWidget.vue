<script setup>
// Weather, for morning meeting: the class looks outside and says what it's like (the sky, and the
// temperature from a thermometer or the radio), and the board says what to wear. Save it to keep the
// week's weather in a row. No weather service is asked: it's the class's own observation.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { today } from '../../kit/day.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const SKIES = { sunny: '☀️', partly: '⛅', cloudy: '☁️', rainy: '🌧️', snowy: '❄️', windy: '💨', foggy: '🌫️', stormy: '⛈️' };
const s = useWidgetState(props, { sky: 'rainy', temp: 8, log: {} });
const num = (n) => n.toLocaleString(currentLocale()).replace('-', '−');

const wear = computed(() => {
  const out = [];
  if (s.temp < 0) out.push('cold'); else if (s.temp < 10) out.push('cool'); else if (s.temp < 18) out.push('mild'); else out.push('warm');
  if (s.sky === 'rainy' || s.sky === 'stormy') out.push('rain');
  if (s.sky === 'snowy') out.push('snow');
  if (s.sky === 'sunny' && s.temp >= 18) out.push('sun');
  if (s.sky === 'windy') out.push('wind');
  return out;
});
const day = today();
function save() {
  const log = { ...s.log, [day]: { sky: s.sky, temp: s.temp } };
  // the last ten school days
  s.log = Object.fromEntries(Object.entries(log).sort(([a], [b]) => a.localeCompare(b)).slice(-10));
}
const week = computed(() => Object.entries(s.log).sort(([a], [b]) => a.localeCompare(b)).slice(-5).map(([d, w]) => ({
  d, w, name: new Date(d + 'T12:00:00').toLocaleDateString(currentLocale(), { weekday: 'short' }),
})));
const savedToday = computed(() => !!s.log[day] && s.log[day].sky === s.sky && s.log[day].temp === s.temp);
</script>

<template>
  <div class="wx">
    <div class="now">
      <div class="big" aria-hidden="true">{{ SKIES[s.sky] }}</div>
      <div class="read">
        <div class="sky-name">{{ t('widgets.weather.skies.' + s.sky) }}</div>
        <div class="temp" aria-live="polite">{{ num(s.temp) }} °C</div>
        <div class="w-row steps">
          <button class="w-btn round" :aria-label="t('widgets.weather.colder')" @click="s.temp = Math.max(-45, s.temp - 1)">−</button>
          <button class="w-btn round" :aria-label="t('widgets.weather.warmer')" @click="s.temp = Math.min(45, s.temp + 1)">+</button>
        </div>
      </div>
    </div>
    <div class="skies" role="radiogroup" :aria-label="t('widgets.weather.sky')">
      <button v-for="(e, k) in SKIES" :key="k" class="sk" role="radio" :aria-checked="s.sky === k" :aria-label="t('widgets.weather.skies.' + k)" :title="t('widgets.weather.skies.' + k)" @click="s.sky = k">{{ e }}</button>
    </div>
    <p class="wear">👕 {{ wear.map((k) => t('widgets.weather.wear.' + k)).join(' · ') }}</p>
    <div class="foot">
      <ol v-if="week.length" class="week" :aria-label="t('widgets.weather.week')">
        <li v-for="x in week" :key="x.d" :class="{ today: x.d === day }"><span class="wd">{{ x.name }}</span><span aria-hidden="true">{{ SKIES[x.w.sky] }}</span><span class="wt">{{ num(x.w.temp) }}°</span></li>
      </ol>
      <button class="w-btn" :disabled="savedToday" @click="save">{{ savedToday ? t('widgets.weather.saved') : t('widgets.weather.save') }}</button>
    </div>
  </div>
</template>

<style scoped>
.wx { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.now { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; gap: 4cqmin; }
.big { font-size: clamp(40px, 30cqmin, 220px); line-height: 1; }
.read { display: flex; flex-direction: column; gap: 1cqmin; }
.sky-name { font: 800 clamp(13px, 6cqmin, 44px)/1.1 var(--font-head); }
.temp { font: 800 clamp(18px, 12cqmin, 96px)/1 var(--font-head); color: var(--signal-ink); font-variant-numeric: tabular-nums; }
.steps { justify-content: flex-start; }
.skies { flex: none; display: flex; flex-wrap: wrap; gap: 1cqmin; justify-content: center; }
.sk { font-size: clamp(16px, 6.4cqmin, 40px); padding: .15em .3em; border-radius: .4em; border: 2px solid transparent; background: var(--cloud); }
.sk[aria-checked='true'] { border-color: var(--signal); background: var(--signal-soft); }
.wear { flex: none; text-align: center; font: 700 clamp(11px, 4.2cqmin, 28px)/1.3 var(--font); }
.foot { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 2cqmin; flex-wrap: wrap; }
.foot .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
.week { list-style: none; display: flex; gap: 1.5cqmin; }
.week li { display: flex; flex-direction: column; align-items: center; font: 700 clamp(9px, 3cqmin, 18px)/1.2 var(--font); padding: .2em .4em; border-radius: .4em; }
.week li.today { background: var(--signal-soft); }
.wd { color: var(--muted); text-transform: capitalize; }
</style>
