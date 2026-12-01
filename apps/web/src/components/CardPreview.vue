<script setup>
// A small picture of a screen for stack and template cards: each widget as a box showing its words
// (text, questions, prompts) or else its icon. Drawn from plain data, so no widget code loads.
import { computed } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import { WIDGET_BY_TYPE } from '../widgets.js';
import { t } from '../kit/i18n.js';

const props = defineProps({ preview: { type: Object, default: null } });
const WORDY = new Set(['text', 'document', 'journal', 'poll', 'link', 'countdown']);
const background = computed(() => {
  const b = props.preview && props.preview.background;
  if (b && (b.kind === 'colour' || b.kind === 'gradient')) return b.value;
  if (b && (b.kind === 'image' || b.kind === 'file')) return 'var(--cloud)'; // pictures stay out of previews
  return '#fff';
});
const boxes = computed(() => ((props.preview && props.preview.widgets) || []).map((w) => ({
  style: { left: w.x / 16 + '%', top: w.y / 9 + '%', width: w.w / 16 + '%', height: w.h / 9 + '%' },
  icon: WIDGET_BY_TYPE[w.type] ? WIDGET_BY_TYPE[w.type].icon : 'Widget Library',
  words: WORDY.has(w.type) ? w.text : '',
})));
</script>

<template>
  <div class="card-preview" :style="{ background }" aria-hidden="true">
    <div v-for="(b, i) in boxes" :key="i" class="cp-box" :style="b.style">
      <span v-if="b.words" class="cp-words">{{ b.words }}</span>
      <span v-else class="cp-icon"><WidgetIcon :name="b.icon" :size="28" /></span>
    </div>
    <span v-if="preview && !boxes.length" class="cp-empty">{{ t('home.emptyScreen') }}</span>
  </div>
</template>

<style scoped>
.card-preview { position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; border-radius: 6px; box-shadow: 0 1px 4px rgba(17,17,17,.14); container-type: inline-size; }
.cp-box { position: absolute; display: grid; place-items: center; overflow: hidden; padding: 0.8cqw; background: #fff; border: 1px solid rgba(17,17,17,.12); border-radius: 1.2cqw; }
.cp-words { font: 700 3.2cqw/1.15 var(--font-head); color: var(--ink); text-align: center; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.cp-icon { display: grid; place-items: center; width: min(60%, 9cqw); }
.cp-icon :deep(svg) { width: 100%; height: auto; }
.cp-empty { position: absolute; inset: 0; display: grid; place-items: center; font-size: 12px; color: var(--muted); }
</style>
