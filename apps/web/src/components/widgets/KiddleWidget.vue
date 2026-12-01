<script setup>
// Kid-safe search: type a question together and open the results of a kid-friendly search engine
// in a new tab (we link to it; we don't show other sites inside Classroom Stack).
import { ref } from 'vue';
import { t } from '../../kit/i18n.js';
const q = ref('');
function search() {
  const query = q.value.trim();
  if (query) window.open('https://www.kiddle.co/s.php?q=' + encodeURIComponent(query), '_blank', 'noopener,noreferrer');
}
</script>

<template>
  <div class="w-fill">
    <div class="w-label">{{ t('widgets.kiddle.title') }}</div>
    <div class="w-row" style="width:100%">
      <input v-model="q" class="w-input" style="flex:1" :placeholder="t('widgets.kiddle.placeholder')" :aria-label="t('widgets.kiddle.label')" @keydown.enter="search" />
      <button class="w-btn primary" :disabled="!q.trim()" @click="search">{{ t('widgets.kiddle.search') }}</button>
    </div>
    <div class="w-muted">{{ t('widgets.kiddle.help') }}</div>
  </div>
</template>
