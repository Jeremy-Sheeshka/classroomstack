<script setup>
// Someone shared a stack (a ?share= link, or a team's library): preview it, then add a copy to my
// stacks. No account is needed.
import { ref, computed, onMounted } from 'vue';
import { previewOfTemplate } from '@classroomstack/core';
import CardPreview from './CardPreview.vue';
import { openShare, addShared } from '../data/share.js';
import { act, toast } from '../data/status.js';
import { t } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';
const dialogCard = ref(null);
useDialogFocus(dialogCard);

const props = defineProps({ shareId: String });
const emit = defineEmits(['close', 'open']);
const share = ref(null);
const error = ref('');
const busy = ref(false);
const screens = computed(() => (share.value ? share.value.payload.screens.map((s) => s.title) : []));

onMounted(async () => {
  try { share.value = await openShare(props.shareId); } catch (e) { error.value = e && e.message ? e.message : t('account.offline'); }
});
async function add() {
  busy.value = true;
  const stack = await act(t('share.addUndo', { title: share.value.title }), () => addShared(share.value));
  busy.value = false;
  if (stack) {
    toast(t('share.added', { title: share.value.title }), { kind: 'success' });
    emit('open', stack.id);
  }
}
</script>

<template>
  <div class="tc-modal" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div ref="dialogCard" class="tc-modal-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="sp-title">
      <div class="tc-modal-head">
        <h3 id="sp-title">{{ share ? share.title : t('share.opening') }}</h3>
        <button class="tc-modal-x" :aria-label="t('common.close')" @click="emit('close')">×</button>
      </div>
      <div class="tc-modal-body">
        <p v-if="error" class="sp-error" role="alert">{{ error }}</p>
        <template v-else-if="share">
          <p class="sp-help">{{ t('share.previewHelp') }}</p>
          <div class="sp-preview"><CardPreview :preview="previewOfTemplate(share.payload)" /></div>
          <p class="sp-screens">{{ t('share.screens', { n: screens.length }) }}: {{ screens.join(' · ') }}</p>
        </template>
      </div>
      <div class="tc-modal-actions">
        <button class="btn-ghost" @click="emit('close')">{{ t('common.close') }}</button>
        <button v-if="share" class="btn-primary" :disabled="busy" @click="add">{{ t('share.add') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sp-help { font-size: 14px; color: var(--muted); }
.sp-preview { height: 150px; border-radius: 12px; overflow: hidden; border: 1px solid var(--line); }
.sp-screens { font-size: 13.5px; color: var(--ink); }
.sp-error { font-size: 14px; color: #B42318; }
</style>
