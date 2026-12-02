<script setup>
// Exit ticket: one question at the end of a lesson. Signed in to a Classroom Stack server, students
// answer on their own devices with a 6-digit code and the answers appear here without names.
// Without one, the question is on the board for answers on paper.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useRoom } from '../../kit/useRoom.js';
import { account } from '../../data/account.js';
import JoinPanel from './parts/JoinPanel.vue';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { question: '', room: '', showAnswers: false });
const editing = ref(!s.question);
const draft = ref(s.question);
const PRESETS = tl('widgets.ticket.presets');
const { room, error, open, update, end } = useRoom(props.widget.id, () => s.room, (code) => { s.room = code || ''; });
const canGoLive = computed(() => account.status === 'signed-in' && !account.offline);
const answers = computed(() => (room.value && room.value.answers) || []);

function openTicket() {
  s.showAnswers = false;
  open({ kind: 'ticket', question: s.question });
}
function ask() {
  const q = draft.value.trim();
  if (!q) return;
  s.question = q;
  editing.value = false;
  if (s.room) { s.showAnswers = false; update({ question: q, clear: true }); }
}
</script>

<template>
  <div class="et">
    <template v-if="editing">
      <label class="et-label">{{ t('widgets.ticket.questionLabel') }}
        <textarea v-model="draft" class="w-input et-edit" maxlength="300" :placeholder="t('widgets.ticket.placeholder')"></textarea>
      </label>
      <div class="et-presets">
        <button v-for="p in PRESETS" :key="p" class="w-btn" @click="draft = p">{{ p }}</button>
      </div>
      <div class="et-actions"><button class="w-btn primary" :disabled="!draft.trim()" @click="ask">{{ t('widgets.ticket.ask') }}</button></div>
    </template>
    <template v-else>
      <div class="et-q">{{ s.question }}</div>
      <template v-if="s.room">
        <JoinPanel :code="s.room" :status="room && !room.open ? t('widgets.ticket.closed') : t('widgets.ticket.count', { n: answers.length })" />
        <p v-if="!s.showAnswers" class="et-note">{{ t('widgets.ticket.held') }}</p>
        <ul v-if="s.showAnswers" class="et-answers" :aria-label="t('widgets.ticket.answers')">
          <li v-for="(a, i) in answers" :key="i">{{ a }}</li>
        </ul>
      </template>
      <p v-else class="et-note">{{ canGoLive ? t('widgets.ticket.liveHelp') : t('widgets.ticket.paper') }}</p>
      <p v-if="error" class="et-note" role="alert">{{ error }}</p>
      <div class="et-actions">
        <button class="w-btn" @click="draft = s.question; editing = true">{{ t('widgets.common.edit') }}</button>
        <template v-if="s.room">
          <button class="w-btn" :aria-pressed="s.showAnswers" @click="s.showAnswers = !s.showAnswers">{{ s.showAnswers ? t('widgets.ticket.hide') : t('widgets.ticket.show') }}</button>
          <button class="w-btn" @click="update({ open: !(room && room.open) })">{{ room && !room.open ? t('widgets.ticket.reopen') : t('widgets.ticket.close') }}</button>
          <button class="w-btn" :disabled="!answers.length" @click="update({ clear: true })">{{ t('widgets.ticket.clear') }}</button>
          <button class="w-btn" @click="end">{{ t('widgets.ticket.end') }}</button>
        </template>
        <button v-else-if="canGoLive" class="w-btn primary" @click="openTicket">📱 {{ t('widgets.ticket.goLive') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.et { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; overflow: hidden; }
.et-label { display: flex; flex-direction: column; gap: .4em; font: 600 clamp(11px, 4cqmin, 22px)/1.2 var(--font); }
.et-edit { width: 100%; min-height: 4em; resize: none; font-size: clamp(12px, 4.6cqmin, 26px); }
.et-presets { display: flex; flex-wrap: wrap; gap: 1.2cqmin; }
.et-presets .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
.et-q { font: 800 clamp(14px, 7cqmin, 52px)/1.15 var(--font-head); color: var(--ink); flex: none; }
.et-note { font-size: clamp(10px, 3.6cqmin, 20px); color: var(--muted); }
.et-answers { list-style: none; flex: 1 1 0; min-height: 0; overflow: auto; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 1.4cqmin; }
.et-answers li { background: #FFF6C9; border: 1px solid #EBD98A; border-radius: .5em; padding: .5em .7em; font: 600 clamp(11px, 4cqmin, 24px)/1.3 var(--font); color: #3D3200; max-width: 100%; overflow-wrap: anywhere; }
.et-actions { display: flex; flex-wrap: wrap; gap: 1.2cqmin; margin-top: auto; flex: none; }
.et-actions .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
</style>
