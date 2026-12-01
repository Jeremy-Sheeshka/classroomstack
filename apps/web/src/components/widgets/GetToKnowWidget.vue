<script setup>
// Get to know you: ice breakers for the first weeks, a new student or a Monday morning. One prompt at a
// time: Stand up, sit down; Speed friends (a new partner each minute); Emoji introductions. A grid to fill
// in, printed for everyone: Find someone who (human bingo). Steps with a timer: Two truths and a lie,
// Common ground, the Hot seat and a Snowball fight. Our own prompts.
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { playSound } from '../../kit/audio.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const ACTIVITIES = ['standUp', 'speedFriends', 'emoji', 'findSomeone', 'twoTruths', 'commonGround', 'hotSeat', 'snowball'];
const CARDS = ['standUp', 'speedFriends', 'emoji']; // one prompt at a time
const s = useWidgetState(props, { activity: 'standUp', index: 0, endsAt: null });
const prompts = computed(() => tl('widgets.getToKnow.' + s.activity + 'Prompts'));
const prompt = computed(() => prompts.value[s.index % prompts.value.length]);
function next() { s.index = (s.index + 1) % prompts.value.length; }
function choose(a) { if (ACTIVITIES.includes(a)) Object.assign(s, { activity: a, index: 0, endsAt: null }); }

const MINUTES = { twoTruths: 3, commonGround: 4, hotSeat: 2, snowball: 3, speedFriends: 1 };
const now = ref(Date.now());
const tick = setInterval(() => { now.value = Date.now(); }, 500);
onUnmounted(() => clearInterval(tick));
const left = computed(() => (s.endsAt ? Math.max(0, s.endsAt - now.value) : null));
const clock = computed(() => { const sec = Math.ceil((left.value || 0) / 1000); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; });
function startTimer() { s.endsAt = Date.now() + (MINUTES[s.activity] || 3) * 60000; }
const timeUp = computed(() => left.value === 0);
watch(timeUp, (up) => { if (up) playSound('chime', { volume: 0.6 }); });

function printGrid() {
  const esc = (x) => String(x).replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]);
  const cells = tl('widgets.getToKnow.findSomeonePrompts').slice(0, 16);
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(t('widgets.getToKnow.findSomeone'))}</title><style>@page{margin:12mm}body{font-family:sans-serif}h1{font-size:22px;text-align:center}table{width:100%;border-collapse:collapse;table-layout:fixed}td{border:2px solid #333;height:40mm;vertical-align:top;padding:3mm;font-size:15px}td small{display:block;margin-top:14mm;border-top:1px dashed #999;padding-top:2mm;color:#666;font-size:11px}</style><h1>${esc(t('widgets.getToKnow.findSomeone'))}</h1><table>${[0, 1, 2, 3].map((r) => `<tr>${cells.slice(r * 4, r * 4 + 4).map((c) => `<td>${esc(c)}<small>${esc(t('widgets.getToKnow.nameLine'))}</small></td>`).join('')}</tr>`).join('')}</table>`);
  win.document.close();
  win.print();
}
</script>

<template>
  <div class="gk">
    <label class="bar">{{ t('widgets.getToKnow.activity') }}
      <select class="w-input" :value="s.activity" @change="choose($event.target.value)">
        <option v-for="a in ACTIVITIES" :key="a" :value="a">{{ t('widgets.getToKnow.' + a) }}</option>
      </select>
    </label>
    <template v-if="CARDS.includes(s.activity)">
      <div class="card" aria-live="polite">{{ prompt }}</div>
      <p v-if="s.activity !== 'standUp'" class="w-muted how">{{ t('widgets.getToKnow.' + s.activity + 'How') }}</p>
      <div class="w-row">
        <span v-if="MINUTES[s.activity] && left !== null" class="clock" role="timer">{{ timeUp ? t('widgets.getToKnow.timeUp') : clock }}</span>
        <button v-if="MINUTES[s.activity]" class="w-btn" @click="startTimer">⏱ {{ t('widgets.getToKnow.startTimer', { n: MINUTES[s.activity] }) }}</button>
        <button class="w-btn primary" @click="next">{{ t('widgets.getToKnow.next') }} ›</button>
      </div>
    </template>
    <template v-else-if="s.activity === 'findSomeone'">
      <div class="grid">
        <div v-for="(c, i) in prompts.slice(0, 16)" :key="i" class="cell">{{ c }}</div>
      </div>
      <div class="w-row"><button class="w-btn primary" @click="printGrid">🖨️ {{ t('widgets.getToKnow.print') }}</button></div>
    </template>
    <template v-else>
      <ol class="steps">
        <li v-for="(line, i) in prompts" :key="i">{{ line }}</li>
      </ol>
      <div class="w-row">
        <span v-if="left !== null" class="clock" role="timer">{{ timeUp ? t('widgets.getToKnow.timeUp') : clock }}</span>
        <button class="w-btn primary" @click="startTimer">⏱ {{ t('widgets.getToKnow.startTimer', { n: MINUTES[s.activity] }) }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.gk { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 2.5cqmin; }
.bar { flex: none; display: flex; align-items: center; gap: .5em; font: 700 clamp(10px, 3.2cqmin, 18px)/1.2 var(--font); color: var(--muted); }
.bar .w-input { font-size: inherit; font-weight: 600; color: var(--ink); }
.how { flex: none; text-align: center; font-size: clamp(10px, 3.2cqmin, 18px); }
.card { flex: 1; min-height: 0; display: grid; place-items: center; text-align: center; padding: 3cqmin; border-radius: 2cqmin; background: var(--signal-soft); font: 800 clamp(16px, 8cqmin, 64px)/1.15 var(--font-head); color: var(--ink); }
.grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 1fr; gap: 1cqmin; }
.cell { display: grid; place-items: center; text-align: center; padding: 1cqmin; border-radius: 1cqmin; border: 1px solid var(--line-strong); background: var(--surface); font: 700 clamp(8px, 2.8cqmin, 18px)/1.2 var(--font); overflow: hidden; }
.steps { flex: 1; min-height: 0; overflow: auto; padding-left: 1.4em; display: flex; flex-direction: column; gap: .6em; font: 600 clamp(11px, 4.4cqmin, 30px)/1.3 var(--font); }
.clock { font: 800 clamp(14px, 7cqmin, 52px)/1 var(--font-head); color: var(--signal-ink); font-variant-numeric: tabular-nums; }
.w-row .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
</style>
