<script setup>
// Embed: show a web page you trust inside the screen. Paste the link you have (Google Slides, Docs,
// Sheets, Drive, Forms, Canva, YouTube, Vimeo...) and it shows the version made for showing inside a
// page (kit/embedUrl.js); some need sharing turned on first, and the note says how. Some sites refuse
// to be shown inside other pages; for those, use a Link instead.
import { computed, ref } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import LinkPrompt from '../../kit/LinkPrompt.vue';
import { embedUrl } from '../../kit/embedUrl.js';
import { t } from '../../kit/i18n.js';
const props = defineProps({ widget: Object });
const s = useWidgetState(props, { url: '' });
const shown = computed(() => embedUrl(s.url));
const hideNote = ref(false);
</script>

<template>
  <LinkPrompt v-if="!s.url || !shown" :label="t('widgets.embed.prompt')" :hint="t('widgets.embed.hint')" @save="(u) => { s.url = u; hideNote = false; }" />
  <div v-else class="emb">
    <iframe :src="shown.url" :title="t('widgets.embed.title')" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation" referrerpolicy="no-referrer" allow="fullscreen" loading="lazy"></iframe>
    <div v-if="shown.note && !hideNote" class="emb-note" role="note">
      <span>{{ t('widgets.embed.notes.' + shown.note) }}</span>
      <button class="w-btn" :aria-label="t('widgets.embed.hideNote')" @click="hideNote = true">×</button>
    </div>
    <button class="w-btn change" @click="s.url = ''">{{ t('widgets.video.change') }}</button>
  </div>
</template>

<style scoped>
.emb { position: relative; width: 100%; height: 100%; }
.emb iframe { width: 100%; height: 100%; border: none; display: block; background: #fff; }
.change { position: absolute; right: 2cqmin; bottom: 2cqmin; opacity: .8; }
.emb-note { position: absolute; left: 2cqmin; right: 2cqmin; top: 2cqmin; display: flex; align-items: flex-start; gap: 2cqmin; padding: 2cqmin 3cqmin; border-radius: 2cqmin; background: var(--yellow-soft); color: var(--yellow-ink); font-size: clamp(10px, 3.8cqmin, 18px); font-weight: 600; box-shadow: var(--shadow-md); }
.emb-note span { flex: 1; }
</style>
