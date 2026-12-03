<script setup>
// One tool on its own, filling the screen (?solo=<type>): the site's tool pages open it. It keeps its
// own small database (data/repo.js), so it never touches the teacher's saved stacks; "Add it to a stack"
// opens the app with the tool on a new stack (?add=<type>). ?lang=fr-CA chooses French for it.
import { ref, computed, provide, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue';
import { repo, solo } from './data/repo.js';
import { act, reportError } from './data/status.js';
import { useBoard } from './data/board.js';
import { WIDGET_BY_TYPE, componentFor } from './widgets.js';
import WidgetBoundary from './components/WidgetBoundary.vue';
import WidgetSettings from './components/WidgetSettings.vue';
import WidgetIcon from './components/WidgetIcon.vue';
import ToastHost from './components/ToastHost.vue';
// what tools ask the app for: a class list for the people tools, a picture or PDF for the others (both
// kept in this tool's own database)
import ClassListEditor from './components/ClassListEditor.vue';
import { ui } from './data/ui.js';
import { t, tx } from './kit/i18n.js';

const FilePicker = defineAsyncComponent(() => import('./components/FilePicker.vue'));

const def = WIDGET_BY_TYPE[solo];
const usable = !!(def && def.status === 'stable');
const stackId = ref(null);
const board = useBoard(stackId);
const widget = computed(() => board.widgets.value.find((w) => w.type === solo && !w.trashedAt) || null);
const name = computed(() => (usable ? tx(def.name) : ''));
const settingsOpen = ref(false);
const classFacing = ref(!!document.fullscreenElement);
provide('classFacing', classFacing);
function fullscreenChanged() { classFacing.value = !!document.fullscreenElement; }

async function open() {
  const lang = new URLSearchParams(location.search).get('lang');
  if (lang === 'fr-CA' || lang === 'en-CA') await act(null, () => repo.settings.update({ prefs: { locale: lang, timeFormat: lang === 'fr-CA' ? '24h' : '12h' } }));
  // one stack per tool in this database, made the first time the tool is opened here
  const title = 'solo:' + solo;
  let stack = (await repo.stacks.list()).find((s) => s.title === title);
  if (!stack) stack = (await act(null, () => repo.stacks.create({ title }))).stack;
  stackId.value = stack.id;
  await board.reload();
  if (!widget.value) await board.addWidget(solo, { x: 0, y: 0 });
}

// Full screen hides the strip of buttons too, for a clean board; Esc brings them back.
const fullScreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
const onKey = (e) => { if (e.key === 'Escape' && settingsOpen.value) settingsOpen.value = false; };

onMounted(() => {
  document.title = usable ? `${name.value} · Classroom Stack` : 'Classroom Stack';
  window.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', fullscreenChanged);
  if (usable) open().catch(reportError);
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey);
  document.removeEventListener('fullscreenchange', fullscreenChanged);
});
</script>

<template>
  <main class="solo">
    <template v-if="usable">
      <!-- a strip above the tool, never over it: tools keep their own controls along their top edge -->
      <header class="solo-bar">
        <h1 class="solo-name">{{ name }}</h1>
        <button class="solo-btn" :aria-label="t('stack.settingsFor', { name })" :title="t('stack.hudSettings')" @click="settingsOpen = !settingsOpen"><WidgetIcon name="Gear" :size="16" /></button>
        <button class="solo-btn" :aria-label="t('solo.fullScreen')" :title="t('solo.fullScreen')" @click="fullScreen">⤢</button>
        <a class="solo-btn text" :href="'/?add=' + solo">{{ t('solo.addToStack') }}</a>
        <a class="solo-btn text" href="/">{{ t('solo.openApp') }}</a>
      </header>
      <div class="solo-stage">
        <div v-if="widget" class="widget solo-widget" :data-widget-type="solo">
          <div class="widget-body">
            <WidgetBoundary v-slot="{ attempt }" :name="name">
              <component :is="componentFor(solo)" :key="attempt" :widget="widget" />
            </WidgetBoundary>
          </div>
        </div>
      </div>
      <div v-if="settingsOpen && widget" class="solo-settings">
        <WidgetSettings :key="widget.id" :widget="widget" @close="settingsOpen = false" />
      </div>
    </template>
    <div v-else class="solo-missing">
      <p>{{ t('solo.missing') }}</p>
      <a class="btn-primary" href="/">{{ t('solo.openApp') }}</a>
    </div>
    <ClassListEditor />
    <FilePicker v-if="ui.picker" />
    <ToastHost />
  </main>
</template>

<style scoped>
.solo { position: fixed; inset: 0; display: flex; flex-direction: column; background: var(--cloud); }
.solo-bar { flex: none; display: flex; align-items: center; gap: 4px; padding: 8px 12px 8px 18px; }
.solo-name { margin-right: auto; font: 700 15px/1.2 var(--font-head); color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.solo-btn { min-width: 34px; height: 34px; padding: 0 10px; border-radius: 999px; display: inline-grid; place-items: center; color: var(--ink); font-size: 13.5px; font-weight: 600; text-decoration: none; }
.solo-btn:hover { background: var(--surface); }
.solo-btn.text { padding: 0 14px; }
.solo-stage { flex: 1; min-height: 0; padding: 0 12px 12px; }
.solo-widget { position: relative; width: 100%; height: 100%; }
:root:fullscreen .solo-bar { display: none; }
:root:fullscreen .solo-stage { padding: 12px; }
.solo-settings { position: fixed; top: 54px; right: 16px; z-index: 60; }
.solo-missing { height: 100%; display: grid; place-content: center; gap: 14px; text-align: center; color: var(--muted); }
@media (max-width: 560px) { .solo-btn.text { display: none; } }
</style>
