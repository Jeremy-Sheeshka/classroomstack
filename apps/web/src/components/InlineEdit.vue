<script setup>
import { ref, nextTick } from 'vue';
import { t } from '../kit/i18n.js';
// trigger: 'click' (rename on one click) or 'dblclick' (one click passes through, e.g. to open a card)
const props = defineProps({ value: { type: String, default: '' }, placeholder: { type: String, default: '' }, trigger: { type: String, default: 'click' } });
const emit = defineEmits(['save']);
const editing = ref(false);
const draft = ref('');
const el = ref(null);
function start() {
  draft.value = props.value || '';
  editing.value = true;
  nextTick(() => { if (el.value) { el.value.focus(); el.value.select(); } });
}
function commit() {
  if (!editing.value) return;
  editing.value = false;
  const v = draft.value.trim();
  if (v && v !== props.value) emit('save', v);
}
function cancel() { editing.value = false; }
</script>

<template>
  <span class="inline-edit" :title="trigger === 'dblclick' ? t('common.renameHint') : undefined" @click="trigger === 'click' && ($event.stopPropagation(), start())" @dblclick.stop="start">
    <span v-if="!editing" class="inline-edit-text">{{ value || placeholder }}</span>
    <input v-else ref="el" v-model="draft" class="inline-edit-input" @blur="commit" @keydown.enter.prevent="commit" @keydown.esc.prevent="cancel" @click.stop />
    <svg v-if="!editing" class="inline-edit-pencil" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
  </span>
</template>

<style scoped>
.inline-edit { position: relative; display: inline-flex; align-items: center; gap: 4px; min-width: 0; max-width: 100%; cursor: text; }
.inline-edit-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.inline-edit-pencil { opacity: 0; flex: none; color: var(--muted); transition: opacity .12s; }
.inline-edit:hover .inline-edit-pencil { opacity: .75; }
.inline-edit-input { font: inherit; color: inherit; background: var(--surface); border: 1px solid var(--signal); border-radius: 6px; padding: 1px 6px; outline: none; width: 100%; min-width: 40px; }
</style>
