<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { resettableTools } from '@classroomstack/core';
import { TOOL_BY_TYPE } from '@classroomstack/catalog';
import { repo } from '../data/repo.js';
import { act, friendlyError, status } from '../data/status.js';
import { whenSaved } from '../data/widgetData.js';
import { readableDay, today } from '../kit/day.js';
import { t, tx } from '../kit/i18n.js';
import WidgetIcon from './WidgetIcon.vue';

const props = defineProps({ stack: Object, stacks: Array, classes: Array });
const emit = defineEmits(['close', 'open']);
const dialog = ref(null);
const familyId = props.stack.lessonId || props.stack.id;
const family = computed(() => props.stacks.filter(s => (s.lessonId || s.id) === familyId)
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
const original = computed(() => family.value.find(s => s.id === familyId));
const sourceId = ref(original.value?.id || props.stack.id);
const source = computed(() => family.value.find(s => s.id === sourceId.value));
const classId = ref(props.stack.classId || '');
const title = ref('');
const tools = ref([]);
const selected = ref([]);
const busy = ref(false);
const loading = ref(true);
const error = ref('');
const className = id => props.classes.find(c => c.id === id)?.title || t('home.notInClass');
const suggested = computed(() => {
  const suffix = ' · ' + (classId.value ? className(classId.value) : readableDay(today(), { short: true }));
  const base = (original.value || source.value)?.title || '';
  const name = base.slice(0, 150 - suffix.length) + suffix;
  let unique = name;
  for (let i = 2; props.stacks.some(s => s.title === unique); i++) unique = name + ' (' + i + ')';
  return unique;
});
onMounted(() => dialog.value.showModal());
watch(sourceId, async (id, _, cleanup) => {
  let stale = false;
  cleanup(() => { stale = true; });
  loading.value = true;
  error.value = '';
  try {
    await whenSaved();
    const widgets = await repo.widgets.list(id);
    if (stale) return;
    tools.value = [...new Set(widgets.map(w => w.type))].filter(type => resettableTools.includes(type));
    selected.value = [...tools.value];
  } catch (e) { if (!stale) error.value = friendlyError(e); }
  finally { if (!stale) loading.value = false; }
}, { immediate: true });
async function create() {
  if (busy.value || loading.value || !source.value) return;
  busy.value = true;
  await whenSaved();
  const stack = await act(t('session.teach'), () => repo.stacks.teachAgain(sourceId.value, {
    title: title.value.trim() || suggested.value, classId: classId.value || null, reset: selected.value,
  }));
  busy.value = false;
  if (stack) emit('open', stack.id);
  else error.value = friendlyError(status.error);
}
function resume(stack) {
  emit('open', stack.id, stack.lastScreenId ? { screenId: stack.lastScreenId } : null);
}
</script>

<template>
  <dialog ref="dialog" :aria-label="t('session.teach')" @keydown.stop @cancel.prevent="!busy && emit('close')">
    <header><h2>{{ t('session.teach') }}</h2><button class="btn-ghost" :disabled="busy" @click="emit('close')">{{ t('builder.cancel') }}</button></header>
    <section :inert="busy || undefined">
      <p>{{ t('session.help') }}</p>
      <label v-if="family.length > 1">{{ t('session.source') }}
        <select v-model="sourceId"><option v-for="s in family" :key="s.id" :value="s.id">{{ s.title }}{{ s.id === familyId ? ' · ' + t('session.original') : '' }}</option></select>
      </label>
      <div class="fields">
        <label>{{ t('session.name') }}<input v-model="title" maxlength="160" :placeholder="suggested" /></label>
        <label>{{ t('session.group') }}
          <select v-model="classId">
            <option value="">{{ t('home.notInClass') }}</option>
            <option v-for="group in classes" :key="group.id" :value="group.id">{{ group.title }}</option>
          </select>
        </label>
      </div>
      <fieldset v-if="tools.length && !loading">
        <legend>{{ t('session.reset') }}</legend>
        <div class="checks">
          <label v-for="type in tools" :key="type">
            <input v-model="selected" type="checkbox" :value="type" />
            <WidgetIcon :name="TOOL_BY_TYPE[type].icon" :size="22" />{{ tx(TOOL_BY_TYPE[type].name) }}
          </label>
        </div>
      </fieldset>
      <p v-if="source && source.classId !== (classId || null)" class="note">{{ t('session.roster') }}</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <details v-if="family.length > 1">
        <summary>{{ t('session.resume') }}</summary>
        <button v-for="s in family" :key="s.id" class="resume" @click="resume(s)">
          <strong>{{ s.title }}</strong><span>{{ className(s.classId) }} · {{ readableDay(s.createdAt, { short: true }) }}</span>
        </button>
      </details>
    </section>
    <footer><button class="btn-primary" :disabled="busy || loading || !source" @click="create">{{ t('session.start') }}</button></footer>
  </dialog>
</template>

<style scoped>
dialog { width: min(580px, 96vw); max-height: 92dvh; border: 0; border-radius: 18px; margin: auto; color: var(--ink); background: var(--paper); box-shadow: var(--shadow-lg); }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgba(15,21,38,.42); }
header, footer { display: flex; align-items: center; padding: 12px 20px; justify-content: space-between; gap: 8px; border-bottom: 1px solid var(--line); }
footer { justify-content: flex-end; border-top: 1px solid var(--line); border-bottom: 0; }
h2 { font: 740 23px/1.2 var(--font-head); letter-spacing: -.03em; }
section { overflow: auto; padding: 18px 20px; display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); }
p, span { color: var(--muted); font-size: 14px; line-height: 1.5; }
label, summary, legend { font-size: 15px; font-weight: 600; }
summary { cursor: pointer; color: var(--signal-ink); padding: 12px 0; }
button, input, select { min-height: 44px; }
select, input:not([type=checkbox]) { width: 100%; border: 1px solid var(--line-strong); border-radius: 9px; font: inherit; color: inherit; background: var(--surface); padding: 8px; margin-top: 6px; }
input::placeholder { color: var(--muted); }
.fields, .checks { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 208px), 1fr)); gap: 10px; }
fieldset { border: 0; min-width: 0; }
.checks { gap: 6px; margin-top: 10px; }
.checks label { display: flex; gap: 8px; align-items: center; font-weight: 500; cursor: pointer; border-radius: 9px; padding: 0 10px; background: var(--cloud); }
input[type=checkbox] { width: 19px; accent-color: var(--signal); }
.resume { width: 100%; display: grid; text-align: left; gap: 4px; padding: 10px; border-top: 1px solid var(--line); overflow-wrap: anywhere; }
.resume:hover, .note { background: var(--signal-soft); }
.note { padding: 12px; border-radius: 8px; color: var(--ink); }
</style>
