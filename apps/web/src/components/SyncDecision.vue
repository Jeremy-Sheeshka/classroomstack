<script setup>
// The first time a browser syncs with an account, and both already have work: ask what to do.
// Work from a different account is never mixed in; it has to go from this browser first.
import { ref } from 'vue';
import { sync, signOut } from '../data/account.js';
import { downloadBackup } from '../data/backups.js';
import { t } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';
const dialogCard = ref(null);
useDialogFocus(dialogCard);

const busy = ref(false);
const confirming = ref(false);
async function answer(a) {
  busy.value = true;
  try { await (await import('../data/sync.js')).decide(a); } finally { busy.value = false; }
}
async function leave() {
  await answer('cancel');
  await signOut();
}
</script>

<template>
  <div class="tc-modal">
    <div ref="dialogCard" class="tc-modal-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="sd-title">
      <div class="tc-modal-head"><h3 id="sd-title">{{ sync.decision === 'merge' ? t('account.merge.title') : t('account.other.title') }}</h3></div>
      <div class="tc-modal-body">
        <template v-if="sync.decision === 'merge'">
          <p>{{ t('account.merge.text', { n: sync.localCount }) }}</p>
          <p v-if="confirming" class="warn" role="alert">{{ t('account.merge.replaceWarning') }}
            <button type="button" class="link-btn" @click="downloadBackup">{{ t('account.merge.backupFirst') }}</button>
          </p>
        </template>
        <p v-else>{{ t('account.other.text') }}</p>
      </div>
      <div class="tc-modal-actions">
        <template v-if="sync.decision === 'merge'">
          <button v-if="!confirming" type="button" class="btn-ghost" :disabled="busy" @click="confirming = true">{{ t('account.merge.replace') }}</button>
          <button v-else type="button" class="btn-ghost danger" :disabled="busy" @click="answer('replace')">{{ t('account.merge.replaceConfirm') }}</button>
          <button type="button" class="btn-primary" :disabled="busy" @click="answer('add')">{{ t('account.merge.add') }}</button>
        </template>
        <template v-else>
          <button type="button" class="btn-ghost" :disabled="busy" @click="leave">{{ t('account.signOut') }}</button>
          <button type="button" class="btn-primary" :disabled="busy" @click="answer('switch')">{{ t('account.other.switch') }}</button>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
p { font-size: 14.5px; line-height: 1.5; }
.warn { font-size: 13.5px; color: #8A3A0A; background: #FFF1E7; border: 1px solid #F4C9A8; border-radius: 10px; padding: 8px 10px; }
.danger { color: #B42318; border-color: #FECDCA; }
.link-btn { font-size: 13.5px; color: var(--signal-ink); text-decoration: underline; text-underline-offset: 2px; }
</style>
