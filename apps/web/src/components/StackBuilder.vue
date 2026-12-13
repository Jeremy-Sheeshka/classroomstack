<script setup>
import { ref, nextTick, onMounted } from 'vue';
import { TOOL_BY_TYPE } from '@classroomstack/catalog';
import { repo } from '../data/repo.js';
import { act, friendlyError, status } from '../data/status.js';
import { t, tx } from '../kit/i18n.js';
import { useToolFilter } from '../kit/toolFilter.js';
import StarterChoices from './StarterChoices.vue';
import { starters } from '../kit/starters.js';
import { buildLesson, screenName, toolName } from '../kit/stackBuilder.js';
import ToolFilters from './ToolFilters.vue';
import WidgetIcon from './WidgetIcon.vue';

const props = defineProps({ sample: Boolean, starter: String, classes: { type: Array, default: () => [] } });
const emit = defineEmits(['close', 'open']);
const dialog = ref(null);
const list = ref(null);
const title = ref('');
const screens = ref([]);
const beside = ref(null);
const busy = ref(false);
const error = ref('');
const { query, category, groups } = useToolFilter();
const limit = 100; // TemplatePayloadSchema
const classId = ref('');
if (props.sample || props.starter) example(props.starter || 'fractions');
onMounted(() => dialog.value.showModal());

function add(type) {
  if (beside.value) {
    beside.value.push({ type });
    beside.value = null;
  } else {
    if (screens.value.length >= limit) return;
    screens.value.push([{ type }]);
    nextTick(() => { if (list.value) list.value.scrollTop = list.value.scrollHeight; });
  }
}
function remove(screen, index) {
  if (beside.value === screen) beside.value = null;
  screen.splice(index, 1);
  if (!screen.length) screens.value.splice(screens.value.indexOf(screen), 1);
}
function move(i, offset) {
  const [screen] = screens.value.splice(i, 1);
  screens.value.splice(i + offset, 0, screen);
}
function example(id) {
  if (!title.value.trim()) title.value = id === 'fractions' ? t('builder.exampleTitle') : t('starters.' + id);
  screens.value = starters.find(starter => starter.id === id).plan();
}
async function create() {
  if (!screens.value.length || busy.value) return;
  busy.value = true;
  const stack = await act(t('undo.newStack'), () => repo.templates.apply(buildLesson(title.value, screens.value), { classId: classId.value || null }));
  busy.value = false;
  if (stack) emit('open', stack.id);
  else error.value = friendlyError(status.error);
}
</script>

<template>
  <dialog ref="dialog" aria-labelledby="builder-title" @keydown.stop @cancel.prevent="!busy && emit('close')">
    <header>
      <h2 id="builder-title">{{ t('builder.build') }}</h2>
      <button class="btn-ghost" :disabled="busy" @click="emit('close')">{{ t('builder.cancel') }}</button>
    </header>
    <div class="panes" :inert="busy || undefined">
      <section class="pick">
        <ToolFilters v-model:query="query" v-model:category="category" />
        <div class="catalogue">
          <p v-if="!groups.length" role="status">{{ t('dock.noMatch', { q: query }) }}</p>
          <section v-for="g in groups" :key="g.id">
            <h3>{{ t('toolbox.group.' + g.id) }}</h3>
            <div class="options">
              <button v-for="tool in g.tools" :key="tool.type" :title="t('toolbox.' + tool.type)"
                :disabled="!beside && screens.length >= limit" @click="add(tool.type)">
                <WidgetIcon :name="tool.icon" :size="26" />{{ tx(tool.name) }}
              </button>
            </div>
          </section>
        </div>
      </section>
      <section class="plan" :aria-label="t('stack.screens')">
        <input v-model="title" maxlength="160" :aria-label="t('builder.name')" :placeholder="t('builder.name')" />
        <select v-if="classes.length" v-model="classId" :aria-label="t('session.group')">
          <option value="">{{ t('home.notInClass') }}</option>
          <option v-for="group in classes" :key="group.id" :value="group.id">{{ group.title }}</option>
        </select>
        <p class="hint" role="status">{{ beside ? t('builder.pairing', { name: screenName(beside) }) : screens.length >= limit ? t('builder.limit') : t('builder.hint') }}</p>
        <ol v-if="screens.length" ref="list">
          <li v-for="(screen, i) in screens" :key="i" :class="{ pairing: beside === screen }">
            <div class="row">
              <strong>{{ t('stack.screenNumber', { n: i + 1 }) }}</strong>
              <button :aria-label="t('builder.earlier', { n: i + 1 })" :disabled="!i" @click="move(i, -1)">↑</button>
              <button :aria-label="t('builder.later', { n: i + 1 })" :disabled="i === screens.length - 1" @click="move(i, 1)">↓</button>
            </div>
            <div v-for="(tool, j) in screen" :key="j" class="row">
              <WidgetIcon :name="TOOL_BY_TYPE[tool.type].icon" :size="23" />{{ toolName(tool) }}
              <button class="remove" :aria-label="t('builder.remove', { name: toolName(tool), n: i + 1 })" @click="remove(screen, j)">×</button>
            </div>
            <button v-if="screen.length === 1" class="pair" :aria-pressed="beside === screen"
              @click="beside = beside === screen ? null : screen">{{ beside === screen ? t('builder.cancel') : t('builder.beside', { name: screenName(screen) }) }}</button>
          </li>
        </ol>
        <div v-else class="example">
          <StarterChoices @choose="example" />
        </div>
        <p v-if="error" role="alert">{{ error }}</p>
        <footer>
          <span aria-live="polite">{{ t('home.screens', { n: screens.length }) }}</span>
          <button class="btn-primary" :disabled="busy || !screens.length" @click="create">{{ t('builder.create') }}</button>
        </footer>
      </section>
    </div>
  </dialog>
</template>

<style scoped>
dialog { margin: auto; border: 0; border-radius: 20px; background: var(--surface); color: var(--ink); width: min(1120px, 96vw); height: min(820px, 94dvh); max-width: none; max-height: none; box-shadow: var(--shadow-lg); }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgba(15, 21, 38, .44); }
header, footer, .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
header { padding: 12px 22px; border-bottom: 1px solid var(--line); }
h2 { font: 750 23px/1.2 var(--font-head); letter-spacing: -.03em; }
.panes { display: grid; min-height: 0; flex: 1; grid-template-columns: 1.55fr 1fr; }
.pick, .plan { min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 12px; padding: 20px; }
.catalogue, ol { overflow-y: auto; overscroll-behavior: contain; padding: 4px; margin: -4px; overflow-wrap: anywhere; }
h3 { font: 700 15px/1.3 var(--font-head); margin: 4px 0 9px; }
.options { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 172px), 1fr)); gap: 8px; margin-bottom: 22px; }
.options button { min-height: 58px; display: flex; text-align: left; align-items: center; gap: 8px; padding: 7px 10px; font-size: 14px; font-weight: 600; border: 1px solid var(--line-strong); border-radius: 10px; }
button { min-height: 44px; }
button:disabled { opacity: .46; cursor: default; }
button:not(:disabled):not(.btn-primary):hover { background: var(--signal-soft); color: var(--signal-ink); }
.plan { background: var(--cloud); border-left: 1px solid var(--line); }
.plan input, .plan select { min-width: 0; width: 100%; color: var(--ink); background: var(--paper); min-height: 44px; padding: 8px 12px; font: 650 16px/1.3 var(--font-head); border-radius: 10px; border: 1px solid var(--line-strong); }
.plan input::placeholder { color: var(--muted); }
.hint { font-size: 14px; color: var(--muted); }
li { list-style: none; padding: 0 6px 5px 14px; background: var(--paper); border: 1px solid var(--line); border-radius: 12px; }
li + li { margin-top: 10px; }
li.pairing { border-color: var(--signal); box-shadow: 0 0 0 1px var(--signal); }
.row { justify-content: flex-start; gap: 6px; font-weight: 550; font-size: 14px; }
.row strong { margin-right: auto; color: var(--signal-ink); }
.row button { flex: none; width: 44px; font-size: 20px; border-radius: 8px; }
.remove { margin-left: auto; }
.pair { color: var(--signal-ink); font-weight: 600; text-align: left; }
footer { padding-top: 10px; border-top: 1px solid var(--line-strong); margin-top: auto; font-weight: 600; }
.example { flex: 1; overflow-y: auto; min-height: 0; }
@media (max-width: 740px) {
  dialog { width: 100%; height: 100dvh; border-radius: 0; }
  header { padding: 6px 12px; }
  h2 { font-size: 19px; }
  .panes { grid-template-columns: minmax(0, 1fr); grid-template-rows: 42% 58%; overflow: auto; }
  .pick, .plan { padding: 10px; gap: 8px; }
  .plan { border-top: 1px solid var(--line); border-left: none; }
  .options { grid-template-columns: repeat(2, 1fr); }
  .options button { min-height: 48px; padding: 4px; }
  .plan { overflow-y: auto; }
  .example, ol { min-height: 100px; }
  footer { padding-top: 6px; }
}
@media (max-height: 530px) {
  .panes { flex: none; height: 530px; }
  dialog[open] { overflow-y: auto; }
}
</style>
