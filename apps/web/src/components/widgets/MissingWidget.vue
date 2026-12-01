<script setup>
import { t } from '../../kit/i18n.js';
// Shown for a widget type this version of Classroom Stack doesn't know (e.g. from a newer backup).
defineProps({ widget: Object });
</script>

<template>
  <div class="missing-widget">
    <strong>{{ t('widgets.missing.title') }}</strong>
    <span>{{ t('widgets.missing.help') }}</span>
    <span class="type">{{ t('widgets.missing.type', { type: widget && widget.type }) }}</span>
  </div>
</template>

<style scoped>
.missing-widget { width: 100%; height: 100%; display: grid; place-content: center; gap: 4px; text-align: center; padding: 12px; color: var(--muted); font-size: 12px; }
.missing-widget strong { color: var(--ink); font-size: 13px; text-wrap: balance; }
.missing-widget span { text-wrap: pretty; }
.missing-widget .type { font-size: 11px; }
</style>
