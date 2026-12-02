<script setup>
// Text: instructions, a question of the day, anything. The text grows or shrinks to fill the widget.
// It can also scroll across like a news ticker (announcements), with each line one after another.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { reducedMotion } from '../../data/prefs.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { text: '', align: 'center', colour: '#111111', background: '', scroll: false, speed: 'medium' }, { wait: 600 });
// Shorter text is shown bigger. 1cqmin is 1% of the widget's smaller side.
const size = computed(() => {
  const len = s.text.length || 12;
  const lines = s.text.split('\n').length;
  return Math.max(4, Math.min(22, 120 / Math.sqrt(len + 4 * lines)));
});

// ---- scrolling: the lines one after another, round and round (still with reduced motion)
const editing = ref(false);
const line = computed(() => s.text.split('\n').map((x) => x.trim()).filter(Boolean).join('   •   '));
const still = computed(() => reducedMotion());
const seconds = computed(() => Math.max(6, (line.value.length + 12) / ({ slow: 3, medium: 5, fast: 8 }[s.speed] || 5)));
</script>

<template>
  <div class="tw" :style="{ background: s.background || 'transparent' }">
    <template v-if="s.scroll && !editing && line">
      <div class="ticker" :class="{ still }" :style="{ color: s.colour }" role="marquee" :aria-label="line">
        <div class="ticker-track" :style="{ animationDuration: seconds + 's' }" aria-hidden="true">
          <span>{{ line }}</span><span>{{ line }}</span>
        </div>
      </div>
      <button class="w-btn ticker-edit" :aria-label="t('widgets.text.editScrolling')" @click="editing = true">✎</button>
    </template>
    <template v-else>
      <textarea v-model="s.text" class="text-area" :style="{ textAlign: s.align, color: s.colour, fontSize: `clamp(12px, ${size}cqmin, 200px)` }" :placeholder="t('widgets.text.placeholder')" :aria-label="widget.title || t('widgets.text.label')"></textarea>
      <button v-if="s.scroll && editing" class="w-btn primary ticker-edit" @click="editing = false">{{ t('widgets.text.doneEditing') }}</button>
    </template>
  </div>
</template>

<style scoped>
.tw { position: relative; width: 100%; height: 100%; display: flex; }
.text-area { flex: 1; width: 100%; height: 100%; border: none; outline: none; resize: none; background: none; padding: 4cqmin; font-family: var(--font-head); font-weight: 700; line-height: 1.25; }
.text-area:focus-visible { outline: 3px solid var(--signal-ink); outline-offset: -4px; }
.text-area::placeholder { color: var(--muted); } /* 4.5:1 even at its smallest */
.ticker { flex: 1; overflow: hidden; display: flex; align-items: center; font: 800 clamp(14px, 48cqh, 180px)/1.1 var(--font-head); white-space: nowrap; mask-image: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent); }
.ticker-track { display: flex; width: max-content; animation: ticker linear infinite; }
.ticker-track span { padding-right: 2.5em; }
.ticker.still .ticker-track { animation: none; }
.ticker.still { mask-image: none; padding: 0 4cqmin; }
.ticker.still .ticker-track span + span { display: none; }
@keyframes ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.ticker-edit { position: absolute; right: 2cqmin; bottom: 2cqmin; opacity: .75; }
.ticker-edit:hover { opacity: 1; }
</style>
