<script setup>
// Work symbols: show the class how to work right now. Tap the small symbols to switch.
import { computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const SYMBOLS = [
  { key: 'silent', icon: '🤫', label: 'widgets.workSymbols.silent' },
  { key: 'whisper', icon: '🗣️', label: 'widgets.workSymbols.whisper' },
  { key: 'partner', icon: '👥', label: 'widgets.workSymbols.partner' },
  { key: 'group', icon: '🧑‍🤝‍🧑', label: 'widgets.workSymbols.group' },
  { key: 'hands', icon: '✋', label: 'widgets.workSymbols.hands' },
  { key: 'listen', icon: '👂', label: 'widgets.workSymbols.listen' },
  { key: 'ask3', icon: '3️⃣', label: 'widgets.workSymbols.ask3' },
  { key: 'tidy', icon: '🧹', label: 'widgets.workSymbols.tidy' },
];
const s = useWidgetState(props, { current: 'silent' });
const cur = computed(() => SYMBOLS.find((x) => x.key === s.current) || SYMBOLS[0]);
</script>

<template>
  <div class="ws w-fill">
    <div class="big" aria-live="polite"><span class="icon" aria-hidden="true">{{ cur.icon }}</span><span class="text">{{ t(cur.label) }}</span></div>
    <div class="choices" role="radiogroup" :aria-label="t('widgets.workSymbols.how')">
      <button v-for="x in SYMBOLS" :key="x.key" class="choice" role="radio" :aria-checked="s.current === x.key" :aria-label="t(x.label)" :title="t(x.label)" :class="{ on: s.current === x.key }" @click="s.current = x.key">{{ x.icon }}</button>
    </div>
  </div>
</template>

<style scoped>
.ws { gap: 2cqmin; }
.big { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.5cqmin; }
.icon { font-size: min(34cqw, 38cqh); line-height: 1; }
.text { font: 800 clamp(12px, 8cqmin, 64px)/1.1 var(--font-head); }
.choices { display: flex; gap: 1.2cqmin; flex-wrap: wrap; justify-content: center; }
.choice { font-size: clamp(14px, 6.5cqmin, 40px); line-height: 1; padding: .2em; border-radius: .3em; border: 2px solid transparent; }
.choice.on { border-color: var(--signal); background: var(--signal-soft); }
</style>
