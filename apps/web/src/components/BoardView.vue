<script setup>
import { readableDay } from '../kit/day.js';
import { computed, shallowRef, watch, defineAsyncComponent } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import InlineEdit from './InlineEdit.vue';
import { openClassListEditor } from '../kit/classList.js';
import { loadStarterTemplates } from '../starterTemplates.js';
import { ui } from '../data/ui.js';
import { t, tx, currentLocale } from '../kit/i18n.js';
import { localPayload } from '../templates.js';
import BackupReminder from './BackupReminder.vue';
import TipLine from './TipLine.vue';
import CardPreview from './CardPreview.vue';
import TodayPanel from './TodayPanel.vue';
// Get your room ready: only for a teacher who has started (it loads on its own, off the first screen).
const GetReady = defineAsyncComponent(() => import('./GetReady.vue'));
import { previewOfTemplate } from '@classroomstack/core';
import { repo } from '../data/repo.js';
import { useLive } from '../data/live.js';
const props = defineProps({ loaded: { type: Boolean, default: true }, stacks: { type: Array, default: () => [] }, classes: { type: Array, default: () => [] }, screenCounts: { type: Object, default: () => ({}) }, lastPlace: Object });
const emit = defineEmits(['open', 'new', 'new-class', 'rename-class', 'rename-stack', 'rename-unit', 'move-stack', 'set-unit', 'set-notes', 'unit-notes', 'use-template', 'present', 'nav']);
// Two examples on first visit. The full collection lives in Templates.
const FIRST_RUN_IDS = ['daily-morning-meeting', 'stem-paper-bridge'];
const firstRunShown = computed(() => props.loaded && props.stacks.length === 0);
const starters = shallowRef([]);
watch(firstRunShown, (on) => {
  if (on && !starters.value.length) loadStarterTemplates().then((list) => { starters.value = list; }, (e) => console.error('[classroomstack] starter templates', e));
}, { immediate: true });
const FIRST_RUN = computed(() => starters.value.filter((x) => FIRST_RUN_IDS.includes(x.id)));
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
        <p class="tc-sub">{{ t('home.subtitle') }}</p>
      </div>
      <div class="board-head-actions">
        <button class="btn-ghost" @click="emit('new-class')"><WidgetIcon name="plus" :size="14" />{{ t('home.newClass') }}</button>
        <button v-if="loaded && !firstRunShown" class="btn-primary" @click="emit('new')"><WidgetIcon name="plus" :size="14" />{{ t('home.newStack') }}</button>
      </div>
    </div>

    <BackupReminder />

    <TodayPanel :stacks="stacks" @open="(id) => emit('open', id)" @present="(id) => emit('present', id)">
    <section v-if="lastPlace" class="continue" :aria-label="t('home.continue')">
      <div class="continue-text">
        <span class="continue-label">{{ t('home.continue') }}</span>
        <strong>{{ lastPlace.stack.title }}</strong>
        <span class="continue-meta">{{ lastPlace.screen.title }}<template v-if="lastPlace.stack.lastOpenedAt"> · {{ t('home.opened', { when: when(lastPlace.stack.lastOpenedAt) }) }}</template></span>
      </div>
      <div class="continue-actions">
        <button class="btn-ghost" @click="emit('open', lastPlace.stack.id, { screenId: lastPlace.screen.id })">{{ t('home.open') }}</button>
        <button class="btn-primary" @click="emit('present', lastPlace.stack.id, { screenId: lastPlace.screen.id })">{{ t('home.present') }}</button>
      </div>
    </section>
    <template #resume>
      <button v-if="lastPlace && !lastPlace.isFirst" class="link-btn resume-screen" @click="emit('open', lastPlace.stack.id, { screenId: lastPlace.screen.id })">{{ t('home.resumeScreen', { screen: lastPlace.screen.title, stack: lastPlace.stack.title }) }}</button>
    </template>
    </TodayPanel>

    <section v-if="firstRunShown" class="first-run" aria-labelledby="first-run-title">
      <div class="first-lesson">
        <h3 id="first-run-title">{{ t('home.firstRunTitle') }}</h3>
        <p>{{ t('home.firstRunText') }}</p>
        <button class="btn-primary" @click="emit('new')"><WidgetIcon name="plus" :size="16" />{{ t('home.newStack') }}</button>
      </div>
      <h3 class="examples-title">{{ t('home.exampleStacks') }}</h3>
      <div class="first-grid">
        <button v-for="tpl in FIRST_RUN" :key="tpl.id" class="first-card" @click="emit('use-template', tpl)">
          <CardPreview :preview="previewOfTemplate(localPayload(tpl))" />
          <strong>{{ tx(tpl.name) }}</strong>
          <span>{{ tx(tpl.description) }}</span>
        </button>
      </div>
    </section>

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
              <div class="meta">{{ readableDay(d.createdAt, { short: true }) }} · {{ t('home.screens', { n: screenCount(d) }) }}</div>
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
              <div class="meta">{{ readableDay(d.createdAt, { short: true }) }} · {{ t('home.screens', { n: screenCount(d) }) }}</div>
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
    <GetReady v-if="loaded && stacks.length > 0" @nav="(id) => emit('nav', id)" />
    <TipLine />
    <div class="board-foot"><button class="link-btn" @click="ui.deleted = true">{{ t('home.recentlyDeleted') }}</button></div>
  </main>
</template>

<style scoped>
.continue { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 20px; margin-bottom: 22px; border-radius: 16px; background: var(--signal-soft); border: 1px solid var(--line); }
.continue-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.continue-label { font-size: 12px; font-weight: 700; color: var(--signal-ink); }
.continue-text strong { font: 700 18px/1.2 var(--font-head); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.continue-meta { font-size: 13px; color: var(--muted); }
.deck-thumb { display: block; width: 100%; }
.deck-thumb:focus-visible { outline-offset: -4px; }
.continue-actions { display: flex; gap: 8px; flex: none; }
.resume-screen { margin-top: 8px; text-align: start; }
.first-lesson { padding: clamp(18px, 3vw, 32px); border: 1px solid var(--line); border-radius: 18px; background: var(--signal-soft); }
.first-lesson h3 { font: 700 clamp(22px, 3vw, 32px)/1.15 var(--font-head); color: var(--ink); }
.first-lesson p { max-width: 52ch; margin: 8px 0 16px; color: var(--ink); line-height: 1.5; }
.first-lesson .btn-primary { min-height: 44px; }
.examples-title { font: 700 18px/1.2 var(--font-head); margin: 24px 0 12px; }
.first-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); max-width: 720px; gap: 12px; margin-bottom: 22px; }
.first-card { display: flex; flex-direction: column; gap: 6px; text-align: left; padding: 16px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); box-shadow: var(--shadow-sm); }
.first-card:hover { border-color: var(--signal); box-shadow: var(--shadow-md); }
.first-card strong { font: 700 16px/1.2 var(--font-head); color: var(--ink); }
.first-card span { font-size: 13.5px; color: var(--muted); line-height: 1.4; }
.board-foot { margin-top: 28px; padding-bottom: 20px; }
.link-btn { font-size: 13px; color: var(--muted); text-decoration: underline; }
.link-btn:hover { color: var(--ink); }
.deck-body h3 .pin { font-size: .8em; margin-right: 4px; }
</style>
