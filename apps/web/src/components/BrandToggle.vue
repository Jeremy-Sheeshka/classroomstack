<script setup>
// Brand toggle — the Classroom Stack mark. Clicking cycles the 3 nav-collapse states,
// and the three cards reshuffle with a bouncy spring. The front card is the blue accent
// (--signal, adjustable); the two cards behind are the fixed brand red + yellow.
import { t } from '../kit/i18n.js';
defineProps({ state: { type: Number, default: 0 } });
const emit = defineEmits(['toggle']);
</script>

<template>
  <button class="brand-toggle" :class="'st' + state" :title="t('nav.togglePanels')" :aria-label="t('nav.togglePanels')" @click="emit('toggle')">
    <svg class="bt-mark" viewBox="0 0 200 200" aria-hidden="true">
      <g class="bt-card bt-back"><rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--brand-red)"/></g>
      <g class="bt-card bt-mid"><rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--brand-yellow)"/></g>
      <g class="bt-card bt-front">
        <rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--signal)"/>
        <rect x="-34" y="2" width="68" height="11" rx="5.5" fill="#FDFDFC"/>
        <rect x="-34" y="19" width="48" height="11" rx="5.5" fill="#FDFDFC"/>
      </g>
    </svg>
  </button>
</template>

<style scoped>
.brand-toggle {
  position: fixed; top: 12px; left: 12px; z-index: 70;
  width: 46px; height: 46px; border-radius: 13px;
  background: var(--surface); border: 1px solid var(--line);
  cursor: pointer; display: grid; place-items: center;
  box-shadow: var(--shadow-md);
  transition: transform .18s ease;
}
.brand-toggle:hover { transform: scale(1.05); }
.brand-toggle:active { transform: scale(.96); }

.bt-mark { width: 30px; height: 30px; overflow: visible; }
.bt-card { transform-box: fill-box; transform-origin: center; transition: transform .5s cubic-bezier(.34,1.56,.64,1); }

/* state 0 - open deck: cards fanned */
.st0 .bt-back { transform: translate(86px,90px) rotate(-14deg); }
.st0 .bt-mid  { transform: translate(114px,89px) rotate(12deg); }
.st0 .bt-front{ transform: translate(100px,108px) rotate(-3deg); }

/* state 1 - subnav closed: tightly packed */
.st1 .bt-back { transform: translate(92px,90px) rotate(-19deg); }
.st1 .bt-mid  { transform: translate(110px,89px) rotate(16deg); }
.st1 .bt-front{ transform: translate(101px,107px) rotate(-4deg); }

/* state 2 - all closed: crooked stacked pile */
.st2 .bt-back { transform: translate(98px,104px) rotate(-4deg); }
.st2 .bt-mid  { transform: translate(102px,104px) rotate(3deg); }
.st2 .bt-front{ transform: translate(100px,104px) rotate(-1deg); }
</style>