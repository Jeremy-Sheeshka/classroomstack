<script setup>
import { inject } from 'vue';
import ParticipationWidget from '../ParticipationWidget.vue';
import { t } from '../../../kit/i18n.js';

defineOptions({ inheritAttrs: false });
defineProps({ widget: Object });
const classFacing = inject('classFacing', false);
</script>

<template>
  <div v-if="classFacing" class="participation-prompt"><p>{{ t('widgets.participation.prompt') }}</p></div>
  <!-- Keep the desk's pending invitation and Undo when the teacher returns from Present. -->
  <KeepAlive><ParticipationWidget v-if="!classFacing" :widget="widget" /></KeepAlive>
</template>

<style scoped>
.participation-prompt { height: 100%; display: grid; align-content: center; padding: 8cqmin; background: var(--signal-soft); color: var(--signal-ink); }
.participation-prompt p { max-width: 30ch; margin: 0 auto; font: 700 clamp(16px, 8cqmin, 56px)/1.22 var(--font-head); text-wrap: balance; }
</style>
