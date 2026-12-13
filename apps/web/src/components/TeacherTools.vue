<script setup>
import { ref, computed } from 'vue';
import { CLASSROOM_GROUPS, TOOL_BY_TYPE } from '@classroomstack/catalog';
import { prefs } from '../data/prefs.js';
import { act, status, friendlyError } from '../data/status.js';
import { repo } from '../data/repo.js';
import { currentLocale, t, tx } from '../kit/i18n.js';
import { useToolFilter } from '../kit/toolFilter.js';
import ToolFilters from './ToolFilters.vue';
import WidgetIcon from './WidgetIcon.vue';

defineProps({ returning: Boolean });
const initial = ['timer', 'name-picker', 'group-maker', 'text', 'draw', 'grow-tree'];
const solo = new Set(CLASSROOM_GROUPS.filter(g => !g.onStack).flatMap(g => g.types));
const favourites = computed(() => (prefs.favourites ?? initial).filter(type => solo.has(type)));
const dialog = ref(null);
const draft = ref([]);
const atStart = ref(false);
const saving = ref(false);
const editing = ref(false);
const error = ref('');
const { category, query, groups, reset } = useToolFilter();
const choices = computed(() => groups.value.filter(g => !g.onStack));
function edit() {
  reset();
  draft.value = [...favourites.value];
  atStart.value = !!prefs.startInStacks;
  error.value = '';
  editing.value = true;
  dialog.value.showModal();
}
function toggle(type) {
  if (draft.value.includes(type)) draft.value = draft.value.filter(t => t !== type);
  else if (draft.value.length < 8) draft.value.push(type);
}
async function save() {
  saving.value = true;
  const result = await act(null, () => repo.settings.update({ prefs: { favourites: [...draft.value], startInStacks: atStart.value } }));
  saving.value = false;
  if (result) dialog.value.close();
  else error.value = friendlyError(status.error);
}
</script>

<template>
  <section class="desk" :aria-label="t('desk.title')">
    <div class="line">
      <h3 v-if="returning || prefs.favourites">{{ t('desk.title') }}</h3>
      <button class="edit" @click="edit">{{ t('desk.edit') }}</button>
      <a v-if="returning || prefs.favourites" href="/?tools" class="more">{{ t('desk.browse') }}</a>
      <slot />
    </div>
    <div v-if="returning || prefs.favourites" class="line favourites">
      <a v-for="type in favourites" :key="type" :href="'/?solo=' + type + '&lang=' + currentLocale()">
        <WidgetIcon :name="TOOL_BY_TYPE[type].icon" :size="24" />{{ tx(TOOL_BY_TYPE[type].name) }}
      </a>
    </div>
    <dialog ref="dialog" aria-labelledby="desk-title" @keydown.stop @close="editing = false" @cancel="saving && $event.preventDefault()">
      <header class="line"><h2 id="desk-title">{{ t('desk.edit') }}</h2>
        <button class="btn-ghost" :disabled="saving" @click="dialog.close()">{{ t('builder.cancel') }}</button>
      </header>
      <div class="options">
        <label><input v-model="atStart" type="checkbox" />{{ t('desk.start') }}</label>
        <p>{{ t('desk.hint') }}</p>
        <div class="line selected">
          <button v-for="type in draft" :key="type" :aria-label="t('desk.remove', { name: tx(TOOL_BY_TYPE[type].name) })" @click="toggle(type)">
            <WidgetIcon :name="TOOL_BY_TYPE[type].icon" :size="24" /> ×
          </button>
        </div>
        <ToolFilters v-model:query="query" v-model:category="category" solo-only />
      </div>
      <div v-if="editing" class="results">
        <p v-if="!choices.length" role="status">{{ t('dock.noMatch', { q: query }) }}</p>
        <section v-for="g in choices" :key="g.id">
          <h3>{{ t('toolbox.group.' + g.id) }}</h3>
          <div class="choices">
            <button v-for="tool in g.tools" :key="tool.type" :aria-pressed="draft.includes(tool.type)"
              :disabled="draft.length >= 8 && !draft.includes(tool.type)" @click="toggle(tool.type)">
              <WidgetIcon :name="tool.icon" :size="23" />{{ tx(tool.name) }}
            </button>
          </div>
        </section>
      </div>
      <footer class="line">
        <span role="status">{{ t('desk.count', { n: draft.length }) }}</span>
        <p v-if="error" role="alert">{{ error }}</p>
        <button class="btn-primary" :disabled="saving" @click="save">{{ t('desk.save') }}</button>
      </footer>
    </dialog>
  </section>
</template>

<style scoped>
.desk { margin-bottom: 20px; }
h3 { font: 680 17px/1.25 var(--font-head); }
.line { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.edit, .more { color: var(--signal-ink); font-size: 14px; font-weight: 600; padding: 0 6px; }
button, a, label { min-height: 44px; display: inline-flex; align-items: center; gap: 8px; border-radius: 10px; }
.favourites a, .choices button, .selected button { background: var(--surface); border: 1px solid var(--line-strong); padding: 8px 12px; font-size: 14px; font-weight: 600; text-align: left; }
.favourites a:hover, button[aria-pressed=true], .selected button { background: var(--signal-soft); color: var(--signal-ink); border-color: var(--signal); }
.more { margin-left: auto; }
button:disabled { opacity: .5; }
dialog { margin: auto; width: min(740px, 96vw); height: min(780px, 94dvh); color: var(--ink); background: var(--paper); border: 0; border-radius: 16px; }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgba(15,21,38,.42); }
header, footer { padding: 12px 18px; justify-content: space-between; border-block: 1px solid var(--line); }
h2 { font: 740 22px/1.25 var(--font-head); }
.options { padding: 0 18px; }
p { color: var(--muted); font-size: 14px; }
input { width: 20px; height: 20px; accent-color: var(--signal); }
.selected { min-height: 44px; margin: 8px 0; }
.selected button { padding: 6px; }
.selected :deep(.icon) { pointer-events: none; }
.results { overflow-y: auto; overscroll-behavior: contain; padding: 14px 18px; flex: 1; }
.choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 195px), 1fr)); gap: 8px; margin: 10px 0 18px; }
@media (max-width: 560px) {
  .choices { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .choices button { padding: 4px; overflow-wrap: anywhere; }
  .selected { flex-wrap: nowrap; overflow-x: auto; }
  .selected button { flex: none; }
  header, footer { padding: 6px 10px; }
}
@media (max-height: 540px) { .results { min-height: 150px; } }
</style>
