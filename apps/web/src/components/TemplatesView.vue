<script setup>
import { ref, computed, watch } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import PaletteEditor from './PaletteEditor.vue';
import CardPreview from './CardPreview.vue';
import { previewOfTemplate } from '@classroomstack/core';
import { TEMPLATE_CATEGORIES, categoryOf, localPayload } from '../templates.js';
import { STARTER_TEMPLATES } from '@classroomstack/templates'; // this view loads on demand, so it can take them all
import { repo } from '../data/repo.js';
import { act, toast } from '../data/status.js';
import { t, tx } from '../kit/i18n.js';
import { account, api } from '../data/account.js';
import { ui } from '../data/ui.js';
import { useDialogFocus } from '../kit/dialogFocus.js';
const dialogCard = ref(null);
useDialogFocus(dialogCard);

const props = defineProps({
  templates: { type: Array, default: () => [] }, // the teacher's own saved templates
  classes: { type: Array, default: () => [] },
  category: { type: String, default: 'all' },
  tab: { type: String, default: 'templates' },
});
const emit = defineEmits(['open', 'category', 'tab']);

const search = ref('');
const chosen = ref(null);
const chosenClass = ref('');
const busy = ref(false);

const tabs = computed(() => [
  { id: 'templates', label: 'templates.tabTemplates', icon: 'Layout' },
  ...(account.status === 'signed-in' ? [{ id: 'team', label: 'templates.tabTeam', icon: 'Group Maker' }] : []),
  { id: 'customize', label: 'templates.tabLook', icon: 'Theme' },
]);
// The team library: stacks teammates shared (signed in to a Classroom Stack server).
const library = ref(null); // [{ team, shares }]
watch(() => props.tab, async (tb) => {
  if (tb !== 'team' || library.value) return;
  try {
    const { teams } = await api('GET', '/teams');
    library.value = await Promise.all(teams.map(async (team) => ({ team, shares: (await api('GET', `/teams/${team.id}/library`)).shares })));
  } catch { library.value = []; }
}, { immediate: true });

// Starter templates ship with the app; "mine" are stacks the teacher saved as templates.
const all = computed(() => [
  // starter templates are translated by their English (tx); the teacher's own stay as written
  ...STARTER_TEMPLATES.map((tpl) => ({ ...tpl, name: tx(tpl.name), description: tx(tpl.description), source: 'starter' })),
  ...props.templates.map((tpl) => ({ id: tpl.id, slug: tpl.category, name: tpl.name, description: tpl.description, category: tpl.category, payload: tpl.payload, source: 'mine' })),
]);
const activeCat = computed(() => TEMPLATE_CATEGORIES.find((c) => c.id === props.category) || TEMPLATE_CATEGORIES[0]);
// Only categories with templates in them (and the one that's open), so no chip leads to an empty list.
const shownCats = computed(() => TEMPLATE_CATEGORIES.filter((c) => c.id === 'all' || c.id === props.category ||
  all.value.some((tpl) => categoryOf(tpl.category || tpl.slug || '').id === c.id)));
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return all.value.filter((tpl) => activeCat.value.match(tpl.category || tpl.slug || '') &&
    (!q || (tpl.name + ' ' + (tpl.description || '')).toLowerCase().includes(q)));
});
const screensIn = (tpl) => (tpl.payload && tpl.payload.screens ? tpl.payload.screens.length : 0);
const widgetsIn = (tpl) => (tpl.payload ? tpl.payload.screens.reduce((n, s) => n + s.widgets.length, 0) + (tpl.payload.stackWidgets || []).length : 0);

function choose(tpl) { chosen.value = tpl; chosenClass.value = props.classes[0] ? props.classes[0].id : ''; }
async function use() {
  const tpl = chosen.value;
  if (!tpl) return;
  busy.value = true;
  const stack = await act(t('undo.useTemplate', { name: tpl.name }), () => repo.templates.apply(localPayload(tpl), { classId: chosenClass.value || null }));
  busy.value = false;
  if (stack) { chosen.value = null; emit('open', stack.id); }
}
async function removeMine(tpl) {
  if (!window.confirm(t('templates.confirmDelete', { name: tpl.name }))) return;
  await act(t('templates.deleteLabel'), () => repo.templates.remove(tpl.id));
  toast(t('templates.deleted'));
}
</script>

<template>
  <main class="tc-view">
    <div class="tc-head">
      <div>
        <h2>{{ t('templates.title') }}</h2>
        <p class="tc-sub">{{ t('templates.subtitle') }}</p>
      </div>
      <div class="tc-head-actions">
        <div class="search"><WidgetIcon name="search" :size="14" /><input v-model="search" :placeholder="t('templates.search')" :aria-label="t('templates.search')" /></div>
      </div>
    </div>
    <div class="tc-tabs" role="tablist">
      <button v-for="tb in tabs" :key="tb.id" class="tc-tab" role="tab" :aria-selected="tab === tb.id" :class="{ active: tab === tb.id }" @click="emit('tab', tb.id)">
        <WidgetIcon :name="tb.icon" :size="15" /><span>{{ t(tb.label) }}</span>
      </button>
    </div>
    <div class="tc-panel">
      <div v-if="tab === 'templates'" class="tc-templates">
        <div class="tc-chips">
          <button v-for="c in shownCats" :key="c.id" class="chip" :class="{ active: category === c.id }" :aria-pressed="category === c.id" @click="emit('category', c.id)">{{ tx(c.label) }}</button>
        </div>
        <div class="tc-grid">
          <div v-for="tpl in filtered" :key="tpl.source + ':' + tpl.id" class="tc-card" @click="choose(tpl)">
            <div class="tc-preview" :class="'preview-' + categoryOf(tpl.category || '').id">
              <CardPreview :preview="previewOfTemplate(localPayload(tpl))" />
            </div>
            <div class="tc-card-body">
              <h3>{{ tpl.name }}</h3>
              <p class="tc-desc">{{ tpl.description }}</p>
              <div class="tc-card-meta">
                <span class="pill" :class="'pill-' + categoryOf(tpl.category || '').id">{{ tpl.source === 'mine' ? t('templates.mine') : tx(categoryOf(tpl.category || '').label) }}</span>
                <span class="tc-remix">{{ t('templates.size', { screens: t('settings.counts.screens', { n: screensIn(tpl) }), widgets: t('settings.counts.widgets', { n: widgetsIn(tpl) }) }) }}</span>
              </div>
              <div style="display:flex;gap:6px">
                <button class="tc-use" @click.stop="choose(tpl)">{{ t('templates.use') }}</button>
                <button v-if="tpl.source === 'mine'" class="btn-ghost" style="padding:4px 10px;font-size:12px" @click.stop="removeMine(tpl)">{{ t('templates.delete') }}</button>
              </div>
            </div>
          </div>
          <div v-if="filtered.length === 0" class="tc-empty">
            {{ all.length ? t('templates.noMatch') : t('templates.none') }}
          </div>
        </div>
      </div>
      <div v-else-if="tab === 'team'" class="tc-team">
        <p class="tc-sub">{{ t('templates.teamHelp') }}</p>
        <p v-if="library && !library.length" class="tc-sub">{{ t('templates.noTeams') }}</p>
        <section v-for="g in library || []" :key="g.team.id" class="tc-team-group">
          <h3>{{ g.team.name }}</h3>
          <p v-if="!g.shares.length" class="tc-sub">{{ t('templates.teamEmpty') }}</p>
          <ul>
            <li v-for="s in g.shares" :key="s.id">
              <span><strong>{{ s.title }}</strong> <small>{{ t('templates.sharedBy', { who: s.byName || s.byEmail }) }}</small></span>
              <button class="btn-ghost" @click="ui.shareId = s.id">{{ t('templates.previewShared') }}</button>
            </li>
          </ul>
        </section>
      </div>
      <div v-else-if="tab === 'customize'" class="tc-customize">
        <h3>{{ t('templates.colours') }}</h3>
        <p class="tc-sub">{{ t('templates.coloursHelp') }}</p>
        <PaletteEditor />
      </div>
    </div>

    <div v-if="chosen" class="tc-modal" @click.self="chosen = null" @keydown.esc="chosen = null">
      <div ref="dialogCard" class="tc-modal-card" tabindex="-1" role="dialog" :aria-label="t('templates.useNamed', { name: chosen.name })">
        <div class="tc-modal-head">
          <h3>{{ chosen.name }}</h3>
          <button class="tc-modal-x" :aria-label="t('common.close')" @click="chosen = null">×</button>
        </div>
        <div class="tc-modal-body">
          <p class="tc-desc">{{ chosen.description }}</p>
          <div class="tc-screens">
            <div v-for="(s, i) in localPayload(chosen).screens" :key="i" class="tc-screen">
              <span class="tc-screen-n">{{ i + 1 }}</span><span>{{ s.title }}</span>
            </div>
          </div>
          <label v-if="classes.length" class="tc-hint" style="display:flex;gap:8px;align-items:center">
            {{ t('templates.putIn') }}
            <select v-model="chosenClass" class="deck-move">
              <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.title }}</option>
              <option value="">{{ t('templates.noClass') }}</option>
            </select>
          </label>
          <div class="tc-hint">{{ t('templates.ownCopy') }}</div>
        </div>
        <div class="tc-modal-actions">
          <button class="btn-ghost" @click="chosen = null">{{ t('common.cancel') }}</button>
          <button class="btn-primary" :disabled="busy" @click="use">{{ busy ? t('templates.adding') : t('templates.use') }}</button>
        </div>
      </div>
    </div>
  </main>
</template>
