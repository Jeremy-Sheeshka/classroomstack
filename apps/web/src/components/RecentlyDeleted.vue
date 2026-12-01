<script setup>
// Recently deleted stacks and classes, restorable for 30 days. (Deleted widgets and screens come
// back with Undo straight away.)
import { computed } from 'vue';
import { repo, history } from '../data/repo.js';
import { act, toast } from '../data/status.js';
import { useLive } from '../data/live.js';
import { t } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';
import { ref as dialogRef } from 'vue';
const dialogCard = dialogRef(null);
useDialogFocus(dialogCard);

const emit = defineEmits(['close']);
const live = useLive(() => repo.trash.list(), ['stacks', 'classes', 'screens', 'widgets', 'files', 'classLists']);
const items = computed(() => {
  const tr = live.value.value;
  if (!tr) return [];
  const classIds = new Set(tr.classes.map((c) => c.id));
  return [
    ...tr.classes.map((c) => ({ kind: 'class', id: c.id, title: c.title, when: c.trashedAt })),
    // stacks deleted together with their class come back with the class
    ...tr.stacks.filter((s) => !(s.classId && classIds.has(s.classId))).map((s) => ({ kind: 'stack', id: s.id, title: s.title, when: s.trashedAt })),
  ].sort((a, b) => b.when.localeCompare(a.when));
});
// Everything waiting here, including deleted screens, widgets, pictures and class lists.
const waiting = computed(() => {
  const tr = live.value.value;
  return tr ? Object.values(tr).reduce((n, list) => n + list.length, 0) : 0;
});
async function emptyNow() {
  if (!window.confirm(t('deleted.confirmEmpty'))) return;
  const n = await act(null, () => repo.trash.purgeOlderThan(0));
  if (n === undefined) return;
  history.clear(); // undo can't bring back what's gone for good
  toast(n ? t('deleted.emptied') : t('deleted.alreadyEmpty'), { kind: 'success' });
}
const daysLeft = (iso) => Math.max(0, 30 - Math.floor((Date.now() - Date.parse(iso)) / 86400000));
async function restore(it) {
  const r = await act(it.kind === 'class' ? t('deleted.restoreClass') : t('deleted.restoreStack'), () => (it.kind === 'class' ? repo.classes.restore(it.id) : repo.stacks.restore(it.id)));
  if (r !== undefined) toast(t('deleted.restored', { title: it.title }), { kind: 'success' });
}
</script>

<template>
  <div class="tc-modal" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div ref="dialogCard" class="tc-modal-card" tabindex="-1" role="dialog" aria-labelledby="rd-title">
      <div class="tc-modal-head">
        <h3 id="rd-title">{{ t('deleted.title') }}</h3>
        <button class="tc-modal-x" :aria-label="t('common.close')" @click="emit('close')">×</button>
      </div>
      <div class="tc-modal-body">
        <p class="tc-desc">{{ t('deleted.help') }}</p>
        <ul v-if="items.length" class="rd-list">
          <li v-for="it in items" :key="it.kind + it.id">
            <span class="rd-kind">{{ it.kind === 'class' ? t('deleted.kindClass') : t('deleted.kindStack') }}</span>
            <span class="rd-title">{{ it.title }}</span>
            <span class="rd-days">{{ t('deleted.daysLeft', { n: daysLeft(it.when) }) }}</span>
            <button class="btn-ghost" @click="restore(it)">{{ t('deleted.restore') }}</button>
          </li>
        </ul>
        <div v-else class="tc-hint">{{ t('deleted.nothing') }}</div>
      </div>
      <div v-if="waiting" class="tc-modal-actions rd-empty">
        <span class="tc-desc">{{ t('deleted.emptyHelp') }}</span>
        <button class="btn-ghost danger" @click="emptyNow">{{ t('deleted.emptyNow') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rd-list { list-style: none; display: flex; flex-direction: column; gap: 8px; max-height: 50vh; max-height: 50dvh; overflow: auto; }
.rd-list li { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; }
.rd-kind { font-size: 11px; font-weight: 700; color: var(--muted); width: 3.2em; }
.rd-title { flex: 1; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rd-days { font-size: 12px; color: var(--muted); }
.rd-empty { align-items: center; justify-content: space-between; }
.rd-empty .tc-desc { font-size: 13px; }
</style>
