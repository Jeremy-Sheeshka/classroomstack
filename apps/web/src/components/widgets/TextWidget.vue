<script setup>
// Text: instructions, a question of the day, anything. The text grows or shrinks to fill the widget.
// It can also scroll across like a news ticker (announcements), with each line one after another.
import { ref, computed, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { reducedMotion } from '../../data/prefs.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { text: '', align: 'center', colour: '#111111', background: '', scroll: false, speed: 'medium' }, { wait: 600 });
// Measure the actual wrapped lines. Character counts miss wide words, line
// breaks and the different shapes a text box can take beside another tool.
const field = ref(null);
function fit() {
  const el = field.value;
  if (!el?.clientHeight) return;
  let lo = 12, hi = Math.min(180, Math.floor(Math.min(el.clientHeight, el.clientWidth) * .2));
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    el.style.fontSize = mid + 'px';
    if (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth) lo = mid;
    else hi = mid - 1;
  }
  el.style.fontSize = lo + 'px';
}
watch(field, (el, _, cleanup) => {
  if (!el) return;
  const observer = new ResizeObserver(fit);
  observer.observe(el);
  document.fonts.ready.then(fit);
  cleanup(() => observer.disconnect());
}, { flush: 'post' });
watch(() => s.text, fit, { flush: 'post' });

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
      <textarea ref="field" v-model="s.text" class="text-area" :style="{ textAlign: s.align, color: s.colour }" :placeholder="t('widgets.text.placeholder')" :aria-label="widget.title || t('widgets.text.label')"></textarea>
      <button v-if="s.scroll && editing" class="w-btn primary ticker-edit" @click="editing = false">{{ t('widgets.text.doneEditing') }}</button>
    </template>
  </div>
</template>

<style scoped>
.tw { position: relative; width: 100%; height: 100%; display: flex; }
.text-area { flex: 1; min-width: 0; min-height: 0; width: 100%; height: 100%; border: none; outline: none; resize: none; background: none; padding: 4cqmin; font-family: var(--font-head); font-weight: 700; line-height: 1.25; }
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
