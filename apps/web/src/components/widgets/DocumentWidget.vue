<script setup>
// Document: a longer note or reading. Text size follows the widget size.
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';
const props = defineProps({ widget: Object });
const s = useWidgetState(props, { text: '' }, { wait: 600 });
</script>

<template>
  <textarea v-model="s.text" class="doc" :placeholder="t('widgets.document.placeholder')" :aria-label="t('widgets.document.label')"></textarea>
</template>

<style scoped>
.doc { width: 100%; height: 100%; border: none; outline: none; resize: none; background: none; padding: 4cqmin 5cqmin; font: 500 clamp(12px, 4.6cqmin, 40px)/1.45 var(--font); color: var(--ink); }
</style>
