<script setup>
// Image: show a picture from your computer (saved in Classroom Stack) or from a web link.
import { computed, inject } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useFile } from '../../kit/fileUrl.js';
import LinkPrompt from '../../kit/LinkPrompt.vue';
import { saveWidgetData } from '../../data/widgetData.js';
import { pickFile } from '../../data/ui.js';
import { reconnect } from '../../data/library.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const classFacing = inject('classFacing', false);
const s = useWidgetState(props, { fileId: null, url: '', fit: 'contain', alt: '' });
const file = useFile(() => s.fileId);
const src = computed(() => (s.fileId ? file.url.value : s.url));
async function choose() {
  const doc = await pickFile({ kinds: ['image'], title: t('widgets.media.choosePicture'), folder: '/Pictures' });
  if (!doc) return;
  s.fileId = doc.id; s.url = ''; s.alt = doc.name.replace(/\.[^.]+$/, '');
  await saveWidgetData(props.widget, { fileId: s.fileId, url: '', alt: s.alt }); // a one-off choice: save right away
}
async function doReconnect() { if (await reconnect(file.reconnect.value)) file.retry(); }
function clear() { s.fileId = null; s.url = ''; }
</script>

<template>
  <div v-if="classFacing && ((!s.fileId && !s.url) || file.reconnect.value || file.missing.value)" class="pick w-muted">{{ t('widgets.media.unavailable') }}</div>
  <div v-else-if="!s.fileId && !s.url" class="pick">
    <button class="w-btn primary" @click="choose">{{ t('widgets.media.choosePicture') }}</button>
    <LinkPrompt :label="t('widgets.image.paste')" placeholder="https://" @save="(u) => (s.url = u)" />
  </div>
  <div v-else-if="s.fileId && file.reconnect.value" class="pick">
    <span class="w-muted">{{ t('widgets.media.reconnectHelp') }}</span>
    <button class="w-btn primary" @click="doReconnect">{{ t('widgets.media.reconnect') }}</button>
  </div>
  <div v-else class="img">
    <img v-if="src" :src="src" :alt="s.alt" :style="{ objectFit: s.fit }" />
    <span v-else-if="s.fileId && file.missing.value" class="w-muted">{{ t('widgets.media.missing') }}</span>
    <button v-if="!classFacing" class="w-btn change" @click="clear">{{ t('widgets.media.change') }}</button>
  </div>
</template>

<style scoped>
.pick { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1cqmin; padding-top: 4cqmin; }
.img { position: relative; width: 100%; height: 100%; background: var(--cloud); }
.img img { width: 100%; height: 100%; display: block; }
.change { position: absolute; right: 2cqmin; bottom: 2cqmin; opacity: .8; }
</style>
