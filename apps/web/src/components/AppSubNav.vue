<script setup>
import { readableDay } from '../kit/day.js';
import { account, syncWord } from '../data/account.js';
import { ref, computed } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import InlineEdit from './InlineEdit.vue';
import { TEMPLATE_CATEGORIES, categoryOf } from '../templates.js';
import { TEMPLATE_META } from '../starterTemplates.js';
import { WIDGET_BY_TYPE } from '../widgets.js';
import { ui } from '../data/ui.js';
import { findKeys } from '../kit/keys.js';
import { t, tx } from '../kit/i18n.js';
import { repo } from '../data/repo.js';
import { chosenTab } from '../data/classroom.js';
import { useLive } from '../data/live.js';
import { showOnScreen } from '../data/place.js';

const props = defineProps({
  view: { type: String, default: 'stacks' },
  stacks: { type: Array, default: () => [] },
  classes: { type: Array, default: () => [] },
  templates: { type: Array, default: () => [] },
  activeStackId: { type: String, default: null },
  activeStack: { type: Object, default: null },
  stackStats: { type: Object, default: () => ({ screens: 0, widgets: 0 }) },
  classTitle: { type: Function, default: () => '' },
  category: { type: String, default: 'all' }
});
const emit = defineEmits(['select-stack', 'new-stack', 'new-class', 'rename-class', 'rename-stack', 'move-stack', 'set-notes', 'category', 'nav']);
const addingClass = ref(false);
const newClassTitle = ref('');
const collapsedClasses = ref(new Set());
function toggleClass(id) { if (collapsedClasses.value.has(id)) collapsedClasses.value.delete(id); else collapsedClasses.value.add(id); collapsedClasses.value = new Set(collapsedClasses.value); }

const typeChips = computed(() => {
  const types = (props.stackStats && props.stackStats.types) || {};
  return Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([type, n]) => ({ name: WIDGET_BY_TYPE[type] ? tx(WIDGET_BY_TYPE[type].name) : type, count: n }));
});
// Starter templates plus the teacher's own, counted the way the Templates view filters them.
const counts = computed(() => {
  const all = [...TEMPLATE_META, ...props.templates];
  const m = { all: all.length };
  for (const tpl of all) { const id = categoryOf(tpl.category || tpl.slug || '').id; m[id] = (m[id] || 0) + 1; }
  return m;
});
// Only categories with templates in them (and the one that's open), so nothing leads to an empty page.
const templateCats = computed(() => TEMPLATE_CATEGORIES.filter((c) => c.id === 'all' || counts.value[c.id] || c.id === props.category));
// The Library page: files used most recently, one tap to show on a screen.
const recentLive = useLive(async () => (await repo.files.list()).filter((f) => f.lastUsedAt).sort((a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt)).slice(0, 8), ['files']);
const recentFiles = computed(() => recentLive.value.value || []);
async function showRecent(f) { const id = await showOnScreen(f); if (id) emit('select-stack', id); }
const grouped = computed(() => {
  const byId = {};
  for (const f of props.classes) byId[f.id] = [];
  const ungrouped = [];
  for (const d of props.stacks) {
    if (d.classId && byId[d.classId]) byId[d.classId].push(d);
    else ungrouped.push(d);
  }
  return { classes: props.classes.map((f) => ({ cls: f, stacks: byId[f.id] || [] })), ungrouped };
});
function newClass() {
  if (!addingClass.value) { addingClass.value = true; newClassTitle.value = ''; return; }
  const title = newClassTitle.value.trim();
  if (title) emit('new-class', title);
  addingClass.value = false;
}
const CLASS_TABS = ['students', 'attendance', 'behaviour', 'rewards', 'planner', 'lessons', 'routines', 'progress'];
</script>

<template>
  <aside class="subnav">
    <button class="subnav-search subnav-find" @click="ui.find = true"><WidgetIcon name="search" :size="14" /><span>{{ t('subnav.find') }}</span><kbd>{{ findKeys }}</kbd></button>

    <div class="subnav-workspace">
      <div class="ws-badge">CS</div>
      <div class="ws-meta">
        <div class="ws-name">{{ t('subnav.workspace') }}</div>
        <div class="ws-role">{{ t(account.status === 'signed-in' ? 'subnav.savedAccount' : 'subnav.savedHere', { classes: t('settings.counts.classes', { n: classes.length }), state: t('subnav.sync.' + syncWord()) }) }}</div>
      </div>
    </div>

    <div v-if="activeStack && view === 'stacks'" class="stack-details">
      <div class="sd-head">
        <span class="class-dot" style="background:var(--signal)"></span>
        <strong class="sd-title"><InlineEdit :value="activeStack.title || ''" :placeholder="t('subnav.untitled')" @save="(v) => emit('rename-stack', activeStack, v)" /></strong>
      </div>
      <div class="sd-meta">
        <span>{{ classTitle(activeStack.classId) || t('subnav.notInClass') }}</span>
        <span v-if="activeStack.unit">· {{ activeStack.unit }}</span>
      </div>
      <div class="sd-stats">
        <span class="sd-stat">{{ t('settings.counts.screens', { n: stackStats.screens }) }}</span>
        <span class="sd-stat">{{ t('settings.counts.widgets', { n: stackStats.widgets }) }}</span>
      </div>
      <div v-if="typeChips.length" class="sd-types">
        <span v-for="tc in typeChips" :key="tc.name" class="sd-type">{{ tc.name }} ×{{ tc.count }}</span>
      </div>
      <div class="sd-label">{{ t('subnav.notes') }}</div>
      <textarea v-keep-typing class="sd-notes" :value="activeStack.notes || ''" :aria-label="t('subnav.notes')" :placeholder="t('subnav.notesPlaceholder')" @change="emit('set-notes', $event.target.value)"></textarea>
      <div class="sd-dates">{{ t('subnav.created', { date: readableDay(activeStack.createdAt) }) }}</div>
    </div>

    <template v-if="view === 'stacks'">
      <div class="subnav-actions">
        <button class="subnav-new" @click="newClass"><WidgetIcon name="plus" :size="13" />{{ addingClass ? t('subnav.saveClass') : t('subnav.newClass') }}</button>
        <button class="subnav-new" @click="emit('new-stack')"><WidgetIcon name="Layout" :size="13" />{{ t('subnav.stack') }}</button>
      </div>
      <input v-if="addingClass" v-model="newClassTitle" class="subnav-class-input" :placeholder="t('subnav.className')" :aria-label="t('subnav.className')" @keyup.enter="newClass" />

      <div v-for="c in grouped.classes" :key="c.cls.id" class="subnav-class">
        <button class="subnav-class-head" @click="toggleClass(c.cls.id)">
          <svg class="chev" :style="{ transform: collapsedClasses.has(c.cls.id) ? 'rotate(-90deg)' : 'rotate(0deg)' }" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
          <span class="class-dot" :style="{ background: c.cls.colour || 'var(--signal)' }"></span>
          <span class="subnav-class-title">{{ c.cls.title || t('subnav.class') }}</span>
          <span class="subnav-count">{{ c.stacks.length }}</span>
        </button>
        <div v-if="!collapsedClasses.has(c.cls.id)" class="subnav-list">
          <button v-for="d in c.stacks" :key="d.id" class="subnav-row subnav-nested" :class="{ active: d.id === activeStackId }" :aria-current="d.id === activeStackId ? 'page' : undefined" @click="emit('select-stack', d.id)">
            <span class="subnav-row-title">{{ d.title || t('subnav.untitled') }}</span>
          </button>
          <button v-if="c.stacks.length === 0" class="subnav-row subnav-nested subnav-empty">{{ t('subnav.emptyClass') }}</button>
        </div>
      </div>
      <div v-if="grouped.ungrouped.length" class="subnav-class">
        <button class="subnav-class-head" @click="toggleClass('__ungrouped__')">
          <svg class="chev" :style="{ transform: collapsedClasses.has('__ungrouped__') ? 'rotate(-90deg)' : 'rotate(0deg)' }" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
          <span class="class-dot" style="background:var(--faint)"></span>
          <span class="subnav-class-title">{{ t('subnav.notInClass') }}</span>
          <span class="subnav-count">{{ grouped.ungrouped.length }}</span>
        </button>
        <div v-if="!collapsedClasses.has('__ungrouped__')" class="subnav-list">
          <button v-for="d in grouped.ungrouped" :key="d.id" class="subnav-row subnav-nested" :class="{ active: d.id === activeStackId }" :aria-current="d.id === activeStackId ? 'page' : undefined" @click="emit('select-stack', d.id)">
            <span class="subnav-row-title">{{ d.title || t('subnav.untitled') }}</span>
          </button>
        </div>
      </div>
      <div v-if="props.stacks.length === 0" class="subnav-empty">{{ t('subnav.noStacks') }}</div>
    </template>

    <template v-else-if="view === 'templates'">
      <div class="subnav-label">{{ t('subnav.categories') }}</div>
      <div class="subnav-list">
        <button v-for="c in templateCats" :key="c.id" class="subnav-row" :class="{ active: category === c.id }" :aria-current="category === c.id ? 'true' : undefined" @click="emit('category', c.id)">
          <WidgetIcon :name="c.icon" :size="15" class="subnav-cat-icon" />
          <span class="subnav-row-title">{{ tx(c.label) }}</span>
          <span class="subnav-count">{{ counts[c.id] || 0 }}</span>
        </button>
      </div>
    </template>

    <template v-else-if="view === 'materials'">
      <div class="subnav-label">{{ t('library.recent') }}</div>
      <div class="subnav-list">
        <button v-for="f in recentFiles" :key="f.id" class="subnav-row" :title="t('library.show')" @click="showRecent(f)"><span class="subnav-row-title">{{ f.name }}</span></button>
        <div v-if="!recentFiles.length" class="subnav-empty">{{ t('library.recentEmpty') }}</div>
      </div>
    </template>

    <template v-else-if="view === 'class'">
      <div class="subnav-label">{{ t('nav.myClass') }}</div>
      <div class="subnav-list">
        <button v-for="tab in CLASS_TABS" :key="tab" class="subnav-row" :class="{ active: chosenTab === tab }" :aria-current="chosenTab === tab ? 'page' : undefined" @click="emit('nav', 'class:' + tab)"><span class="subnav-row-title">{{ t('classroom.tabs.' + tab) }}</span></button>
      </div>
    </template>


    <template v-else-if="view === 'settings'">
      <div class="subnav-label">{{ t('settings.title') }}</div>
      <div class="subnav-list">
        <button class="subnav-row" @click="emit('nav', 'settings')"><WidgetIcon name="Gear" :size="15" class="subnav-cat-icon" /><span class="subnav-row-title">{{ t('settings.storage') }}</span></button>
        <button class="subnav-row" @click="emit('nav', 'settings')"><WidgetIcon name="Document" :size="15" class="subnav-cat-icon" /><span class="subnav-row-title">{{ t('settings.backups') }}</span></button>
        <button class="subnav-row" @click="emit('nav', 'templates')"><WidgetIcon name="Theme" :size="15" class="subnav-cat-icon" /><span class="subnav-row-title">{{ t('templates.tabLook') }}</span></button>
      </div>
    </template>

    <template v-else>
      <div class="subnav-label">{{ t('subnav.quick') }}</div>
      <div class="subnav-list">
        <button class="subnav-row" @click="emit('nav', 'stacks')"><WidgetIcon name="Home" :size="15" class="subnav-cat-icon" /><span class="subnav-row-title">{{ t('nav.stacks') }}</span></button>
        <button class="subnav-row" @click="emit('nav', 'templates')"><WidgetIcon name="Layout" :size="15" class="subnav-cat-icon" /><span class="subnav-row-title">{{ t('nav.templates') }}</span></button>
        <button class="subnav-row" @click="emit('nav', 'materials')"><WidgetIcon name="Document" :size="15" class="subnav-cat-icon" /><span class="subnav-row-title">{{ t('nav.library') }}</span></button>
        <button class="subnav-row" @click="emit('nav', 'class')"><WidgetIcon name="Group Maker" :size="15" class="subnav-cat-icon" /><span class="subnav-row-title">{{ t('nav.myClass') }}</span></button>
      </div>
    </template>
  </aside>
</template>
