<script setup>
// Stylised Canadian play money, drawn here (no real coin or bank-note designs): coins in their metal
// colours at true relative sizes, the 11-sided loonie and two-tone toonie, and bills in their colours.
import { computed } from 'vue';
import { COIN_SIZE, BILL } from '../../../kit/data/money.js';
import { t, tl } from '../../../kit/i18n.js';

const PLAY = tl('widgets.money.play'); // printed on the bills: PLAY MONEY
const props = defineProps({ cents: { type: Number, required: true } });
const BILL_COLOUR = { 500: ['#3E6FC9', '#9DB8EA'], 1000: ['#7A4FB5', '#C3A9E6'], 2000: ['#3F8F51', '#A9D8B4'], 5000: ['#C0452F', '#F0AFA2'], 10000: ['#9A6A3C', '#DDBC97'] };
const isBill = computed(() => props.cents >= 500);
const d = computed(() => COIN_SIZE[props.cents] || 64);
const label = computed(() => (props.cents < 100 ? t('widgets.money.coin', { n: props.cents }) : t('widgets.money.dollars', { n: props.cents / 100 })));
// The loonie's eleven sides.
const loonie = computed(() => Array.from({ length: 11 }, (_, i) => {
  const a = (i / 11) * Math.PI * 2 - Math.PI / 2, r = d.value / 2;
  return `${r + r * Math.cos(a)},${r + r * Math.sin(a)}`;
}).join(' '));
</script>

<template>
  <g v-if="isBill">
    <rect :width="BILL.w" :height="BILL.h" rx="6" :fill="BILL_COLOUR[cents][0]" stroke="rgba(0,0,0,.25)" />
    <rect x="7" y="7" :width="BILL.w - 14" :height="BILL.h - 14" rx="4" fill="none" :stroke="BILL_COLOUR[cents][1]" stroke-width="2" />
    <circle :cx="BILL.w - 38" :cy="BILL.h / 2" r="22" :fill="BILL_COLOUR[cents][1]" opacity=".6" />
    <text x="16" :y="BILL.h / 2 + 13" class="bill-num" fill="#fff">{{ label }}</text>
    <text :x="BILL.w - 38" :y="BILL.h / 2 + 4" text-anchor="middle" class="bill-small" fill="#fff">{{ PLAY[0] }}</text>
    <text :x="BILL.w - 38" :y="BILL.h / 2 + 14" text-anchor="middle" class="bill-small" fill="#fff">{{ PLAY[1] }}</text>
  </g>
  <g v-else-if="cents === 100">
    <polygon :points="loonie" fill="#D6A936" stroke="#9a7413" stroke-width="2" />
    <circle :cx="d / 2" :cy="d / 2" :r="d / 2 - 9" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.5" />
    <text :x="d / 2" :y="d / 2 + 8" text-anchor="middle" class="coin-num" fill="#5c4407">{{ label }}</text>
  </g>
  <g v-else-if="cents === 200">
    <circle :cx="d / 2" :cy="d / 2" :r="d / 2 - 1" fill="#C5CBD3" stroke="#7d848f" stroke-width="2" />
    <circle :cx="d / 2" :cy="d / 2" :r="d / 2 - 15" fill="#D6A936" stroke="#9a7413" stroke-width="1.5" />
    <text :x="d / 2" :y="d / 2 + 8" text-anchor="middle" class="coin-num" fill="#5c4407">{{ label }}</text>
  </g>
  <g v-else>
    <circle :cx="d / 2" :cy="d / 2" :r="d / 2 - 1" fill="#C5CBD3" stroke="#7d848f" stroke-width="2" />
    <circle :cx="d / 2" :cy="d / 2" :r="d / 2 - 6" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.5" />
    <text :x="d / 2" :y="d / 2 + 7" text-anchor="middle" class="coin-num" fill="#3c424b">{{ label }}</text>
  </g>
</template>

<style scoped>
.coin-num { font: 800 20px var(--font-head); }
.bill-num { font: 800 34px var(--font-head); }
.bill-small { font: 800 8px var(--font); letter-spacing: .06em; }
</style>
