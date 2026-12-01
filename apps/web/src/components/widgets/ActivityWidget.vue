<script setup>
import { t } from '../../kit/i18n.js';
// Activities are being rebuilt as native Classroom Stack components (progress.md, phase K/W).
// Until an activity exists, its widget shows this card instead of loading anything external.
const props = defineProps({ widget: Object });
const title = (props.widget && props.widget.data && props.widget.data.title) || t('widgets.activity.title');
</script>

<template>
  <div class="activity-missing">
    <strong>{{ title }}</strong>
    <span>{{ t('widgets.activity.missing') }}</span>
  </div>
</template>

<style scoped>
.activity-missing { width: 100%; height: 100%; display: grid; place-content: center; gap: 6px; text-align: center; padding: 16px; color: var(--muted); font-size: 13px; }
.activity-missing strong { color: var(--ink); font-size: 15px; }
</style>
