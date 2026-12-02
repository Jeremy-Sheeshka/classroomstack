<script setup>
// The Library page: link the Teaching folder (Chrome, Edge, Chromebooks), or copy files and folders
// into Classroom Stack, then show anything on a screen in one tap.
import { ref, onMounted } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import LibraryBrowser from './LibraryBrowser.vue';
import { canLinkFolders, linkFolder, addFiles, addLink, refreshAll } from '../data/library.js';
import { t } from '../kit/i18n.js';

defineProps({ destination: Object, browse: Object });
const emit = defineEmits(['show-file']);
const filesInput = ref(null);
const folderInput = ref(null);
onMounted(() => { refreshAll(); });

async function onFiles(e) { const list = [...(e.target.files || [])]; e.target.value = ''; if (list.length) await addFiles(list); }
async function newLink() {
  const url = (window.prompt(t('library.linkPrompt'), 'https://') || '').trim();
  if (!/^https?:\/\/\S+\.\S+/.test(url)) return;
  const name = (window.prompt(t('library.linkName'), url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]) || '').trim();
  await addLink(name || url, url);
}
</script>

<template>
  <main class="board library-view">
    <div class="board-head">
      <div>
        <h2>{{ t('library.title') }}</h2>
        <p v-if="destination" class="tc-sub">{{ t('library.destination', { screen: destination.screen.title, stack: destination.stack.title }) }}</p>
        <p v-else-if="destination === null" class="tc-sub">{{ t('library.startWithFile') }}</p>
      </div>
      <div class="board-head-actions">
        <button v-if="canLinkFolders" class="btn-primary" :title="t('library.linkHelp')" @click="linkFolder"><WidgetIcon name="Briefcase" :size="14" />{{ t('library.linkFolder') }}</button>
        <button class="btn-ghost" @click="filesInput.click()"><WidgetIcon name="plus" :size="14" />{{ t('library.addFiles') }}</button>
        <button class="btn-ghost" :title="t('library.addFolderHelp')" @click="folderInput.click()">{{ t('library.addFolder') }}</button>
        <button class="btn-ghost" @click="newLink">{{ t('library.addLink') }}</button>
        <input ref="filesInput" type="file" multiple hidden :aria-label="t('library.addFiles')" @change="onFiles" />
        <input ref="folderInput" type="file" webkitdirectory multiple hidden :aria-label="t('library.addFolder')" @change="onFiles" />
      </div>
    </div>
    <p v-if="canLinkFolders" class="w-muted help">{{ t('library.linkHelp') }}</p>
    <LibraryBrowser :browse="browse" @show="(file) => emit('show-file', file)" />
  </main>
</template>

<style scoped>
.library-view { display: flex; flex-direction: column; gap: 14px; }
.board-head > div:first-child { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
.board-head-actions { flex-wrap: wrap; max-width: 100%; }
.help { margin-top: -6px; font-size: 13.5px; }
</style>
