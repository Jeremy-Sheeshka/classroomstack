<script setup>
// What a tool shows in the moment its code is still arriving (slow school computers, the first time):
// three dots that pulse (opacity only); with reduced motion, just the dots.
import { t } from '../../kit/i18n.js';
</script>

<template>
  <div class="wl" role="status" :aria-label="t('common.loading')"><span></span><span></span><span></span></div>
</template>

<style scoped>
.wl { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; gap: 1.6cqmin; }
.wl span { width: 2.4cqmin; min-width: 6px; aspect-ratio: 1; border-radius: 50%; background: var(--line-strong); }
@media (prefers-reduced-motion: no-preference) {
  .wl span { animation: wl 1s ease-in-out infinite both; }
  .wl span:nth-child(2) { animation-delay: .15s; }
  .wl span:nth-child(3) { animation-delay: .3s; }
}
@keyframes wl { 0%, 80%, 100% { opacity: .35; } 40% { opacity: 1; } }
</style>
