<script setup>
// "Paste a link" prompt used by link-based widgets until they have one.
import { ref } from 'vue';
import { t } from './i18n.js';
const props = defineProps({ label: { type: String, default: '' }, hint: { type: String, default: '' }, placeholder: { type: String, default: 'https://' } });
const emit = defineEmits(['save']);
const draft = ref('');
function save() {
  let u = draft.value.trim();
  if (!u) return;
  if (!/^[a-z]+:\/\//i.test(u) && !u.startsWith('data:')) u = 'https://' + u;
  emit('save', u);
  draft.value = '';
}
void props;
</script>

<template>
  <div class="w-fill">
    <div class="w-label">{{ label || t('widgets.common.pasteLink') }}</div>
    <div class="w-row" style="width:100%">
      <input v-model="draft" class="w-input" style="flex:1" :placeholder="placeholder" :aria-label="label || t('widgets.common.pasteLink')" @keydown.enter="save" />
      <button class="w-btn primary" :disabled="!draft.trim()" @click="save">{{ t('widgets.common.show') }}</button>
    </div>
    <div v-if="hint" class="w-muted">{{ hint }}</div>
  </div>
</template>
