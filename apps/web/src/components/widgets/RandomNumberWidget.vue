<script setup>
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
// Previously the default allowed repeats and only explicit changes were saved.
// Respect an old round already in progress, and start new bingo rounds without repeats.
const s = useWidgetState(props, { min: 1, max: 100, noRepeats: true, used: [], last: null }, {
  version: 2,
  migrate: { 2: data => ({ ...data, noRepeats: data.noRepeats ?? !(data.used?.length || data.last != null) }) },
});
const lo = computed(() => Math.min(s.min, s.max));
const hi = computed(() => Math.max(s.min, s.max));
const size = computed(() => hi.value - lo.value + 1);
const called = computed(() => new Set(s.used.filter(n => Number.isInteger(n) && n >= lo.value && n <= hi.value)));
const left = computed(() => size.value - called.value.size);
const board = computed(() => s.noRepeats && size.value <= 100 ? Array.from({ length: size.value }, (_, i) => lo.value + i) : []);
const num = n => n.toLocaleString(currentLocale()).replace('-', '−');

function pick() {
  if (s.noRepeats && !left.value) return;
  let next = lo.value + Math.floor(Math.random() * (s.noRepeats ? left.value : size.value));
  if (s.noRepeats) {
    // Pick by rank in the remaining numbers, even for a very large range.
    for (const n of [...called.value].sort((a, b) => a - b)) {
      if (n > next) break;
      next++;
    }
  }
  s.last = next;
  s.used = s.noRepeats ? [next, ...s.used] : [next, ...s.used.slice(0, 11)];
}
function reset() { s.used = []; s.last = null; }
function setBound(which, input) {
  const n = Math.round(input.valueAsNumber);
  if (!Number.isFinite(n) || Math.abs(n) > 1e9) { input.value = s[which]; return; }
  input.value = n;
  if (s[which] === n) return;
  s[which] = n;
  reset();
}
</script>

<template>
  <div class="rn">
    <div class="bar">
      <label>{{ t('widgets.randomNumber.from') }} <input :value="s.min" v-keep-typing type="number" class="w-input" :aria-label="t('widgets.randomNumber.from')" @change="setBound('min', $event.target)" /></label>
      <label>{{ t('widgets.randomNumber.to') }} <input :value="s.max" v-keep-typing type="number" class="w-input" :aria-label="t('widgets.randomNumber.to')" @change="setBound('max', $event.target)" /></label>
      <label><input v-model="s.noRepeats" type="checkbox" @change="reset" /> {{ t('widgets.randomNumber.noRepeats') }}</label>
    </div>
    <div class="game">
      <div class="caller">
        <div class="ball" aria-live="polite" data-test="number" :data-picks="s.used.length">{{ s.last === null ? '—' : num(s.last) }}</div>
        <button class="w-btn primary" :disabled="s.noRepeats && !left" @click="pick">{{ t('widgets.randomNumber.pick') }}</button>
        <p v-if="s.noRepeats" class="w-muted">{{ left ? t('widgets.randomNumber.left', { n: left }) : t('widgets.randomNumber.allDone') }}</p>
        <button class="w-btn" :disabled="!s.used.length" @click="reset">{{ t('widgets.randomNumber.reset') }}</button>
      </div>
      <section v-if="s.noRepeats || s.used.length > 1" class="record" :aria-label="t('widgets.randomNumber.called')">
        <h3>{{ t('widgets.randomNumber.called') }}</h3>
        <ol v-if="board.length" class="number-board">
          <li v-for="n in board" :key="n" :class="{ called: called.has(n), latest: n === s.last }" :aria-label="called.has(n) ? t('widgets.randomNumber.marked', { n }) : num(n)">{{ num(n) }}</li>
        </ol>
        <ol v-else class="past"><li v-for="(n, i) in s.used" :key="i">{{ num(n) }}</li></ol>
      </section>
    </div>
  </div>
</template>

<style scoped>
.rn { display: flex; flex-direction: column; height: 100%; width: 100%; padding: 2.5cqmin; gap: 2cqmin; background: #fffcf5; }
.bar, .bar label { display: flex; align-items: center; flex-wrap: wrap; gap: 1.6cqmin; }
.bar { justify-content: center; font-size: clamp(10px,3cqmin,17px); }
.bar .w-input { width: 5em; min-width: 0; font-size: inherit; }
.game { flex: 1; min-height: 0; display: flex; align-items: stretch; gap: 2cqmin; }
.caller { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; text-align: center; }
.ball { min-width: 2.4em; padding: .3em; border-radius: 100px; background: #f7e3bd; color: #573913; font: 800 clamp(21px,12cqmin,100px)/1 var(--font-head); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; max-width: 100%; }
.caller .w-btn { font-size: clamp(10px,3.3cqmin,22px); }
.record { flex: 1.65; min-width: 0; overflow: auto; align-self: center; max-height: 100%; }
h3 { font: 700 clamp(12px,3.5cqmin,22px) var(--font-head); margin-bottom: 1cqmin; }
.number-board, .past { list-style: none; display: grid; grid-template-columns: repeat(10,minmax(0,1fr)); gap: .42cqmin; }
.number-board li, .past li { display: grid; place-content: center; border-radius: 4px; background: #f0ede5; color: #53544b; font: 600 clamp(9px,2.9cqmin,22px)/1.4 var(--font); }
.number-board .called { color: #fff; background: #39594c; font-weight: 800; text-decoration: underline; }
.number-board .latest { background: #8c4b14; }
.past { grid-template-columns: repeat(auto-fit,minmax(40px,1fr)); }
@container (max-aspect-ratio: 4/5) { .game { flex-direction: column; } .caller { flex: none; } .record { width: 100%; align-self: stretch; } }
</style>
