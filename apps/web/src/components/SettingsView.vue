<script setup>
import AccountCard from './AccountCard.vue';
import TeamsCard from './TeamsCard.vue';
import { defineAsyncComponent as lazyCard } from 'vue';
// only whoever runs the server sees it, so it loads only for them
const AdminCard = lazyCard(() => import('./AdminCard.vue'));
import { account } from '../data/account.js';
import { ref, computed, onMounted } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import { openClassListEditor } from '../kit/classList.js';
import PaletteEditor from './PaletteEditor.vue';
import { importBackup } from '@classroomstack/core/backup';
import { importLegacyZip, importLegacyFiles } from '@classroomstack/core/legacy';
import { downloadBackup as saveBackupZip } from '../data/backups.js';
import { repo, store } from '../data/repo.js';
import { act, toast, friendlyError } from '../data/status.js';
import { useLive } from '../data/live.js';
import { readFileBytes } from '../data/download.js';
import { prefs } from '../data/prefs.js';
import { t, tx, currentLocale } from '../kit/i18n.js';
import { canLinkFolders } from '../data/library.js';
import { autoBackup, chooseBackupFolder, resumeAutoBackup, stopAutoBackup } from '../data/autoBackup.js';

const busy = ref('');
const importMode = ref('merge');
const importInput = ref(null);
const storageInfo = ref(null);

const countsLive = useLive(async () => ({
  classes: (await repo.classes.list()).length,
  stacks: (await repo.stacks.list()).length,
  screens: (await repo.store.list('screens')).length,
  widgets: (await repo.store.list('widgets')).length,
  templates: (await repo.templates.list()).length,
}), ['classes', 'stacks', 'screens', 'widgets', 'templates']);
const counts = computed(() => countsLive.value.value);
const settingsLive = useLive(() => repo.settings.get(), ['settings']);
const settingsDoc = computed(() => settingsLive.value.value || null);
const lastBackup = computed(() => {
  const at = settingsDoc.value && settingsDoc.value.lastBackupAt;
  return at ? new Date(at).toLocaleString(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' }) : null;
});

async function refreshStorage() {
  if (!navigator.storage || !navigator.storage.estimate) return;
  const est = await navigator.storage.estimate();
  const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
  storageInfo.value = { usedMb: ((est.usage || 0) / 1048576).toFixed(1), quotaMb: Math.round((est.quota || 0) / 1048576), persisted };
}
async function askToKeep() {
  if (!navigator.storage || !navigator.storage.persist) return;
  const ok = await navigator.storage.persist();
  toast(ok ? t('settings.kept') : t('settings.notKept'), { kind: ok ? 'success' : 'info' });
  refreshStorage();
}

const setPref = (key, value) => act(null, () => repo.settings.update({ prefs: { [key]: value } }));
// a language brings its usual clock (French Canada writes 13 h 30); the Clock row below can change it
const setLanguage = (locale) => act(null, () => repo.settings.update({ prefs: { locale, timeFormat: locale === 'fr-CA' ? '24h' : '12h' } }));

async function downloadBackup() {
  busy.value = 'export';
  try { await saveBackupZip(); } finally { busy.value = ''; }
}
function pickBackup(mode) {
  if (mode === 'replace' && !window.confirm(t('settings.confirmRestore'))) return;
  importMode.value = mode;
  if (importInput.value) importInput.value.click();
}
async function onBackupFile(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  busy.value = 'import';
  try {
    const r = await importBackup(store, await readFileBytes(file), { mode: importMode.value });
    toast(importMode.value === 'replace'
      ? t('settings.restoredFrom', { n: r.added, date: new Date(r.manifest.createdAt).toLocaleDateString(currentLocale()) })
      : t('settings.addedFrom', { added: r.added, updated: r.updated }), { kind: 'success' });
  } catch (err) {
    toast(err && err.name === 'ValidationError' ? err.message : friendlyError(err), { kind: 'error' });
  } finally { busy.value = ''; }
}
// ---- bring in data from the old Classroom Stack prototype
const legacyInput = ref(null);
const legacyFolderInput = ref(null);
const legacyReport = ref(null);
// The old data folder (data-local) itself: only its records and the owner's own file folders are read.
const OLD_FILE_DIRS = ['images', 'pdf', 'wallpapers', 'stickers', 'media', 'galleries', 'uploads'];
async function onLegacyFolder(e) {
  const chosen = Array.from(e.target.files || []);
  e.target.value = '';
  if (!chosen.length) return;
  busy.value = 'legacy';
  try {
    const files = {};
    for (const f of chosen) {
      const parts = (f.webkitRelativePath || f.name).split('/');
      if ((parts.length === 2 && parts[1].endsWith('.json')) || OLD_FILE_DIRS.includes(parts[1])) files[parts.join('/')] = await readFileBytes(f);
    }
    legacyReport.value = await importLegacyFiles(store, files);
  } catch (err) {
    toast(err && err.name === 'ValidationError' ? err.message : friendlyError(err), { kind: 'error' });
  } finally { busy.value = ''; }
}
async function onLegacyFile(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  busy.value = 'legacy';
  try {
    legacyReport.value = await importLegacyZip(store, await readFileBytes(file));
  } catch (err) {
    toast(err && err.name === 'ValidationError' ? err.message : friendlyError(err), { kind: 'error' });
  } finally { busy.value = ''; }
}
const classesLive = useLive(async () => {
  const classes = await repo.classes.list();
  const lists = await repo.classLists.list();
  const count = (id) => { const l = lists.find((x) => (x.classId || null) === (id || null)); return l ? l.students.length : 0; };
  return [...classes.map((c) => ({ id: c.id, title: c.title, colour: c.colour, count: count(c.id) })), { id: null, title: t('settings.notInClass'), colour: 'var(--faint)', count: count(null) }];
}, ['classes', 'classLists']);
const classRows = computed(() => classesLive.value.value || []);
onMounted(refreshStorage);
</script>

<template>
  <main class="board">
    <div class="board-head">
      <div>
        <h2>{{ t('settings.title') }}</h2>
        <p class="tc-sub">{{ t('settings.subtitle') }}</p>
      </div>
    </div>

    <div class="settings-grid">
      <section class="settings-card">
        <h3>{{ t('settings.look') }}</h3>
        <p class="settings-desc">{{ t('settings.lookHelp') }}</p>
        <PaletteEditor />
      </section>

      <section class="settings-card">
        <h3>{{ t('settings.preferences') }}</h3>
        <label class="settings-row pref">
          <span><span class="settings-title">{{ t('settings.language') }}</span><span class="settings-desc">{{ t('settings.languageHelp') }}</span></span>
          <select :value="prefs.locale" @change="setLanguage($event.target.value)">
            <option value="en-CA">English (Canada)</option>
            <option value="fr-CA">Français (Canada)</option>
          </select>
        </label>
        <label class="settings-row pref">
          <span><span class="settings-title">{{ t('settings.sounds') }}</span><span class="settings-desc">{{ t('settings.soundsHelp') }}</span></span>
          <input type="checkbox" :checked="prefs.sounds" @change="setPref('sounds', $event.target.checked)" />
        </label>
        <label class="settings-row pref">
          <span><span class="settings-title">{{ t('settings.clock') }}</span><span class="settings-desc">{{ t('settings.clockHelp') }}</span></span>
          <select :value="prefs.timeFormat" @change="setPref('timeFormat', $event.target.value)">
            <option value="12h">{{ t('settings.hour12') }}</option>
            <option value="24h">{{ t('settings.hour24') }}</option>
          </select>
        </label>
        <label class="settings-row pref">
          <span><span class="settings-title">{{ t('settings.weekStart') }}</span><span class="settings-desc">{{ t('settings.weekStartHelp') }}</span></span>
          <select :value="String(prefs.weekStart)" @change="setPref('weekStart', Number($event.target.value))">
            <option value="0">{{ t('settings.sunday') }}</option>
            <option value="1">{{ t('settings.monday') }}</option>
          </select>
        </label>
        <label class="settings-row pref">
          <span><span class="settings-title">{{ t('settings.motion') }}</span><span class="settings-desc">{{ t('settings.motionHelp') }}</span></span>
          <select :value="prefs.reducedMotion" @change="setPref('reducedMotion', $event.target.value)">
            <option value="system">{{ t('settings.motionSystem') }}</option>
            <option value="on">{{ t('settings.motionLess') }}</option>
            <option value="off">{{ t('settings.motionFull') }}</option>
          </select>
        </label>
        <label class="settings-row pref">
          <span><span class="settings-title">{{ t('settings.tips') }}</span><span class="settings-desc">{{ t('settings.tipsHelp') }}</span></span>
          <input type="checkbox" :checked="prefs.tips" @change="setPref('tips', $event.target.checked)" />
        </label>
      </section>

      <AccountCard />
      <TeamsCard v-if="account.status === 'signed-in'" />
      <AdminCard v-if="account.status === 'signed-in' && account.user && account.user.admin" />

      <section class="settings-card">
        <h3>{{ t('settings.storage') }}</h3>
        <div class="settings-row">
          <div>
            <div class="settings-title">{{ t('settings.autosave') }}</div>
            <div class="settings-desc">{{ t('settings.autosaveHelp') }}</div>
          </div>
          <span class="pill mint">{{ t('settings.on') }}</span>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-title">{{ t('settings.keep') }}</div>
            <div class="settings-desc" v-if="storageInfo">{{ t('settings.using', { used: storageInfo.usedMb, quota: storageInfo.quotaMb }) }} {{ storageInfo.persisted ? t('settings.agreed') : t('settings.mayClear') }}</div>
          </div>
          <button v-if="storageInfo && !storageInfo.persisted" class="btn-ghost" @click="askToKeep">{{ t('settings.askKeep') }}</button>
          <span v-else-if="storageInfo" class="pill mint">{{ t('settings.keptPill') }}</span>
        </div>
        <div v-if="counts" class="settings-stats">
          <span>{{ t('settings.counts.classes', { n: counts.classes }) }}</span>
          <span>{{ t('settings.counts.stacks', { n: counts.stacks }) }}</span>
          <span>{{ t('settings.counts.screens', { n: counts.screens }) }}</span>
          <span>{{ t('settings.counts.widgets', { n: counts.widgets }) }}</span>
          <span>{{ t('settings.counts.templates', { n: counts.templates }) }}</span>
        </div>
      </section>

      <section class="settings-card">
        <h3>{{ t('settings.legacy') }}</h3>
        <p class="settings-desc">{{ t('settings.legacyHelp') }}</p>
        <div class="acct-buttons">
          <button class="btn-ghost" :disabled="!!busy" @click="legacyInput.click()"><WidgetIcon name="Document" :size="14" />{{ busy === 'legacy' ? t('settings.legacyBusy') : t('settings.legacyChoose') }}</button>
          <button class="btn-ghost" :disabled="!!busy" @click="legacyFolderInput.click()">{{ t('settings.legacyChooseFolder') }}</button>
        </div>
        <input ref="legacyInput" type="file" accept=".zip,application/zip" :aria-label="t('settings.legacyFile')" style="display:none" @change="onLegacyFile">
        <input ref="legacyFolderInput" type="file" webkitdirectory :aria-label="t('settings.legacyFolder')" style="display:none" @change="onLegacyFolder">
        <div v-if="legacyReport" class="legacy-report" role="status">
          <strong>{{ t('settings.broughtIn') }}</strong>
          <span>{{ Object.entries(legacyReport.imported).map(([k, n]) => t('settings.kinds.' + k) + ': ' + n).join(', ') || t('settings.nothingNew') }}</span>
          <template v-if="Object.keys(legacyReport.skipped).length">
            <strong>{{ t('settings.leftOut') }}</strong>
            <span>{{ Object.entries(legacyReport.skipped).map(([k, n]) => tx(k) + ': ' + n).join(', ') }}</span>
          </template>
          <span v-if="legacyReport.alreadyHere">{{ t('settings.alreadyHere', { n: legacyReport.alreadyHere }) }}</span>
          <span v-if="legacyReport.fromTemplates.length">{{ t('settings.fromTemplates', { names: legacyReport.fromTemplates.join(', ') }) }}</span>
        </div>
      </section>

      <section class="settings-card">
        <h3>{{ t('settings.classes') }}</h3>
        <p class="settings-desc">{{ t('settings.classesHelp') }}</p>
        <ul class="class-rows">
          <li v-for="c in classRows" :key="c.id || 'none'">
            <span class="dot" :style="{ background: c.colour }"></span>
            <span class="cname">{{ c.title }}</span>
            <span class="settings-desc">{{ t('classList.count', { n: c.count }) }}</span>
            <button class="btn-ghost" @click="openClassListEditor(c.id, c.title)">{{ t('settings.editStudents') }}</button>
          </li>
        </ul>
      </section>

      <section class="settings-card">
        <h3>{{ t('settings.backups') }}</h3>
        <p class="settings-desc">{{ t('settings.backupsHelp') }}</p>
        <p class="settings-desc">{{ t('settings.moving') }}</p>
        <p class="settings-desc">{{ lastBackup ? t('settings.lastBackup', { when: lastBackup }) : t('settings.noBackup') }}</p>
        <button class="btn-primary" :disabled="!!busy" @click="downloadBackup"><WidgetIcon name="Document" :size="14" />{{ busy === 'export' ? t('settings.preparing') : t('settings.download') }}</button>
        <button class="btn-ghost" :disabled="!!busy" @click="pickBackup('merge')"><WidgetIcon name="Document" :size="14" />{{ t('settings.addFrom') }}</button>
        <button class="btn-ghost" :disabled="!!busy" @click="pickBackup('replace')" style="color:var(--red-ink)"><WidgetIcon name="Document" :size="14" />{{ t('settings.restore') }}</button>
        <input ref="importInput" type="file" accept=".zip,application/zip" :aria-label="t('settings.backupFile')" style="display:none" @change="onBackupFile">
        <div class="auto">
          <div class="settings-title">{{ t('autoBackup.title') }}</div>
          <template v-if="!canLinkFolders"><p class="settings-desc">{{ t('autoBackup.unsupported') }}</p></template>
          <template v-else-if="!settingsDoc || !settingsDoc.autoBackupFolder">
            <p class="settings-desc">{{ t('autoBackup.about') }}</p>
            <button class="btn-ghost" @click="chooseBackupFolder">{{ t('autoBackup.choose') }}</button>
          </template>
          <template v-else>
            <p class="settings-desc">{{ t('autoBackup.on', { folder: settingsDoc.autoBackupFolder }) }} <span v-if="settingsDoc.autoBackupDay">{{ t('autoBackup.last', { day: settingsDoc.autoBackupDay }) }}</span></p>
            <p v-if="autoBackup.state === 'paused'" class="settings-desc warn">{{ t('autoBackup.paused') }}</p>
            <div class="auto-actions">
              <button v-if="autoBackup.state === 'paused'" class="btn-primary" @click="resumeAutoBackup">{{ t('autoBackup.resume') }}</button>
              <button class="btn-ghost" @click="chooseBackupFolder">{{ t('autoBackup.change') }}</button>
              <button class="btn-ghost" @click="stopAutoBackup">{{ t('autoBackup.stop') }}</button>
            </div>
          </template>
        </div>
      </section>


    </div>
  </main>
</template>

<style scoped>
.legacy-report { display: flex; flex-direction: column; gap: 4px; font-size: 13px; background: var(--cloud); border-radius: 10px; padding: 10px 12px; }

.class-rows { list-style: none; display: flex; flex-direction: column; gap: 6px; }
.class-rows li { display: flex; align-items: center; gap: 10px; }
.class-rows .dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.class-rows .cname { flex: 1; font-weight: 600; }
.auto { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; padding-top: 12px; border-top: 1px solid var(--line); }
.auto-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.warn { color: var(--red-ink, #B42318); font-weight: 600; }
.pref { align-items: center; cursor: pointer; }
.pref > span { display: flex; flex-direction: column; gap: 2px; }
.pref select { border: 1px solid var(--line-strong); border-radius: 8px; padding: 6px 8px; font: inherit; font-size: 13px; background: var(--surface); color: var(--ink); }
.pref input[type=checkbox] { width: 20px; height: 20px; accent-color: var(--signal); flex: none; }
</style>
