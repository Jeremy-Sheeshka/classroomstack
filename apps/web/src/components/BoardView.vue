<script setup>
import { readableDay } from '../kit/day.js';
import { computed, defineAsyncComponent, ref } from 'vue';
import TeacherTools from './TeacherTools.vue';
import { account, sync } from '../data/account.js';
import WidgetIcon from './WidgetIcon.vue';
import InlineEdit from './InlineEdit.vue';
import { openClassListEditor } from '../kit/classList.js';
import { ui } from '../data/ui.js';
import { t, currentLocale } from '../kit/i18n.js';
import BackupReminder from './BackupReminder.vue';
import CardPreview from './CardPreview.vue';
import { repo } from '../data/repo.js';
import { useLive } from '../data/live.js';
const ShareDialog = defineAsyncComponent(() => import('./ShareDialog.vue'));
const share = ref(null);
async function syncNow() { (await import('../data/sync.js')).runSync(); }
const StackBuilder = defineAsyncComponent(() => import('./StackBuilder.vue'));
const building = ref(new URLSearchParams(location.search).has('build') ? 'blank' : null);
if (building.value) window.history.replaceState(window.history.state, '', location.pathname + '?workspace');

const props = defineProps({ loaded: { type: Boolean, default: true }, stacks: { type: Array, default: () => [] }, classes: { type: Array, default: () => [] }, screenCounts: { type: Object, default: () => ({}) }, lastPlace: Object });
const emit = defineEmits(['open', 'new', 'new-class', 'rename-class', 'rename-stack', 'rename-unit', 'move-stack', 'set-unit', 'set-notes', 'unit-notes', 'present', 'teach']);
// A picture of each stack's first screen for its card.
const previewsLive = useLive(() => repo.stacks.previews(), ['stacks', 'screens', 'widgets']);
const previews = computed(() => previewsLive.value.value || {});
function when(iso) {
  if (!iso) return '';
  const d = new Date(iso), now = new Date();
  const days = Math.round((new Date(now.toDateString()) - new Date(d.toDateString())) / 86400000);
  return days === 0 ? t('home.today') : days === 1 ? t('home.yesterday') : d.toLocaleDateString(currentLocale(), { weekday: 'long', month: 'short', day: 'numeric' });
}
const accent = ['#FFD9C9', '#C9F1DC', '#E3DBFB', '#FCEFC9'];
function colorFor(i) { return accent[i % accent.length]; }
function screenCount(d) { return props.screenCounts[d.id] || 0; }
function groupByUnit(stacks) {
  const units = {};
  for (const d of stacks) { const u = d.unit || ''; (units[u] = units[u] || []).push(d); }
  for (const k in units) units[k].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (a.order || 0) - (b.order || 0)); // pinned first
  const keys = Object.keys(units).sort((a, b) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b)));
  return keys.map((k) => ({ unit: k, stacks: units[k] }));
}
const grouped = computed(() => {
  const byId = {};
  for (const f of props.classes) byId[f.id] = [];
  const ungrouped = [];
  for (const d of props.stacks) { if (d.classId && byId[d.classId]) byId[d.classId].push(d); else ungrouped.push(d); }
  return { classes: props.classes.map((f) => ({ cls: f, stacks: byId[f.id] || [] })), ungrouped };
});
function classNotes(cls) { const n = window.prompt(t('home.notesPrompt', { name: cls.title }), cls.notes || ''); if (n !== null) emit('set-notes', cls, n.trim()); }
function classTitle(fid) { const f = props.classes.find((x) => x.id === fid); return f ? f.title : t('home.notInClass'); }
function setUnit(d) { const u = window.prompt(t('home.unitPrompt'), d.unit || ''); if (u !== null) emit('set-unit', d, u.trim()); }
function unitNotesFor(folder, unit) { return (folder && folder.unitNotes && folder.unitNotes[unit]) || ''; }
function editUnitNotes(folder, unit) { const n = window.prompt(t('home.unitNotesPrompt', { unit }), unitNotesFor(folder, unit)); if (n !== null) emit('unit-notes', folder, unit, n.trim()); }
</script>

<template>
  <main class="board">
    <div class="board-head">
      <div>
        <h2>{{ t('home.title') }}</h2>
        <p v-if="loaded && !stacks.length" class="first-lesson">{{ t('home.firstRunText') }}</p>
      </div>
      <div class="board-head-actions">
        <a class="back-to-tools btn-ghost" href="/?tools">{{ t('toolbox.back') }}</a>
        <button class="btn-ghost" @click="building = 'blank'"><WidgetIcon name="Layout" :size="17" />{{ t('builder.build') }}</button>
        <button class="btn-ghost" @click="emit('new-class')"><WidgetIcon name="plus" :size="14" />{{ t('home.newClass') }}</button>
        <button v-if="loaded" class="btn-primary" @click="emit('new')"><WidgetIcon name="plus" :size="14" />{{ t('home.newStack') }}</button>
      </div>
    </div>

    <ShareDialog v-if="share" :stack-id="share.id" :stack-title="share.title" @close="share = null" />
    <StackBuilder v-if="building" :classes="classes" :sample="building === 'sample'" @open="id => emit('open', id)" @close="building = null" />
    <section v-if="loaded && !stacks.length && !classes.length" class="walkthrough">
      <h3>{{ t('builder.exampleTitle') }}</h3>
      <ol>
        <li v-for="(type, i) in ['fraction-strips', 'fraction-circles', 'timer']" :key="type">
          <div class="sample-screen" aria-hidden="true">
            <svg v-if="type === 'fraction-strips'" viewBox="0 0 200 100" stroke-width="2" stroke-linejoin="round">
              <rect x="10" y="12" width="180" height="34" rx="4" stroke="#2B5CE6" fill="#DFE9FF"/>
              <rect x="10" y="12" width="90" height="34" rx="4" stroke="#2B5CE6" fill="#2B5CE6"/>
              <path d="M10 55H190V89H10Z M55 55V89 M100 55V89 M145 55V89" stroke="#12876A" fill="#D5F6E5"/>
            </svg>
            <svg v-else-if="type === 'fraction-circles'" viewBox="0 0 200 100" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M49 8A42 42 0 0 1 49 92Z" fill="#2B5CE6"/>
              <circle cx="49" cy="50" r="42"/><circle cx="151" cy="50" r="42"/>
              <path d="M151 8V92M109 50H193"/>
            </svg>
            <template v-else>02:00</template>
          </div>
          <span>{{ i + 1 }}</span> {{ t('builder.preview.' + type) }}
        </li>
      </ol>
      <button class="btn-ghost" @click="building = 'sample'">{{ t('builder.try') }}</button>
    </section>
    <BackupReminder />

    <section v-if="lastPlace" class="continue" :aria-label="t('home.continue')">
      <div class="continue-text">
        <span class="continue-label">{{ t('home.continue') }}</span>
        <strong>{{ lastPlace.stack.title }}</strong>
        <span class="continue-meta">{{ lastPlace.screen.title }}<template v-if="lastPlace.stack.lastOpenedAt"> · {{ t('home.opened', { when: when(lastPlace.stack.lastOpenedAt) }) }}</template></span>
      </div>
      <div class="continue-actions">
        <button class="btn-ghost" @click="emit('teach', lastPlace.stack)">{{ t('session.teach') }}</button>
        <button class="btn-ghost" @click="emit('open', lastPlace.stack.id, { screenId: lastPlace.screen.id })">{{ t('home.open') }}</button>
        <button class="btn-primary" @click="emit('present', lastPlace.stack.id, { screenId: lastPlace.screen.id })">{{ t('home.present') }}</button>
      </div>
    </section>
    <TeacherTools v-if="loaded" :returning="!!stacks.length">
      <template v-if="account.status === 'signed-in'">
        <button class="btn-ghost" :disabled="sync.status === 'syncing' || !!sync.decision" @click="syncNow">{{ sync.status === 'syncing' ? t('account.status.syncing') : t('account.syncNow') }}</button>
        <button v-if="lastPlace" class="btn-ghost" :title="lastPlace.stack.title" @click="share = lastPlace.stack">{{ t('desk.share') }}</button>
      </template>
    </TeacherTools>
    <div v-for="c in grouped.classes" :key="c.cls.id" class="class-section">
      <div class="class-head">
        <span class="class-dot" :style="{ background: c.cls.colour || 'var(--signal)' }"></span>
        <h3 class="class-name"><InlineEdit :value="c.cls.title || ''" :placeholder="t('home.classPlaceholder')" @save="(v) => emit('rename-class', c.cls, v)" /></h3>
        <span class="class-count">{{ c.stacks.length }}</span>
        <button class="class-action" :title="t('home.studentsTitle')" :aria-label="t('home.studentsIn', { name: c.cls.title })" @click="openClassListEditor(c.cls.id, c.cls.title)"><WidgetIcon name="Group Maker" :size="13" /></button>
        <button class="class-action" :title="t('home.notesTitle')" :aria-label="t('home.notesFor', { name: c.cls.title })" @click="classNotes(c.cls)"><WidgetIcon name="Note" :size="13" /></button>
        <button class="class-action add" :title="t('home.newInClass')" @click="emit('new', c.cls.id)"><WidgetIcon name="plus" :size="14" /></button>
      </div>
      <div v-if="c.cls.notes" class="class-notes">{{ c.cls.notes }}</div>
      <div v-for="ug in groupByUnit(c.stacks)" :key="c.cls.id + ':' + ug.unit" class="unit-group">
        <div v-if="ug.unit" class="unit-head">
          <span class="unit-title"><InlineEdit :value="ug.unit" @save="(v) => emit('rename-unit', c.cls, ug.unit, v)" /></span>
          <span class="class-count">{{ ug.stacks.length }}</span>
          <button class="unit-action" :title="t('home.unitNotes')" @click="editUnitNotes(c.cls, ug.unit)"><WidgetIcon name="Note" :size="12" /></button>
        </div>
        <div v-if="ug.unit && unitNotesFor(c.cls, ug.unit)" class="unit-notes">{{ unitNotesFor(c.cls, ug.unit) }}</div>
        <div v-if="ug.stacks.length" class="board-grid">
          <div v-for="(d, i) in ug.stacks" :key="d.id" class="deck-card" @click="emit('open', d.id)">
            <button class="deck-thumb" :aria-label="t('home.openNamed', { name: d.title || t('home.untitled') })" :style="{ background: colorFor(i) }" @click.stop="emit('open', d.id)"><CardPreview :preview="previews[d.id] || null" /></button>
            <div class="deck-body">
              <h3><span v-if="d.pinned" class="pin" :title="t('home.pinned')" :aria-label="t('home.pinned')">📌</span><InlineEdit trigger="dblclick" :value="d.title || ''" :placeholder="t('home.untitled')" @save="(v) => emit('rename-stack', d, v)" /></h3>
              <div class="meta"><span v-if="d.lessonId">{{ t('session.tag') }} · </span>{{ readableDay(d.createdAt, { short: true }) }} · {{ t('home.screens', { n: screenCount(d) }) }}</div>
              <button class="unit-badge" @click.stop="setUnit(d)">{{ d.unit || t('home.addUnit') }}</button>
              <div class="deck-foot">
                
                <select class="deck-move" :aria-label="t('home.classFor', { name: d.title || t('home.thisStack') })" @click.stop @change="emit('move-stack', d.id, $event.target.value)">
                  <option :value="d.classId || ''" selected>{{ classTitle(d.classId) }}</option>
                  <option v-for="f in classes" :key="f.id" :value="f.id">{{ f.title }}</option>
                  <option value="">{{ t('home.notInClass') }}</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="c.stacks.length === 0" class="class-empty">{{ t('home.classEmpty') }}</div>
    </div>

    <div v-if="grouped.ungrouped.length" class="class-section">
      <div class="class-head">
        <span class="class-dot" style="background:var(--faint)"></span>
        <h3 class="class-name">{{ t('home.notInClass') }}</h3>
        <span class="class-count">{{ grouped.ungrouped.length }}</span>
      </div>
      <div v-for="ug in groupByUnit(grouped.ungrouped)" :key="'u:' + ug.unit" class="unit-group">
        <div v-if="ug.unit" class="unit-head"><span class="unit-title"><InlineEdit :value="ug.unit" @save="(v) => emit('rename-unit', null, ug.unit, v)" /></span><span class="class-count">{{ ug.stacks.length }}</span></div>
        <div class="board-grid">
          <div v-for="(d, i) in ug.stacks" :key="d.id" class="deck-card" @click="emit('open', d.id)">
            <button class="deck-thumb" :aria-label="t('home.openNamed', { name: d.title || t('home.untitled') })" :style="{ background: colorFor(i) }" @click.stop="emit('open', d.id)"><CardPreview :preview="previews[d.id] || null" /></button>
            <div class="deck-body">
              <h3><span v-if="d.pinned" class="pin" :title="t('home.pinned')" :aria-label="t('home.pinned')">📌</span><InlineEdit trigger="dblclick" :value="d.title || ''" :placeholder="t('home.untitled')" @save="(v) => emit('rename-stack', d, v)" /></h3>
              <div class="meta"><span v-if="d.lessonId">{{ t('session.tag') }} · </span>{{ readableDay(d.createdAt, { short: true }) }} · {{ t('home.screens', { n: screenCount(d) }) }}</div>
              <button class="unit-badge" @click.stop="setUnit(d)">{{ d.unit || t('home.addUnit') }}</button>
              <div class="deck-foot">
                
                <select class="deck-move" :aria-label="t('home.classFor', { name: d.title || t('home.thisStack') })" @click.stop @change="emit('move-stack', d.id, $event.target.value)">
                  <option value="" selected>{{ t('home.notInClass') }}</option>
                  <option v-for="f in classes" :key="f.id" :value="f.id">{{ f.title }}</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="board-foot"><button class="link-btn" @click="ui.deleted = true">{{ t('home.recentlyDeleted') }}</button></div>
  </main>
</template>

<style scoped>
.back-to-tools { display: none; }
:global(.app.sidebar-hidden .back-to-tools) { display: inline-flex; }
.walkthrough { max-width: 860px; margin-bottom: 20px; padding: 20px; background: var(--signal-soft); border-radius: 16px; }
.walkthrough h3 { font: 700 19px/1.3 var(--font-head); }
.walkthrough ol { list-style: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 16px 0; }
.sample-screen { width: 100%; aspect-ratio: 2; display: grid; place-items: center; background: var(--surface); border-radius: 8px; margin-bottom: 10px; font: 800 clamp(26px, 4vw, 54px)/1 var(--font-head); letter-spacing: -.04em; }
.sample-screen svg { width: 84%; }
.walkthrough li { font-size: 14px; font-weight: 550; }
.walkthrough span { display: inline-grid; place-content: center; width: 24px; height: 24px; margin-right: 3px; border-radius: 50%; background: var(--signal-ink); color: white; }
.walkthrough button { min-height: 44px; color: var(--signal-ink); font-weight: 650; }
@media (max-width: 650px) {
  .walkthrough ol { grid-template-columns: 1fr; }
  .sample-screen { display: none; }
  .continue { flex-wrap: wrap; }
}
.first-lesson { max-width: 52ch; margin-top: 6px; color: var(--muted); line-height: 1.5; }
.board-head-actions button { min-height: 44px; }
.board-head-actions { flex: 0 1 auto; flex-wrap: wrap; max-width: 100%; }
.continue { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 20px; margin-bottom: 22px; border-radius: 16px; background: var(--signal-soft); border: 1px solid var(--line); }
.continue-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.continue-label { font-size: 12px; font-weight: 700; color: var(--signal-ink); }
.continue-text strong { font: 700 18px/1.2 var(--font-head); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.continue-meta { font-size: 13px; color: var(--muted); }
.deck-thumb { display: block; width: 100%; }
.deck-thumb:focus-visible { outline-offset: -4px; }
.continue-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.continue-actions button { min-height: 44px; }
.continue { flex-wrap: wrap; }
.continue-text { flex: 1 1 190px; }
.continue-meta { overflow-wrap: anywhere; }
.pin { font-size: .8em; margin-right: 4px; }
</style>
