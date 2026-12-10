<script setup>
// The home page: the reviewed classroom tools, grouped the way a teacher reaches for them, each shown by a
// picture of the tool itself. Every tool opens on its own in one tap (those that work beside other tools open
// on a new stack); stacks keep a teacher's own files with them.
import { watchEffect } from 'vue';
import { CLASSROOM_GROUPS } from '@classroomstack/catalog';
import { currentLocale, t, tx } from '../kit/i18n.js';
import { repo } from '../data/repo.js';
import { act } from '../data/status.js';
import ToastHost from './ToastHost.vue';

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
      <nav>
        <button @click="changeLanguage" :lang="currentLocale() === 'fr-CA' ? 'en' : 'fr'">{{ currentLocale() === 'fr-CA' ? 'English' : 'Français' }}</button>
        <a href="/?workspace">{{ t('toolbox.saved') }}</a>
      </nav>
    </header>
    <main>
      <div class="intro">
        <h1>{{ t('toolbox.title') }}</h1>
        <p>{{ t('toolbox.intro') }}</p>
        <a class="lessons" href="/?workspace">{{ t('toolbox.openLessons') }}</a>
      </div>
      <section v-for="group in CLASSROOM_GROUPS" :key="group.id" class="group" :aria-labelledby="'group-' + group.id">
        <h2 :id="'group-' + group.id">{{ t('toolbox.group.' + group.id) }}</h2>
        <p v-if="group.onStack" class="group-note">{{ t('toolbox.stackNote') }}</p>
        <ul class="tool-list">
          <li v-for="tool in group.tools" :key="tool.type">
            <a class="tool" :href="group.onStack ? '/?add=' + tool.type : '/?solo=' + tool.type + '&lang=' + currentLocale()" :aria-labelledby="'name-' + tool.type" :aria-describedby="'purpose-' + tool.type">
              <img :src="'/tools/' + tool.type + '.webp'" width="480" height="300" alt="" loading="lazy" decoding="async" />
              <span :id="'name-' + tool.type" class="tool-name">{{ tx(tool.name) }}</span>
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
.toolbox-bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px max(4vw, 20px); border-bottom: 1px solid var(--line); }
.wordmark { display: inline-flex; align-items: center; gap: 10px; font: 750 17px/1.2 var(--font-head); }
nav { display: flex; align-items: center; gap: 18px; font-size: 15px; }
nav button, nav a { padding: 8px 0; color: inherit; font: inherit; text-underline-offset: 3px; }
nav a:hover, nav button:hover { text-decoration: underline; }
main { max-width: 1180px; margin: 0 auto; padding: clamp(24px, 5vh, 52px) max(4vw, 20px) 56px; }
.intro { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; column-gap: 24px; row-gap: 6px; padding-bottom: clamp(18px, 3vh, 28px); border-bottom: 1px solid var(--line); }
h1 { grid-column: 1; font: 750 clamp(28px, 4vw, 40px)/1.1 var(--font-head); letter-spacing: -0.03em; }
.intro p { grid-column: 1; max-width: 62ch; color: var(--muted); font-size: 16px; line-height: 1.5; }
.lessons { grid-column: 2; grid-row: 1 / span 2; align-self: center; padding: 11px 18px; border-radius: 8px; border: 1px solid var(--line-strong); color: var(--ink); font-weight: 650; white-space: nowrap; }
.lessons:hover { background: var(--cloud); }
.group { margin-top: clamp(26px, 4vh, 40px); }
h2 { font: 700 18px/1.2 var(--font-head); letter-spacing: -0.01em; margin-bottom: 12px; }
.group-note { margin: -6px 0 12px; color: var(--muted); font-size: 14px; }
.tool-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 232px), 1fr)); gap: 22px 20px; }
.tool { display: grid; gap: 4px; color: inherit; border-radius: 10px; }
.tool img { display: block; width: 100%; height: auto; aspect-ratio: 8 / 5; object-fit: cover; border-radius: 8px; border: 1px solid var(--line-strong); background: var(--cloud); margin-bottom: 6px; transition: border-color .15s; }
.tool:hover img { border-color: var(--ink); }
.tool:focus-visible { outline: 3px solid var(--signal); outline-offset: 4px; }
.tool-name { font: 700 17px/1.25 var(--font-head); }
.tool-use { color: var(--muted); font-size: 14px; line-height: 1.45; }
@media (max-width: 640px) {
  .intro { grid-template-columns: 1fr; }
  .lessons { grid-column: 1; grid-row: auto; justify-self: start; margin-top: 8px; }
  .tool-list { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 14px; }
  .tool-name { font-size: 15px; }
  .tool-use { font-size: 13px; }
}
</style>
