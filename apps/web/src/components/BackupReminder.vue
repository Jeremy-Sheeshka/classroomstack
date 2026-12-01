<script setup>
// Free mode keeps everything in this browser, which can be cleared. Once there's work a few days
// old, ask (at most weekly) for a backup download. "Not now" waits a week.
import { computed } from 'vue';
import { backupReminder } from '@classroomstack/core';
import { repo } from '../data/repo.js';
import { useLive } from '../data/live.js';
import { act } from '../data/status.js';
import { downloadBackup } from '../data/backups.js';
import { autoBackup, resumeAutoBackup } from '../data/autoBackup.js';
import { t } from '../kit/i18n.js';

const WEEK = 7 * 86400000;
const live = useLive(async () => {
  const settings = await repo.settings.get();
  const stacks = await repo.stacks.list();
  const oldest = stacks.reduce((m, s) => (!m || s.createdAt < m ? s.createdAt : m), null);
  return backupReminder(settings, { now: Date.now(), oldestStackAt: oldest });
}, ['settings', 'stacks']);
const r = computed(() => live.value.value || { show: false, daysSinceBackup: null });
const notNow = () => act(null, () => repo.settings.update({ backupSnoozedUntil: new Date(Date.now() + WEEK).toISOString() }));
</script>

<template>
  <section v-if="autoBackup.state === 'paused'" class="backup-nudge" :aria-label="t('autoBackup.title')">
    <div class="nudge-text"><strong>{{ t('autoBackup.paused') }}</strong></div>
    <div class="nudge-actions"><button class="btn-primary" @click="resumeAutoBackup">{{ t('autoBackup.resume') }}</button></div>
  </section>
  <section v-else-if="r.show" class="backup-nudge" :aria-label="t('backup.region')">
    <div class="nudge-text">
      <strong>{{ r.daysSinceBackup === null ? t('backup.never') : t('backup.daysAgo', { n: r.daysSinceBackup }) }}</strong>
      <span>{{ t('backup.why') }}</span>
    </div>
    <div class="nudge-actions">
      <button class="btn-ghost" @click="notNow">{{ t('backup.notNow') }}</button>
      <button class="btn-primary" @click="downloadBackup">{{ t('backup.now') }}</button>
    </div>
  </section>
</template>

<style scoped>
.backup-nudge { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; padding: 14px 18px; border-radius: 14px; border: 1px solid var(--line-strong); background: var(--surface); box-shadow: var(--shadow-sm); }
.nudge-text { flex: 1; min-width: 260px; display: flex; flex-direction: column; gap: 3px; font-size: 14px; color: var(--muted); }
.nudge-text strong { color: var(--ink); font: 700 15px/1.3 var(--font-head); }
.nudge-actions { display: flex; gap: 8px; }
</style>
