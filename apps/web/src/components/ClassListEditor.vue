<script setup>
// Edit the students in a class: paste names one per line (or a column from a spreadsheet).
import { ref, watch, computed, nextTick } from 'vue';
import { parseNames } from '@classroomstack/core';
import { repo } from '../data/repo.js';
import { act, toast } from '../data/status.js';
import { classListEditor, listFor } from '../kit/classList.js';
import { t } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';

const text = ref('');
const absent = ref(new Set());
const existing = ref(null);
const area = ref(null);
const card = ref(null);
const loading = ref(false);
useDialogFocus(card); // back to the button that opened it, after

watch(() => classListEditor.open, async (open) => {
  if (!open) return;
  loading.value = true; // nothing typed before the saved names arrive gets written over
  try {
    existing.value = await listFor(classListEditor.classId);
    text.value = existing.value ? existing.value.students.map((s) => s.name).join('\n') : '';
    absent.value = new Set(existing.value ? existing.value.students.filter((s) => s.hidden).map((s) => s.name.toLowerCase()) : []);
  } finally {
    loading.value = false;
  }
  nextTick(() => area.value && area.value.focus());
});

const names = computed(() => parseNames(text.value));
function close() { classListEditor.open = false; }

async function save() {
  // Each student whose name is still here keeps everything about them, from the list as it's stored now
  // (setNames), so a profile change made while the editor was open stays.
  const title = classListEditor.className || t('classList.defaultName');
  const r = await act(t('classList.editLabel'), async () => {
    const list = existing.value || (await repo.classLists.create({ title, classId: classListEditor.classId, names: [] }));
    return repo.classLists.setNames(list.id, names.value);
  });
  if (r) { toast(t('classList.saved', { n: names.value.length }), { kind: 'success' }); close(); }
}
</script>

<template>
  <div v-if="classListEditor.open" class="tc-modal" @click.self="close" @keydown.esc="close">
    <div ref="card" class="tc-modal-card" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="cle-title">
      <div class="tc-modal-head">
        <h3 id="cle-title">{{ classListEditor.className ? t('classList.titleIn', { name: classListEditor.className }) : t('classList.title') }}</h3>
        <button class="tc-modal-x" :aria-label="t('common.close')" @click="close">×</button>
      </div>
      <div class="tc-modal-body">
        <p class="tc-desc">{{ t('classList.help') }}</p>
        <textarea ref="area" v-model="text" :readonly="loading" class="cle-text" rows="12" :placeholder="t('classList.placeholder')" :aria-label="t('classList.namesLabel')"></textarea>
        <div class="tc-hint">{{ t('classList.count', { n: names.length }) }}</div>
      </div>
      <div class="tc-modal-actions">
        <button class="btn-ghost" @click="close">{{ t('common.cancel') }}</button>
        <button class="btn-primary" @click="save">{{ t('classList.save') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cle-text { width: 100%; border: 1px solid var(--line-strong); border-radius: 10px; padding: 10px 12px; font-size: 15px; line-height: 1.5; outline: none; resize: vertical; }
.cle-text:focus { border-color: var(--signal); }
</style>
