<script setup>
// Canadian money: tap or drag coins and bills onto the mat and count them, or make change: set a
// price and what was paid, and students put the change on the mat. Cash rounds to the nearest 5¢.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import FitStage from '../../kit/FitStage.vue';
import MoneyPiece from './parts/MoneyPiece.vue';
import { usePieces } from '../../kit/pieces.js';
import { DENOMINATIONS, sizeOf, totalOf, formatMoney, makeChange, smallerChange } from '../../kit/data/money.js';
import { t, currentLocale, decimalMark } from '../../kit/i18n.js';
const money = (cents) => formatMoney(cents, currentLocale());

const props = defineProps({ widget: Object });
const W = 1000, H = 680, TRAY_Y = 470;
const COINS = DENOMINATIONS.filter((d) => d.kind === 'coin').map((d) => d.cents);
const BILLS = DENOMINATIONS.filter((d) => d.kind === 'bill').map((d) => d.cents);
// Tray places: coins centred on one row, bills on the row below.
const TRAY = (() => {
  const at = {};
  const coinW = COINS.reduce((n, c) => n + sizeOf(c).w, 0) + 36 * (COINS.length - 1);
  let x = (W - coinW) / 2;
  for (const c of COINS) { at[c] = { x, y: TRAY_Y + 16 + (84 - sizeOf(c).h) / 2 }; x += sizeOf(c).w + 36; }
  x = (W - (BILLS.length * 168 + 4 * 18)) / 2;
  for (const b of BILLS) { at[b] = { x, y: TRAY_Y + 116 }; x += 168 + 18; }
  return at;
})();

const s = useWidgetState(props, { pieces: [], mode: 'count', showTotal: true, price: 1373, paid: 2000, showAnswer: false });
const stage = ref(null);

const overlaps = (a, b) => { const A = sizeOf(a.kind), B = sizeOf(b.kind); return a.x < b.x + B.w && b.x < a.x + A.w && a.y < b.y + B.h && b.y < a.y + A.h; };
function freeSpot(kind, others) {
  const { w, h } = sizeOf(kind);
  for (let y = 16; y + h <= TRAY_Y - 10; y += 22) for (let x = 16; x + w <= W - 16; x += 22) {
    if (!others.some((o) => overlaps({ kind, x, y }, o))) return { x, y };
  }
  return { x: 16, y: 16 };
}
const addAt = (kind, list) => { const at = freeSpot(kind, list); return [...list, pieces.add(kind, at.x, at.y)]; };
function place(p) {
  const { w, h } = sizeOf(p.kind);
  return { ...p, x: Math.max(4, Math.min(W - w - 4, p.x)), y: Math.max(4, Math.min(TRAY_Y - h - 4, p.y)) };
}
/** Double-tap: trade a piece for the fewest smaller pieces, placed nearby. */
function trade(p) {
  const smaller = smallerChange(p.kind);
  if (!p || !smaller.length) return;
  let list = s.pieces.filter((x) => x.id !== p.id);
  for (const c of smaller) list = addAt(c, list);
  pieces.set(list);
}
const pieces = usePieces(s, stage, { size: sizeOf, place, onTap: (k) => pieces.set(addAt(k, s.pieces)), onDouble: trade });

const onMat = computed(() => totalOf(s.pieces));
const change = computed(() => makeChange({ paid: s.paid, price: s.price }));
// typed with the teacher's decimal mark (3.47 or 3,47); either one is read
const priceText = ref((s.price / 100).toFixed(2).replace('.', decimalMark()));
function setPrice(v) {
  priceText.value = v;
  const cents = Math.round(parseFloat(String(v).replace(',', '.').replace(/[^0-9.]/g, '')) * 100);
  if (Number.isFinite(cents) && cents >= 0 && cents <= 1000000) s.price = cents;
}
const answer = computed(() => change.value.pieces.map((c) => (c < 100 ? t('widgets.money.coin', { n: c }) : t('widgets.money.dollars', { n: c / 100 }))).join(' + '));
const drag = pieces.drag;
const name = (c) => t('widgets.money.names.' + c);
// the dollar sign goes before the amount in English ($5) and after it in French (5 $)
const dollarFirst = computed(() => t('widgets.money.dollars', { n: '' }).trim().startsWith('$'));
</script>

<template>
  <div class="mo">
    <div class="bar">
      <select v-model="s.mode" class="w-input" :aria-label="t('widgets.common.mode')">
        <option value="count">{{ t('widgets.money.modes.count') }}</option>
        <option value="change">{{ t('widgets.money.modes.change') }}</option>
      </select>
      <template v-if="s.mode === 'count'">
        <span class="readout" aria-live="polite">{{ !s.pieces.length ? t('widgets.money.empty') : s.showTotal ? t('widgets.money.total', { amount: money(onMat) }) : t('widgets.money.hidden') }}</span>
        <button class="w-btn" :aria-pressed="!s.showTotal" @click="s.showTotal = !s.showTotal">{{ s.showTotal ? t('widgets.money.hideTotal') : t('widgets.money.showTotal') }}</button>
      </template>
      <template v-else>
        <label class="field">{{ t('widgets.money.price') }} <template v-if="dollarFirst">$</template><input v-keep-typing :value="priceText" class="w-input price" inputmode="decimal" :aria-label="t('widgets.money.price')" @input="setPrice($event.target.value)" /><template v-if="!dollarFirst">$</template></label>
        <label class="field">{{ t('widgets.money.paid') }}
          <select v-model.number="s.paid" class="w-input" :aria-label="t('widgets.money.paid')">
            <option v-for="b in [500, 1000, 2000, 5000, 10000]" :key="b" :value="b">{{ money(b) }}</option>
          </select>
        </label>
      </template>
      <button class="w-btn" :disabled="!pieces.canUndo.value" @click="pieces.undo()">{{ t('widgets.common.undo') }}</button>
      <button class="w-btn" :disabled="!s.pieces.length" @click="pieces.set([])">{{ t('widgets.common.clear') }}</button>
    </div>
    <div v-if="s.mode === 'change'" class="change" aria-live="polite">
      <span v-if="change.change < 0">{{ t('widgets.money.notEnough') }}</span>
      <template v-else>
        <span>{{ t('widgets.money.due', { cash: money(change.price), paid: money(s.paid), change: money(change.change) }) }}</span>
        <span class="mat-total" :class="{ right: onMat === change.change && s.pieces.length }">{{ onMat === change.change && s.pieces.length ? t('widgets.money.right') : t('widgets.money.onMat', { amount: money(onMat) }) }}</span>
        <button class="w-btn" @click="s.showAnswer = !s.showAnswer">{{ t('widgets.money.showAnswer') }}</button>
        <span v-if="s.showAnswer" class="w-muted">{{ t('widgets.money.answer', { pieces: answer || '0' }) }}</span>
      </template>
    </div>
    <div class="stage">
      <FitStage ref="stage" :width="W" :height="H">
        <svg :width="W" :height="TRAY_Y" class="mat" role="img" :aria-label="t('widgets.money.mat')">
          <rect :width="W" :height="TRAY_Y" fill="#F2F6F1" />
          <g v-for="p in s.pieces" :key="p.id" :transform="`translate(${p.x} ${p.y})`" class="piece" :class="{ lifted: drag && drag.id === p.id }" @pointerdown="pieces.pick($event, p)">
            <MoneyPiece :cents="p.kind" />
          </g>
        </svg>
        <div class="tray" data-trash role="group" :aria-label="t('widgets.money.tray')" :style="{ top: TRAY_Y + 'px', height: H - TRAY_Y + 'px' }">
          <button v-for="c in [...COINS, ...BILLS]" :key="c" class="tray-item" :style="{ left: TRAY[c].x + 'px', top: TRAY[c].y - TRAY_Y + 'px' }"
            :aria-label="t('widgets.money.add', { name: name(c) })" @pointerdown="pieces.fromTray($event, c)"
            @keydown.enter.prevent="pieces.set(addAt(c, s.pieces))" @keydown.space.prevent="pieces.set(addAt(c, s.pieces))">
            <svg :width="sizeOf(c).w" :height="sizeOf(c).h"><MoneyPiece :cents="c" /></svg>
          </button>
        </div>
        <svg v-if="drag" class="ghost" :width="sizeOf(drag.kind).w" :height="sizeOf(drag.kind).h" :style="{ left: drag.x + 'px', top: drag.y + 'px' }"><MoneyPiece :cents="drag.kind" /></svg>
      </FitStage>
    </div>
  </div>
</template>

<style scoped>
.mo { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar, .change { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; flex: none; }
.bar .w-btn, .bar .w-input, .change .w-btn { font-size: clamp(10px, 3.2cqmin, 18px); min-height: 2em; padding: .3em .65em; }
.readout { flex: 1 1 10em; font: 800 clamp(12px, 4.6cqmin, 30px)/1.2 var(--font-head); color: var(--ink); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3.2cqmin, 18px)/1 var(--font); color: var(--muted); }
.price { width: 6em; }
.change { font: 600 clamp(10px, 3.4cqmin, 19px)/1.3 var(--font); color: var(--ink); }
.mat-total { font-weight: 800; }
.mat-total.right { color: var(--green-ink); }
.stage { flex: 1; min-height: 0; border-radius: 1.2cqmin; overflow: hidden; border: 1px solid var(--line); }
.mat { position: absolute; left: 0; top: 0; }
.piece { cursor: grab; }
.piece.lifted { opacity: .25; }
.tray { position: absolute; left: 0; width: 1000px; background: #E6EAE4; border-top: 2px dashed #B9C4B4; }
.tray-item { position: absolute; padding: 0; border: none; background: none; cursor: grab; line-height: 0; }
.tray-item:focus-visible { outline: 3px solid var(--signal); outline-offset: 3px; border-radius: 6px; }
.ghost { position: absolute; pointer-events: none; filter: drop-shadow(0 6px 10px rgba(0,0,0,.25)); }
</style>
