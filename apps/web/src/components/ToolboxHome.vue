<script setup>
// The home page: the reviewed classroom tools, grouped the way a teacher reaches for them, each shown by a
// picture of the tool itself. Every tool opens on its own in one tap (those that work beside other tools open
// on a new stack); stacks keep a teacher's own files with them.
import { computed, watchEffect, watch, onMounted } from 'vue';
import { prefs, prefsReady } from '../data/prefs.js';
import ToolFilters from './ToolFilters.vue';
import WidgetIcon from './WidgetIcon.vue';
import { useToolFilter } from '../kit/toolFilter.js';
import { currentLocale, t, tx } from '../kit/i18n.js';
import { repo } from '../data/repo.js';
import { act } from '../data/status.js';
import ToastHost from './ToastHost.vue';

const { query, category, groups, reset } = useToolFilter();
onMounted(() => {
  // Explicit tool links and the rail's All tools link win over the start preference.
  if (location.search || location.hash) return;
  const start = () => { if (prefs.startInStacks) location.replace('/?workspace'); };
  if (prefsReady.value) start();
  else watch(prefsReady, start, { once: true });
});
const compact = computed(() => prefs.compactTools);
function toggleCompact() {
  return act(null, () => repo.settings.update({ prefs: { compactTools: !compact.value } }));
}
watch([query, category, compact], () => window.scrollTo(0, 0));

function changeLanguage() {
  const locale = currentLocale() === 'fr-CA' ? 'en-CA' : 'fr-CA';
  return act(null, () => repo.settings.update({ prefs: { locale } }));
}
watchEffect(() => { document.title = t('toolbox.title') + ' · Classroom Stack'; });
</script>

<template>
  <div class="toolbox">
    <header class="toolbox-bar">
      <span class="wordmark"><img src="/favicon.svg" width="30" height="30" alt="" /> Classroom Stack</span>
      <ToolFilters v-model:query="query" v-model:category="category" />
      <nav>
        <button @click="changeLanguage" :lang="currentLocale() === 'fr-CA' ? 'en' : 'fr'">{{ currentLocale() === 'fr-CA' ? 'English' : 'Français' }}</button>
        <a href="/?workspace">{{ t('toolbox.saved') }}</a>
      </nav>
    </header>
    <main :class="{ compact }">
      <div class="intro">
        <h1>{{ t('toolbox.title') }}</h1>
        <p>{{ t('toolbox.intro') }}</p>
        <div class="actions">
          <a class="btn-ghost" href="/?workspace">{{ t('toolbox.openLessons') }}</a>
          <a class="btn-primary" href="/?workspace&build"><WidgetIcon name="plus" :size="16" />{{ t('builder.build') }}</a>
        </div>
      </div>
      <div v-if="!groups.length" class="empty">
        <p role="status">{{ t('dock.noMatch', { q: query }) }}</p>
        <button class="btn-ghost" @click="reset">{{ t('toolbox.clear') }}</button>
      </div>
      <button v-else class="compact-toggle" :aria-pressed="compact" @click="toggleCompact">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 4h2m3 0h11M1 9h2m3 0h11M1 14h2m3 0h11"/></svg>
        {{ t('toolbox.compact') }}
      </button>
      <section v-for="group in groups" :key="group.id" class="group" :aria-labelledby="'group-' + group.id">
        <h2 :id="'group-' + group.id">{{ t('toolbox.group.' + group.id) }}</h2>
        <p v-if="group.onStack" class="group-note">{{ t('toolbox.stackNote') }}</p>
        <ul class="tool-list">
          <li v-for="tool in group.tools" :key="tool.type">
            <a class="tool" :href="group.onStack ? '/?add=' + tool.type : '/?solo=' + tool.type + '&lang=' + currentLocale()" :aria-labelledby="'name-' + tool.type" :aria-describedby="'purpose-' + tool.type">
              <img v-if="!compact" :src="'/tools/' + tool.type + '.webp'" width="480" height="300" alt="" loading="lazy" decoding="async" />
              <span :id="'name-' + tool.type" class="tool-name"><WidgetIcon :name="tool.icon" :size="24" />{{ tx(tool.name) }}</span>
              <span :id="'purpose-' + tool.type" class="tool-use">{{ t('toolbox.' + tool.type) }}</span>
            </a>
          </li>
        </ul>
      </section>
    </main>
    <ToastHost />
  </div>
</template>

<style scoped>
.toolbox { min-height: 100%; background: var(--paper); color: var(--ink); }
.toolbox-bar { position: sticky; top: 0; z-index: 1; background: var(--paper); display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px max(4vw, 20px); border-bottom: 1px solid var(--line); }
.wordmark { display: inline-flex; align-items: center; gap: 10px; font: 750 17px/1.2 var(--font-head); }
.filters { width: min(46vw, 580px); }
nav { display: flex; align-items: center; gap: 18px; font-size: 15px; }
nav button, nav a { padding: 8px 0; color: inherit; font: inherit; text-underline-offset: 3px; }
nav a:hover, nav button:hover { text-decoration: underline; }
main { max-width: 1180px; margin: 0 auto; padding: clamp(24px, 5vh, 52px) max(4vw, 20px) 56px; }
.intro { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; column-gap: 24px; row-gap: 6px; padding-bottom: clamp(18px, 3vh, 28px); border-bottom: 1px solid var(--line); }
h1 { grid-column: 1; font: 750 clamp(28px, 4vw, 40px)/1.1 var(--font-head); letter-spacing: -0.03em; }
.intro p { grid-column: 1; max-width: 56ch; color: var(--muted); font-size: 16px; line-height: 1.5; }
.actions { grid-column: 2; grid-row: 1 / span 2; display: flex; gap: 8px; align-self: center; flex-wrap: wrap; }
.actions a { min-height: 46px; font-size: 15px; justify-content: center; }
.compact-toggle { float: right; display: flex; align-items: center; gap: 7px; margin-top: 14px; min-height: 44px; padding: 0 10px; font-size: 14px; font-weight: 550; border-radius: 9px; }
.compact-toggle:hover, .compact-toggle[aria-pressed=true] { color: var(--signal-ink); background: var(--signal-soft); }
.empty { padding-block: 30px; overflow-wrap: anywhere; }
.empty button { margin-top: 12px; }
.group { margin-top: 26px; }
h2 { font: 700 18px/1.2 var(--font-head); letter-spacing: -0.01em; margin-bottom: 12px; }
.group-note { margin: -6px 0 12px; color: var(--muted); font-size: 14px; }
.tool-list { clear: both; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 232px), 1fr)); gap: 22px 20px; }
.tool { scroll-margin-top: 122px; display: grid; gap: 4px; color: inherit; border-radius: 10px; }
.tool img { display: block; width: 100%; height: auto; aspect-ratio: 8 / 5; object-fit: cover; border-radius: 8px; border: 1px solid var(--line-strong); background: var(--cloud); margin-bottom: 6px; transition: border-color .15s; }
.tool:hover img { border-color: var(--ink); }
.tool:focus-visible { outline: 3px solid var(--signal); outline-offset: 4px; }
.tool-name { display: flex; align-items: center; gap: 7px; font: 700 17px/1.25 var(--font-head); }
.tool-use { color: var(--muted); font-size: 14px; line-height: 1.45; }
.compact .tool-list { gap: 8px; }
.compact .tool { height: 100%; min-height: 58px; align-items: center; border: 1px solid var(--line-strong); padding: 8px 12px; }
.compact .tool:hover { border-color: var(--signal); background: var(--signal-soft); }
.compact .tool-use { display: none; }
@media (max-width: 860px) {
  .toolbox-bar { flex-wrap: wrap; gap: 6px; }
  .filters { order: 3; width: 100%; }
  .wordmark { font-size: 15px; gap: 6px; }
  nav { gap: 10px; font-size: 14px; }
}
@media (max-width: 720px) {
  .intro { grid-template-columns: 1fr; }
  .actions { grid-column: 1; grid-row: auto; justify-self: start; margin-top: 8px; }
  .tool-list { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 14px; }
  .tool-name { font-size: 15px; }
  .tool-use { font-size: 13px; }
}
@media (max-width: 480px) {
  .toolbox-bar { padding: 6px 12px 10px; }
  .wordmark { font-size: 14px; }
  .wordmark img { width: 24px; height: 24px; }
  .actions a { padding-inline: 10px; font-size: 14px; }
  .compact .tool { padding-inline: 7px; }
  .tool-name { overflow-wrap: anywhere; }
}
</style>
