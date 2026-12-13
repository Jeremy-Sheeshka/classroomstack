<script setup>
// One tool on its own, filling the screen (?solo=<type>): the site's tool pages open it. It keeps its
// own small database (data/repo.js), so it never touches the teacher's saved stacks; "Add it to a stack"
// opens the app with the tool on a new stack (?add=<type>). ?lang=fr-CA chooses French for it.
import { ref, computed, provide, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue';
import { repo, store, solo } from './data/repo.js';
import { reportError } from './data/status.js';
import { WIDGET_BY_TYPE, componentFor } from './widgets.js';
import { isClassroomTool } from '@classroomstack/catalog';
import { whenSaved } from './data/widgetData.js';
import { carryTool } from './data/carry.js';
import WidgetBoundary from './components/WidgetBoundary.vue';
import WidgetSettings from './components/WidgetSettings.vue';
import WidgetIcon from './components/WidgetIcon.vue';
import ToastHost from './components/ToastHost.vue';
// what tools ask the app for: a class list for the people tools, a picture or PDF for the others (both
// kept in this tool's own database)
import ClassListEditor from './components/ClassListEditor.vue';
import { ui } from './data/ui.js';
import { setLocale, t, tx } from './kit/i18n.js';

const FilePicker = defineAsyncComponent(() => import('./components/FilePicker.vue'));

const def = WIDGET_BY_TYPE[solo];
const current = isClassroomTool(solo);
const usable = ref(current);
const loading = ref(true);
const widget = ref(null);
const stopWatching = store.subscribe(change => {
  if (change.coll === 'widgets' && change.id === widget.value?.id) {
    widget.value = change.doc && !change.doc.trashedAt ? change.doc : null;
  }
});
const name = computed(() => (usable.value ? tx(def.name) : ''));
const settingsOpen = ref(false);
const classFacing = ref(!!document.fullscreenElement);
provide('classFacing', classFacing);
function fullscreenChanged() { classFacing.value = !!document.fullscreenElement; }

async function open() {
  const lang = new URLSearchParams(location.search).get('lang');
  if (lang === 'fr-CA' || lang === 'en-CA') {
    await setLocale(lang);
    const settings = await repo.settings.get();
    if (settings.prefs.locale !== lang) await repo.settings.update({ prefs: { locale: lang } });
  }
  if (!def) return;
  const title = 'solo:' + solo;
  let stack = (await repo.stacks.list()).find(item => item.title === title);
  let screen;
  if (stack) {
    widget.value = (await repo.widgets.list(stack.id)).find(item => item.type === solo) || null;
  } else if (current) {
    ({ stack, screen } = await repo.stacks.create({ title }));
  }
  if (current && !widget.value) {
    screen ||= (await repo.screens.list(stack.id))[0] || await repo.screens.create(stack.id);
    widget.value = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: solo, w: def.w, h: def.h, x: 0, y: 0 });
  }
  usable.value = !!widget.value;
}

async function followLink(event, { carry = false } = {}) {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const href = event.currentTarget.href;
  await whenSaved();
  if (carry && widget.value) carryTool(solo, ((await repo.widgets.get(widget.value.id)) || widget.value).data);
  location.assign(href);
}
// Full screen hides the strip of buttons too, for a clean board; Esc brings them back.
const fullScreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
const onKey = (e) => { if (e.key === 'Escape' && settingsOpen.value) settingsOpen.value = false; };

onMounted(() => {
  window.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', fullscreenChanged);
  const ready = navigator.locks ? navigator.locks.request('classroomstack-solo-' + solo, open) : open();
  ready.catch(reportError).finally(() => {
    loading.value = false;
    document.title = usable.value ? `${name.value} · Classroom Stack` : 'Classroom Stack';
  });
});
onBeforeUnmount(() => {
  stopWatching();
  window.removeEventListener('keydown', onKey);
  document.removeEventListener('fullscreenchange', fullscreenChanged);
});
</script>

<template>
  <main class="solo">
    <template v-if="usable">
      <!-- a strip above the tool, never over it: tools keep their own controls along their top edge -->
      <header class="solo-bar">
        <a class="solo-back" href="/?tools" @click="followLink">← {{ t('toolbox.back') }}</a>
        <h1 class="solo-name">{{ name }}</h1>
        <button class="solo-btn" :aria-label="t('stack.settingsFor', { name })" :title="t('stack.hudSettings')" @click="settingsOpen = !settingsOpen"><WidgetIcon name="Gear" :size="16" /></button>
        <button class="solo-btn" :aria-label="t('solo.fullScreen')" :title="t('solo.fullScreen')" @click="fullScreen">⤢</button>
        <a v-if="current" class="solo-btn text" :href="'/?add=' + solo" @click="followLink($event, { carry: true })">{{ t('solo.addToStack') }}</a>
      </header>
      <div class="solo-stage">
        <div v-if="widget" class="widget solo-widget" :data-widget-type="solo">
          <div class="widget-body">
            <WidgetBoundary v-slot="{ attempt }" :name="name">
              <component :is="componentFor(solo)" :key="attempt" :widget="widget" />
            </WidgetBoundary>
          </div>
        </div>
        <p v-else-if="loading" class="solo-loading" role="status">{{ t('common.loading') }}</p>
      </div>
      <div v-if="settingsOpen && widget" class="solo-settings">
        <WidgetSettings :key="widget.id" :widget="widget" @close="settingsOpen = false" />
      </div>
    </template>
    <div v-else-if="!loading" class="solo-missing">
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
.solo-back { color: var(--signal-ink); font-size: 14px; font-weight: 650; padding: 8px; }
.solo-btn { min-width: 34px; height: 34px; padding: 0 10px; border-radius: 999px; display: inline-grid; place-items: center; color: var(--ink); font-size: 13.5px; font-weight: 600; text-decoration: none; }
.solo-btn:hover { background: var(--surface); }
.solo-btn.text { padding: 0 14px; }
.solo-stage { flex: 1; min-height: 0; padding: 0 12px 12px; }
.solo-loading { padding: 20px; color: var(--muted); text-align: center; }
.solo-widget { position: relative; width: 100%; height: 100%; }
:root:fullscreen .solo-bar { display: none; }
:root:fullscreen .solo-stage { padding: 12px; }
.solo-settings { position: fixed; top: 54px; right: 16px; z-index: 60; }
.solo-missing { height: 100%; display: grid; place-content: center; gap: 14px; text-align: center; color: var(--muted); }
@media (max-width: 560px) {
  .solo-bar { display: grid; grid-template-columns: minmax(0,1fr) auto auto; gap: 2px 4px; padding: 5px 10px; }
  .solo-back { grid-column: 1 / 3; grid-row: 1; justify-self: start; }
  .solo-name { grid-column: 1; grid-row: 2; }
  .solo-btn { grid-row: 2; }
  .solo-btn.text { grid-column: 3; grid-row: 1; padding: 0 6px; }
}
</style>
