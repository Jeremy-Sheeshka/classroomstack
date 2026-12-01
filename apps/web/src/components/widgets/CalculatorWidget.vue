<script setup>
// Calculator: big keys for the board, the sum as it's typed, and the last few sums to read back. Typing
// works too when it has focus (digits, + - * /, Enter, Backspace, Esc). "Hide the answer" lets the class
// estimate first.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { evaluate } from '../../kit/data/calc.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
// done: the sum on show is an answer (after =); revealed: with the answer hidden, it's been asked for
const s = useWidgetState(props, { expr: '', history: [], hideAnswer: false, done: false, revealed: false });

const point = computed(() => (1.5).toLocaleString(currentLocale()).charAt(1)); // "." or ","
const fmt = (n) => n.toLocaleString(currentLocale(), { maximumSignificantDigits: 10 });
// the sum as typed, with the language's decimal sign
const shown = computed(() => s.expr.replace(/\./g, point.value) || '0');
const result = computed(() => evaluate(s.expr));
const preview = computed(() => (result.value === null ? '' : fmt(result.value)));
const answerVisible = computed(() => !s.hideAnswer || s.revealed);

const OPS = ['+', '−', '×', '÷'];
function press(k) {
  s.done = false;
  s.revealed = false;
  if (k === 'AC') { s.expr = ''; return; }
  if (k === '⌫') { s.expr = s.expr.slice(0, -1); return; }
  if (k === '=') {
    if (result.value === null) return;
    s.history = [{ expr: s.expr, result: result.value }, ...s.history].slice(0, 5);
    s.expr = String(result.value);
    s.done = true;
    return;
  }
  const last = s.expr.slice(-1);
  if (OPS.includes(k) && OPS.includes(last) && k !== '−') { s.expr = s.expr.slice(0, -1) + k; return; } // change the sign
  if (k === '.') {
    const lastNumber = s.expr.split(/[+−×÷()]/).pop();
    if (lastNumber.includes('.')) return;
    s.expr += /\d$/.test(s.expr) ? '.' : '0.';
    return;
  }
  if (s.expr.length < 60) s.expr += k;
}
function reuse(h) { s.expr = String(h.result); s.done = true; s.revealed = false; }
const KEYMAP = { '*': '×', x: '×', '/': '÷', '-': '−', '+': '+', Enter: '=', '=': '=', Backspace: '⌫', Escape: 'AC', '.': '.', ',': '.', '(': '(', ')': ')', '%': '%' };
function onKey(e) {
  const k = /^\d$/.test(e.key) ? e.key : KEYMAP[e.key];
  if (!k) return;
  e.preventDefault();
  press(k);
}
const KEYS = ['AC', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '%', '='];
const label = (k) => (k === '.' ? point.value : k === 'AC' ? t('widgets.calculator.clear') : k);
const aria = (k) => ({ AC: t('widgets.calculator.clearAll'), '⌫': t('widgets.calculator.back'), '=': t('widgets.calculator.equals'), '÷': t('widgets.calculator.divide'), '×': t('widgets.calculator.times'), '−': t('widgets.calculator.minus'), '+': t('widgets.calculator.plus'), '%': t('widgets.calculator.percent'), '.': t('widgets.calculator.point') })[k] || k;
</script>

<template>
  <div class="calc" tabindex="0" :aria-label="t('widgets.calculator.keys')" @keydown="onKey">
    <div class="screen" aria-live="polite">
      <div class="expr" data-test="expr">{{ shown }}</div>
      <div class="res">
        <template v-if="answerVisible">{{ preview && !s.done ? '= ' + preview : '' }}</template>
        <button v-else-if="preview && !s.done" class="w-btn reveal" @click="s.revealed = true">{{ t('widgets.calculator.showAnswer') }}</button>
      </div>
    </div>
    <div class="keys">
      <button v-for="k in KEYS" :key="k" class="key" :class="{ op: ['÷', '×', '−', '+'].includes(k), eq: k === '=', fn: ['AC', '(', ')', '%'].includes(k) }" :aria-label="aria(k)" @click="press(k)">{{ label(k) }}</button>
    </div>
    <div class="foot">
      <button class="w-btn small" :aria-label="t('widgets.calculator.back')" @click="press('⌫')">⌫</button>
      <label class="w-muted hide"><input v-model="s.hideAnswer" type="checkbox" /> {{ t('widgets.calculator.hide') }}</label>
      <ol v-if="s.history.length" class="hist" :aria-label="t('widgets.calculator.history')">
        <li v-for="(h, i) in s.history.slice(0, 3)" :key="i"><button class="h" @click="reuse(h)">{{ h.expr.replace(/\./g, point) }} = {{ fmt(h.result) }}</button></li>
      </ol>
    </div>
  </div>
</template>

<style scoped>
.calc { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; outline: none; }
.calc:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); border-radius: 12px; }
.screen { flex: none; background: #1d2530; color: #fff; border-radius: 2cqmin; padding: 1.5cqmin 3cqmin; text-align: right; min-height: 22cqmin; display: flex; flex-direction: column; justify-content: center; }
.expr { font: 700 clamp(16px, 9cqmin, 64px)/1.15 var(--font-head); overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.res { font: 600 clamp(11px, 5cqmin, 32px)/1.2 var(--font); color: #9fd3ff; min-height: 1.2em; font-variant-numeric: tabular-nums; }
.reveal { font-size: clamp(10px, 3.6cqmin, 18px); background: transparent; color: #fff; border-color: #9fd3ff; }
.keys { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 1fr; gap: 1.5cqmin; }
.key { border-radius: 1.6cqmin; border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink); font: 700 clamp(13px, 6.4cqmin, 40px)/1 var(--font-head); touch-action: manipulation; }
.key:hover { background: var(--cloud); }
.key:active { transform: scale(.97); }
.key.op { background: var(--signal-soft); color: var(--signal-ink); }
.key.fn { background: var(--cloud); }
.key.eq { background: var(--signal); color: #fff; border-color: var(--signal); }
.foot { flex: none; display: flex; align-items: center; gap: 2cqmin; flex-wrap: wrap; }
.small { font-size: clamp(10px, 4cqmin, 22px); }
.hide { display: inline-flex; align-items: center; gap: .3em; font-size: clamp(10px, 3.4cqmin, 18px); }
.hist { flex: 1; min-width: 0; list-style: none; display: flex; gap: 1cqmin; justify-content: flex-end; overflow: hidden; }
.h { font: 600 clamp(9px, 3.2cqmin, 16px)/1 var(--font); color: var(--muted); padding: .35em .5em; border-radius: .4em; background: var(--cloud); white-space: nowrap; font-variant-numeric: tabular-nums; }
</style>
