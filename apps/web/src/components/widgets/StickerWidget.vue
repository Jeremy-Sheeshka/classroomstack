<script setup>
// Sticker: a big, cheerful picture. Pick from the set, or use a picture of your own from the Library.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useFile } from '../../kit/fileUrl.js';
import { saveWidgetData } from '../../data/widgetData.js';
import { pickFile } from '../../data/ui.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const SET = ['⭐', '🌟', '🎉', '👍', '🏆', '🎯', '💡', '📚', '✏️', '🍎', '🌈', '🔥', '❤️', '😊', '🦉', '🐻', '🦊', '🐢', '🚀', '🌎', '☀️', '❄️', '🍁', '🎨', '🎵', '🧠', '🙌', '✅'];
const s = useWidgetState(props, { emoji: '⭐', url: null, fileId: null });
const file = useFile(() => s.fileId);
const src = computed(() => (s.fileId ? file.url.value : s.url));
const picking = ref(false);
function choose(e) { s.emoji = e; s.url = null; s.fileId = null; picking.value = false; }
async function choosePicture() {
  const doc = await pickFile({ kinds: ['image'], title: t('widgets.media.choosePicture'), folder: '/Stickers' });
  picking.value = false;
  if (!doc) return;
  s.fileId = doc.id; s.url = null;
  await saveWidgetData(props.widget, { fileId: s.fileId, url: null }); // a one-off choice: save right away
}
</script>

<template>
  <div class="st w-fill">
    <div v-if="picking" class="choose">
      <div class="set" role="listbox" :aria-label="t('widgets.sticker.choose')">
        <button v-for="e in SET" :key="e" class="opt" role="option" :aria-selected="!s.fileId && s.emoji === e" @click="choose(e)">{{ e }}</button>
      </div>
      <button class="w-btn" @click="choosePicture">{{ t('widgets.sticker.ownPicture') }}</button>
    </div>
    <template v-else>
      <button v-if="src" class="pic-btn" :aria-label="t('widgets.sticker.change')" :title="t('widgets.sticker.tap')" @click="picking = true"><img :src="src" alt="" class="pic" /></button>
      <button v-else class="big" :aria-label="t('widgets.sticker.change')" :title="t('widgets.sticker.tap')" @click="picking = true">{{ s.emoji }}</button>
    </template>
  </div>
</template>

<style scoped>
.big { font-size: min(70cqw, 70cqh); line-height: 1; }
.pic-btn { width: 100%; height: 100%; display: grid; place-items: center; }
.pic { max-width: 100%; max-height: 100%; object-fit: contain; }
.choose { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; }
.set { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(max(28px, 14cqmin), 1fr)); gap: 1cqmin; overflow: auto; }
.opt { font-size: clamp(16px, 9cqmin, 48px); line-height: 1.2; border-radius: .25em; }
.opt[aria-selected="true"] { background: var(--signal-soft); }
.choose > .w-btn { align-self: center; flex: none; }
</style>
