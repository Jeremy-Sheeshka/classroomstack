<script setup>
// Lock: freeze this screen so nothing moves or changes while students use the smartboard.
// Only this button still works while locked. The lock is saved with the screen.
import { useWidgetState } from '../../kit/widgetState.js';
import { saveWidgetData } from '../../data/widgetData.js';
import { t } from '../../kit/i18n.js';
const props = defineProps({ widget: Object });
const s = useWidgetState(props, { locked: false });
function toggle() { s.locked = !s.locked; saveWidgetData(props.widget, { locked: s.locked }); }
</script>

<template>
  <button class="lock w-fill" :class="{ on: s.locked }" :aria-pressed="s.locked" @click="toggle">
    <span class="icon" aria-hidden="true">{{ s.locked ? '🔒' : '🔓' }}</span>
    <span class="txt">{{ s.locked ? t('widgets.lock.locked') : t('widgets.lock.tap') }}</span>
  </button>
</template>

<style scoped>
.lock { background: #15171f; color: #fff; }
.lock.on { background: var(--signal-ink); }
.icon { font-size: min(30cqw, 40cqh); line-height: 1; }
.txt { font: 800 clamp(11px, 6cqmin, 40px)/1.2 var(--font-head); }
</style>
