<script setup>
// Website (the Embed tool): keep a web page you trust open inside the screen, saved with the stack so
// it's there next time. Paste the link you have (Google Slides, Docs, Sheets, Drive, Forms, Canva,
// YouTube, Vimeo, or any web page) and it shows the version made for showing inside a page
// (kit/embedUrl.js); some need sharing turned on first, and the note says how. Some sites refuse to
// be shown inside other pages: the bar under the page always opens it in a new tab as well.
import { computed, inject, ref } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import LinkPrompt from '../../kit/LinkPrompt.vue';
import { embedUrl } from '../../kit/embedUrl.js';
import { t } from '../../kit/i18n.js';
const props = defineProps({ widget: Object });
const classFacing = inject('classFacing', false);
const s = useWidgetState(props, { url: '' });
const shown = computed(() => embedUrl(s.url));
const hideNote = ref(false);
// the address the teacher pasted (a share link opens better than its embed view in a tab of its own)
const address = computed(() => {
  const raw = (s.url || '').trim();
  return /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : 'https://' + raw;
});
const host = computed(() => { try { return new URL(address.value).hostname.replace(/^www\./, ''); } catch { return ''; } });
const reloads = ref(0); // Reload starts the page over (a new key makes a new frame)
// YouTube's and Vimeo's players won't play without knowing which site they're on: they get this site's address
// (not the page's), the way the Video tool sends it. Every other page gets no address at all.
const player = computed(() => shown.value?.kind === 'youtube' || shown.value?.kind === 'vimeo');
</script>

<template>
  <LinkPrompt v-if="!s.url || !shown" :label="t('widgets.embed.prompt')" :hint="t('widgets.embed.hint')" @save="(u) => { s.url = u; hideNote = false; }" />
  <div v-else class="emb">
    <div class="frame">
      <iframe :key="reloads" :src="shown.url" :title="t('widgets.embed.titleOf', { site: host || t('widgets.embed.title') })" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation" :referrerpolicy="player ? 'strict-origin-when-cross-origin' : 'no-referrer'" :allow="player ? 'autoplay; encrypted-media; picture-in-picture; fullscreen' : 'fullscreen'" loading="lazy"></iframe>
      <div v-if="shown.note && !hideNote && !classFacing" class="emb-note" role="note">
        <span>{{ t('widgets.embed.notes.' + shown.note) }}</span>
        <button class="w-btn" :aria-label="t('widgets.embed.hideNote')" @click="hideNote = true">×</button>
      </div>
    </div>
    <div v-if="!classFacing" class="bar">
      <span class="site" :title="address">{{ host }}</span>
      <button class="w-btn" :title="t('widgets.embed.reloadHint')" @click="reloads++">{{ t('widgets.embed.reload') }}</button>
      <a class="w-btn" :href="address" target="_blank" rel="noopener noreferrer" :title="t('widgets.embed.newTabHint')">{{ t('widgets.embed.newTab') }} ↗</a>
      <button class="w-btn" @click="s.url = ''">{{ t('widgets.embed.change') }}</button>
    </div>
  </div>
</template>

<style scoped>
.emb { width: 100%; height: 100%; display: flex; flex-direction: column; }
.frame { position: relative; flex: 1; min-height: 0; }
.frame iframe { width: 100%; height: 100%; border: none; display: block; background: #fff; }
.bar { flex: none; display: flex; align-items: center; gap: 1.2cqmin; padding: 1cqmin 1.6cqmin; border-top: 1px solid var(--line); background: var(--surface); }
.bar .w-btn { font-size: clamp(10px, 2.8cqmin, 15px); text-decoration: none; white-space: nowrap; }
.site { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font: 600 clamp(10px, 2.8cqmin, 15px)/1.2 var(--font); }
.emb-note { position: absolute; left: 2cqmin; right: 2cqmin; top: 2cqmin; display: flex; align-items: flex-start; gap: 2cqmin; padding: 2cqmin 3cqmin; border-radius: 2cqmin; background: var(--yellow-soft); color: var(--yellow-ink); font-size: clamp(10px, 3.8cqmin, 18px); font-weight: 600; box-shadow: var(--shadow-md); }
.emb-note span { flex: 1; }
</style>
