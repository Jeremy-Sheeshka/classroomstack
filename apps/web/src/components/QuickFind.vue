<script setup>
// Quick find (Ctrl/Cmd+K): one box to add a tool, jump to anything the teacher has made, or do a
// common task. Ranking lives in packages/core (search.ts); this gathers the items and shows them.
import { ref, computed, onMounted, nextTick, watch } from 'vue';
import { buildSearchIndex, searchItems, kindOf } from '@classroomstack/core';
import { TOOL_CATEGORIES } from '@classroomstack/catalog';
import WidgetIcon from './WidgetIcon.vue';
import { WIDGETS, WIDGET_BY_TYPE } from '../widgets.js';
import { STARTER_TEMPLATES } from '@classroomstack/templates'; // Quick find loads on demand, so it can take them all
import { repo, history } from '../data/repo.js';
import { t, tx } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';

const props = defineProps({ inStack: { type: Boolean, default: false } });
const emit = defineEmits(['close', 'run']);

const query = ref('');
const active = ref(0);
const input = ref(null);
const made = ref([]); // what the teacher has made: stacks, screens, widgets, classes, files, saved templates
const recent = ref([]);

const categoryLabel = Object.fromEntries(TOOL_CATEGORIES.map((c) => [c.id, c.label]));
// in French, the English name and category still find a tool (both are in the keywords)
const also = (english) => (tx(english) !== english ? ' ' + english : '');
const tools = WIDGETS.filter((w) => w.category !== 'activity').map((w) => ({
  id: 'tool:' + w.type, kind: 'tool', title: tx(w.name), keywords: tx(categoryLabel[w.category] || '') + also(w.name) + also(categoryLabel[w.category] || ''), text: tx(w.description || ''),
  icon: w.icon, type: w.type, boost: w.dock ? 0.3 : 0,
}));
const starters = STARTER_TEMPLATES.map((tpl) => ({ id: 'starter:' + tpl.id, kind: 'template', title: tx(tpl.name), subtitle: t('find.template'), keywords: also(tpl.name).trim(), text: tx(tpl.description), template: tpl }));

const lower = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const actions = [
  props.inStack && { action: 'present', title: t('find.actions.present'), keywords: 'fullscreen show start projector', icon: 'Slides' },
  props.inStack && { action: 'add-screen', title: t('find.actions.addScreen'), keywords: 'new page slide', icon: 'Layout' },
  history.canUndo && { action: 'undo', title: t('find.actions.undo', { what: lower(history.undoLabel || t('find.actions.lastChange')) }), keywords: 'back revert', icon: 'Sparkle' },
  { action: 'new-stack', title: t('find.actions.newStack'), keywords: 'blank create make', icon: 'Layout' },
  { action: 'new-class', title: t('find.actions.newClass'), keywords: 'create add division group', icon: 'Home' },
  { action: 'home', title: t('find.actions.home'), keywords: 'home my stacks', icon: 'Home' },
  { action: 'templates', title: t('find.actions.templates'), keywords: 'starter ideas', icon: 'Layout' },
  { action: 'backup', title: t('find.actions.backup'), keywords: 'export download save zip', icon: 'Document' },
  { action: 'deleted', title: t('find.actions.deleted'), keywords: 'trash restore bin undelete', icon: 'Note' },
  { action: 'settings', title: t('find.actions.settings'), keywords: 'preferences storage backups students classes', icon: 'Gear' },
  { action: 'shortcuts', title: t('find.actions.shortcuts'), keywords: 'keys help', icon: 'Help' },
].filter(Boolean).map((a) => ({ ...a, id: 'action:' + a.action, kind: 'action' }));

const KIND_ICON = { stack: 'Layout', screen: 'Slides', widget: 'Note', template: 'Layout', class: 'Home', file: 'MountainPhoto' };

const card = ref(null);
useDialogFocus(card); // into the box now, back to whatever opened it after
onMounted(async () => {
  const [index, files, lately] = await Promise.all([
    buildSearchIndex(repo.store, { typeName: (type) => (WIDGET_BY_TYPE[type] ? tx(WIDGET_BY_TYPE[type].name) : type) }),
    repo.files.list(),
    repo.stacks.recent(4),
  ]);
  const fileById = new Map(files.map((f) => [f.id, f]));
  made.value = index.flatMap((it) => {
    if (it.kind === 'class') return [{ ...it, subtitle: t('find.editStudents') }];
    if (it.kind === 'template') return [{ ...it, subtitle: t('find.yourTemplate') }];
    if (it.kind !== 'file') return [it];
    // Files can go straight onto the screen you're on: pictures and links for now (the Library does the rest).
    const f = fileById.get(it.fileId);
    const kind = f && kindOf(f);
    if (!props.inStack || (kind !== 'image' && kind !== 'link')) return [];
    return [{ ...it, subtitle: t('find.showOnScreen'), fileKind: kind, url: f.url }];
  });
  recent.value = lately.map((s) => made.value.find((it) => it.kind === 'stack' && it.stackId === s.id)).filter(Boolean);
});

const GROUPS = [
  { kind: 'tool', label: t(props.inStack ? 'find.groups.addTool' : 'find.groups.tools'), max: 5 },
  { kind: 'stack', label: t('find.groups.stacks'), max: 6 },
  { kind: 'screen', label: t('find.groups.screens'), max: 4 },
  { kind: 'widget', label: t('find.groups.widgets'), max: 5 },
  { kind: 'template', label: t('find.groups.templates'), max: 4 },
  { kind: 'class', label: t('find.groups.classes'), max: 3 },
  { kind: 'file', label: t('find.groups.files'), max: 4 },
  { kind: 'action', label: t('find.groups.actions'), max: 4 },
];

const groups = computed(() => {
  const q = query.value.trim();
  if (!q) {
    // Nothing typed yet: what a teacher most likely wants next.
    return props.inStack
      ? [{ kind: 'tool', label: t('find.groups.addTool'), items: tools.filter((x) => WIDGET_BY_TYPE[x.type].dock).slice(0, 6) },
         { kind: 'action', label: t('find.groups.actions'), items: actions.slice(0, 4) }]
      : [{ kind: 'recent', label: t('find.groups.recent'), items: recent.value },
         { kind: 'action', label: t('find.groups.actions'), items: actions.filter((a) => ['new-stack', 'templates', 'backup', 'settings'].includes(a.action)) }]
        .filter((g) => g.items.length);
  }
  const hits = searchItems([...tools, ...made.value, ...starters, ...actions], q);
  return GROUPS.map((g) => {
    const mine = hits.filter((h) => h.item.kind === g.kind).slice(0, g.max);
    return { ...g, top: mine.length ? mine[0].score : 0, items: mine.map((h) => h.item) };
  }).filter((g) => g.items.length).sort((a, b) => b.top - a.top);
});
const options = computed(() => groups.value.flatMap((g) => g.items));
const offsets = computed(() => {
  let n = 0;
  return groups.value.map((g) => { const at = n; n += g.items.length; return at; });
});

watch(query, () => { active.value = 0; });
watch(active, (i) => nextTick(() => {
  const el = document.getElementById('qf-opt-' + i);
  if (el) el.scrollIntoView({ block: 'nearest' });
}));

function onKey(e) {
  const n = options.value.length;
  if (e.key === 'ArrowDown') { e.preventDefault(); if (n) active.value = (active.value + 1) % n; }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (n) active.value = (active.value - 1 + n) % n; }
  else if (e.key === 'Enter') { e.preventDefault(); const it = options.value[active.value]; if (it) emit('run', it); }
  else if (e.key === 'Escape') { e.preventDefault(); emit('close'); }
}
const iconFor = (it) => it.icon || KIND_ICON[it.kind] || 'Widget Library';
</script>

<template>
  <div class="tc-modal qf-modal" @click.self="emit('close')">
    <div ref="card" class="qf-card" role="dialog" aria-modal="true" tabindex="-1" :aria-label="t('find.dialog')">
      <div class="qf-input-row">
        <WidgetIcon name="search" :size="18" />
        <input ref="input" v-model="query" class="qf-input" role="combobox" :aria-label="t('find.label')" aria-expanded="true" aria-controls="qf-list"
          aria-autocomplete="list" :aria-activedescendant="options.length ? 'qf-opt-' + active : undefined" autocomplete="off" spellcheck="false"
          :placeholder="t('find.placeholder')" @keydown="onKey" />
        <kbd class="qf-esc">{{ t('find.escKey') }}</kbd>
      </div>
      <div id="qf-list" class="qf-list" role="listbox" :aria-label="t('find.results')">
        <div v-for="(g, gi) in groups" :key="g.kind" class="qf-group" role="group" :aria-labelledby="'qf-g-' + g.kind">
          <div :id="'qf-g-' + g.kind" class="qf-group-label" role="presentation">{{ g.label }}</div>
          <div v-for="(it, ii) in g.items" :id="'qf-opt-' + (offsets[gi] + ii)" :key="it.id" class="qf-opt" role="option"
            :class="{ active: offsets[gi] + ii === active }" :aria-selected="offsets[gi] + ii === active"
            @mousemove="active = offsets[gi] + ii" @click="emit('run', it)">
            <span class="qf-icon"><WidgetIcon :name="iconFor(it)" :size="28" /></span>
            <span class="qf-text">
              <span class="qf-title">{{ it.title }}</span>
              <span v-if="it.subtitle" class="qf-sub">{{ it.subtitle }}</span>
            </span>
            <span v-if="offsets[gi] + ii === active" class="qf-enter" aria-hidden="true">↵</span>
          </div>
        </div>
        <p v-if="query.trim() && !options.length" class="qf-empty">{{ t('find.nothing', { q: query.trim() }) }}</p>
      </div>
      <div class="qf-foot" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> {{ t('find.move') }} <kbd>{{ t('find.enterKey') }}</kbd> {{ t('find.choose') }} <kbd>{{ t('find.escKey') }}</kbd> {{ t('find.close') }}</div>
    </div>
  </div>
</template>

<style scoped>
.qf-modal { align-items: start; padding-top: min(12vh, 120px); }
.qf-card { width: 100%; max-width: 640px; max-height: min(560px, calc(100vh - 80px)); max-height: min(560px, calc(100dvh - 80px)); display: flex; flex-direction: column; background: var(--surface); border-radius: 16px; box-shadow: var(--shadow-lg); overflow: hidden; }
.qf-input-row { display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-bottom: 1px solid var(--line); color: var(--muted); }
.qf-input { flex: 1; min-width: 0; border: none; outline: none; background: none; font: 500 17px/1.3 var(--font); color: var(--ink); }
.qf-input::placeholder { color: var(--muted); }
.qf-list { flex: 1; min-height: 0; overflow: auto; padding: 6px 8px 10px; }
.qf-group-label { font: 700 11px/1 var(--font-head); letter-spacing: .04em; text-transform: uppercase; color: var(--muted); padding: 12px 10px 6px; }
.qf-opt { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 6px 10px; border-radius: 10px; cursor: pointer; }
.qf-opt.active { background: var(--signal-soft, #E8EEFD); }
.qf-icon { width: 32px; height: 32px; border-radius: 9px; background: var(--cloud); display: grid; place-items: center; flex: none; }
.qf-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.qf-title { font: 600 15px/1.25 var(--font); color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qf-sub { font-size: 12.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qf-enter { font-size: 15px; color: var(--muted); }
.qf-empty { padding: 18px 10px; color: var(--muted); font-size: 14px; }
.qf-foot { display: flex; align-items: center; gap: 6px; padding: 9px 16px; border-top: 1px solid var(--line); font-size: 12px; color: var(--muted); }
.qf-foot kbd + kbd { margin-left: -2px; }
.qf-foot kbd:not(:first-child) { margin-left: 8px; }
.qf-foot kbd:nth-child(2) { margin-left: 2px; }
kbd, .qf-esc { font: 600 11px/1 var(--font); background: var(--cloud); border: 1px solid var(--line-strong); border-bottom-width: 2px; border-radius: 5px; padding: 3px 6px; color: var(--muted); }
</style>
