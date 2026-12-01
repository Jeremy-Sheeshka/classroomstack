<script setup>
// Share this stack: by link (anyone with it can add a copy), or into a team's library too.
import { ref, onMounted, nextTick } from 'vue';
import { api, allows } from '../data/account.js';
import { shareStack } from '../data/share.js';
import { t } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';
const dialogCard = ref(null);
useDialogFocus(dialogCard);

const props = defineProps({ stackId: String, stackTitle: String });
const emit = defineEmits(['close']);
const title = ref(props.stackTitle || '');
const teamId = ref('');
const teams = ref([]);
const busy = ref(false);
const error = ref('');
const link = ref('');
const copied = ref(false);
const linkInput = ref(null);

onMounted(async () => {
  try { teams.value = (await api('GET', '/teams')).teams; } catch { teams.value = []; }
});
async function share() {
  error.value = '';
  busy.value = true;
  try {
    link.value = (await shareStack(props.stackId, { title: title.value.trim() || props.stackTitle, teamId: teamId.value || null })).url;
    await nextTick();
    if (linkInput.value) linkInput.value.select();
  } catch (e) {
    error.value = e && e.message ? e.message : t('account.offline');
  } finally {
    busy.value = false;
  }
}
// Google Classroom's own share page, with the link filled in (it opens in a new tab; nothing is sent until the teacher posts it).
const classroomLink = () => `https://classroom.google.com/share?url=${encodeURIComponent(link.value)}&title=${encodeURIComponent(title.value.trim() || props.stackTitle || '')}`;
async function copy() {
  try { await navigator.clipboard.writeText(link.value); copied.value = true; } catch { if (linkInput.value) linkInput.value.select(); }
}
</script>

<template>
  <div class="tc-modal" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div ref="dialogCard" class="tc-modal-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="share-title">
      <div class="tc-modal-head">
        <h3 id="share-title">{{ t('share.title') }}</h3>
        <button class="tc-modal-x" :aria-label="t('common.close')" @click="emit('close')">×</button>
      </div>
      <div class="tc-modal-body">
        <template v-if="!link">
          <p class="sh-help">{{ t('share.help') }}</p>
          <label class="sh-field">{{ t('share.name') }}<input v-model="title" maxlength="160" /></label>
          <label v-if="teams.length" class="sh-field">{{ t('share.who') }}
            <select v-model="teamId">
              <option value="">{{ t('share.anyone') }}</option>
              <option v-for="tm in teams" :key="tm.id" :value="tm.id">{{ t('share.team', { team: tm.name }) }}</option>
            </select>
          </label>
          <p class="sh-private">🔒 {{ t('share.private') }}</p>
          <p v-if="!allows('sharing')" class="sh-error" role="alert">{{ t('share.needsPro') }}</p>
          <p v-if="error" class="sh-error" role="alert">{{ error }}</p>
        </template>
        <template v-else>
          <p class="sh-help">{{ teamId ? t('share.doneTeam') : t('share.done') }}</p>
          <label class="sh-field">{{ t('share.link') }}<input ref="linkInput" :value="link" readonly @focus="$event.target.select()" /></label>
          <p v-if="copied" class="sh-help" role="status">{{ t('share.copied') }}</p>
          <a class="sh-classroom" :href="classroomLink()" target="_blank" rel="noopener">{{ t('share.toClassroom') }}</a>
        </template>
      </div>
      <div class="tc-modal-actions">
        <template v-if="!link">
          <button class="btn-ghost" @click="emit('close')">{{ t('common.cancel') }}</button>
          <button class="btn-primary" :disabled="busy || !allows('sharing')" @click="share">{{ t('share.go') }}</button>
        </template>
        <template v-else>
          <button class="btn-ghost" @click="copy">{{ t('share.copy') }}</button>
          <button class="btn-primary" @click="emit('close')">{{ t('share.finish') }}</button>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sh-help { font-size: 14px; color: var(--muted); line-height: 1.45; }
.sh-field { display: flex; flex-direction: column; gap: 5px; font: 600 13.5px/1.2 var(--font); color: var(--ink); }
.sh-field input, .sh-field select { font: 500 15px/1.3 var(--font); padding: 9px 11px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--surface); color: var(--ink); }
.sh-private { font-size: 13px; color: var(--muted); background: var(--cloud); border-radius: 10px; padding: 8px 10px; }
.sh-error { font-size: 13.5px; color: #B42318; }
.sh-classroom { font-size: 13.5px; color: var(--signal-ink); text-decoration: underline; text-underline-offset: 2px; align-self: flex-start; }
</style>
