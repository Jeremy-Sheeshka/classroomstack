<script setup>
import { ref } from 'vue';
import { TEACHING_GROUPS } from '@classroomstack/catalog';
import { t } from '../kit/i18n.js';

defineProps({ soloOnly: Boolean });
const query = defineModel('query', { required: true });
const category = defineModel('category', { required: true });
const input = ref(null);
defineExpose({ focus: () => input.value?.focus() });
function clear() {
  query.value = '';
  category.value = '';
  input.value.focus();
}
</script>

<template>
  <div class="filters" role="search" :aria-label="t('dock.findTool')">
    <div class="find">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <input ref="input" v-model="query" :placeholder="t('dock.findPlaceholder')" :aria-label="t('dock.findTool')" autocomplete="off" />
      <button v-if="query || category" :aria-label="t('toolbox.clear')" @click="clear">×</button>
    </div>
    <select v-model="category" :aria-label="t('toolbox.filter')">
      <option value="">{{ t('toolbox.all') }}</option>
      <option v-for="g in TEACHING_GROUPS.filter(group => !soloOnly || !group.onStack)" :key="g.id" :value="g.id">{{ t('toolbox.group.' + g.id) }}</option>
    </select>
  </div>
</template>

<style scoped>
.filters { display: flex; gap: 8px; min-width: 0; }
.find, select { color: var(--ink); background: var(--surface); border-radius: 10px; border: 1px solid var(--line-strong); min-width: 0; min-height: 44px; }
.find { display: flex; align-items: center; flex: 1; gap: 8px; padding-left: 12px; }
.find:focus-within { outline: 2px solid var(--signal); outline-offset: 1px; }
.find svg { color: var(--muted); flex: none; }
input { border: 0; min-width: 0; flex: 1; background: transparent; font-size: 16px; color: inherit; outline: none; align-self: stretch; }
input::placeholder { color: var(--muted); }
button { width: 42px; align-self: stretch; font-size: 23px; }
select { width: min(42%, 200px); padding: 0 8px; font-size: 14px; font-weight: 550; text-overflow: ellipsis; }
</style>
