<script setup>
// Clock: digital, analog or both. Follows the 12/24-hour preference unless set here.
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { prefs } from '../../data/prefs.js';
import { currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { face: 'digital', seconds: false, date: true, hour24: null });
const now = ref(new Date());
let t;
onMounted(() => { t = setInterval(() => (now.value = new Date()), 1000); });
onUnmounted(() => clearInterval(t));

const h24 = computed(() => (s.hour24 === null ? prefs.timeFormat === '24h' : s.hour24));
// French writes 13 h 04; with seconds, a digital 13:04:05 reads better than 13 h 04 min 05 s
const timeLocale = computed(() => (currentLocale() === 'fr-CA' && s.seconds ? 'en-CA' : currentLocale()));
const time = computed(() => now.value.toLocaleTimeString(timeLocale.value, { hour: 'numeric', minute: '2-digit', second: s.seconds ? '2-digit' : undefined, hour12: !h24.value }).replace(/\s?([ap])\.?m\.?/i, (m, x) => ' ' + x.toUpperCase() + 'M'));
const date = computed(() => now.value.toLocaleDateString(currentLocale(), { weekday: 'long', month: 'long', day: 'numeric' }));
const sec = computed(() => now.value.getSeconds() * 6);
const min = computed(() => now.value.getMinutes() * 6 + now.value.getSeconds() * 0.1);
const hour = computed(() => ((now.value.getHours() % 12) + now.value.getMinutes() / 60) * 30);
const NUMS = [[12, 50, 17], [3, 83, 51.5], [6, 50, 86], [9, 17, 51.5]];
</script>

<template>
  <div class="clock w-fill" :class="'face-' + s.face">
    <svg v-if="s.face !== 'digital'" viewBox="0 0 100 100" class="analog" role="img" :aria-label="t('widgets.clock.timeIs', { time })">
      <circle cx="50" cy="50" r="47" fill="var(--surface)" stroke="var(--ink)" stroke-width="2.5" />
      <g v-for="i in 60" :key="i" :transform="`rotate(${i * 6} 50 50)`">
        <line x1="50" :y1="i % 5 === 0 ? 5.5 : 5.5" x2="50" :y2="i % 5 === 0 ? 11 : 7.5" stroke="var(--ink)" :stroke-width="i % 5 === 0 ? 2.4 : 0.8" stroke-linecap="round" />
      </g>
      <text v-for="n in NUMS" :key="n[0]" :x="n[1]" :y="n[2]" text-anchor="middle" dominant-baseline="middle" class="num">{{ n[0] }}</text>
      <line x1="50" y1="50" x2="50" y2="26" stroke="var(--ink)" stroke-width="4" stroke-linecap="round" :transform="`rotate(${hour} 50 50)`" />
      <line x1="50" y1="50" x2="50" y2="14" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round" :transform="`rotate(${min} 50 50)`" />
      <line x1="50" y1="56" x2="50" y2="12" stroke="var(--red)" stroke-width="1.2" stroke-linecap="round" :transform="`rotate(${sec} 50 50)`" />
      <circle cx="50" cy="50" r="2.8" fill="var(--ink)" />
    </svg>
    <div v-if="s.face !== 'analog'" class="digital" :class="{ small: s.face === 'both' }" :style="{ '--len': Math.max(time.length, 5) }">{{ time }}</div>
    <div v-if="s.date" class="date">{{ date }}</div>
  </div>
</template>

<style scoped>
.clock { gap: 1.5cqmin; }
.analog { width: min(92cqw, 74cqh); aspect-ratio: 1; flex: none; }
.face-both .analog { width: min(80cqw, 56cqh); }
.num { font: 700 7px var(--font-head); fill: var(--ink); }
/* sized by the number of characters, so 12:00 PM, 13 h 04 and 12:00:00 PM all fit */
.digital { font: 800 min(calc(160cqw / var(--len, 8)), 46cqh)/1 var(--font-head); font-variant-numeric: tabular-nums; letter-spacing: -.02em; white-space: nowrap; }
.digital.small { font-size: min(calc(96cqw / var(--len, 8)), 14cqh); }
.date { font: 600 clamp(10px, 5.5cqmin, 36px)/1.2 var(--font); color: var(--muted); }
</style>
