<script setup>
// Keeps one broken widget from taking the screen down with it. If a widget fails while drawing
// itself, it shows a short note with "Try again" and "Remove it", and everything else keeps working.
// A failure inside a button press only shows a toast: the widget itself is still fine.
import { ref, onErrorCaptured } from 'vue';
import { toast } from '../data/status.js';
import { t } from '../kit/i18n.js';

const props = defineProps({ name: { type: String, default: '' } });
const label = () => props.name || t('errors.thisWidget');
const emit = defineEmits(['remove']);
const failed = ref(false);
const attempt = ref(0);
// Vue names where an error happened ("native event handler"); production builds give an error-code link instead.
const IN_HANDLER = /event handler|runtime-[56]$/;

onErrorCaptured((err, _instance, info) => {
  console.error('[classroomstack] widget error:', label(), err, info);
  if (IN_HANDLER.test(String(info))) {
    toast(t('errors.widgetAction', { name: label() }), { kind: 'error' });
  } else {
    failed.value = true;
  }
  return false; // handled here: the rest of the board carries on
});
function retry() { failed.value = false; attempt.value++; }
</script>

<template>
  <div v-if="failed" class="widget-failed" role="alert">
    <strong>{{ t('errors.widgetBroken', { name: label() }) }}</strong>
    <span>{{ t('errors.widgetBrokenText') }}</span>
    <div class="w-row">
      <button class="w-btn" @click="retry">{{ t('errors.tryAgain') }}</button>
      <button class="w-btn" @click="emit('remove')">{{ t('errors.removeIt') }}</button>
    </div>
  </div>
  <slot v-else :attempt="attempt" />
</template>

<style scoped>
.widget-failed { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 12px; text-align: center; color: var(--muted); font-size: clamp(12px, 5cqmin, 18px); }
.widget-failed strong { color: var(--ink); font: 700 clamp(13px, 6cqmin, 22px)/1.2 var(--font-head); }
</style>
