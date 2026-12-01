<script setup>
// Bubble letters: type a word or a few, and they're drawn as puffy outlined letters: white to colour in, or
// in colours. Big on the board for a welcome or a title; printed on one sheet to colour, or across several
// for a banner (the Poster maker's way of printing big).
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { BUBBLE_LOOKS, layoutBubbles, drawBubbles, bubblePicture } from '../../kit/bubbleText.js';
import { plan, OVERLAP } from '../../kit/data/poster.js';
import { printPoster, posterSize } from '../../kit/posterPrint.js';
import { openPrintWindow } from '../../kit/printPages.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { text: t('widgets.bubbles.sample'), look: 'rainbow', across: 1, paper: 'letter', landscape: true });
const lines = computed(() => String(s.text || '').split('\n').map((l) => l.trim().slice(0, 30)).filter(Boolean).slice(0, 4));

// the board: the words as big as the widget allows
const stage = ref(null);
const canvas = ref(null);
const ratio = ref(3);
function draw() {
  const el = stage.value, cv = canvas.value;
  if (!el || !cv || !el.clientWidth || !el.clientHeight) return;
  const ctx = cv.getContext('2d');
  if (!lines.value.length) { cv.width = 1; cv.height = 1; return; }
  const base = layoutBubbles(ctx, lines.value, 100);
  ratio.value = base.width / base.height;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const size = 100 * Math.min(el.clientWidth / base.width, el.clientHeight / base.height);
  const layout = layoutBubbles(ctx, lines.value, size * dpr);
  cv.width = Math.ceil(layout.width);
  cv.height = Math.ceil(layout.height);
  cv.style.width = `${layout.width / dpr}px`;
  cv.style.height = `${layout.height / dpr}px`;
  drawBubbles(ctx, layout, s.look);
}
let ro = null;
onMounted(() => {
  ro = new ResizeObserver(draw);
  ro.observe(stage.value);
  document.fonts.load("800 100px 'Plus Jakarta Sans'").then(draw, draw);
});
onUnmounted(() => ro && ro.disconnect());
watch([lines, () => s.look], draw, { deep: true });

const layout = computed(() => plan({ ratio: ratio.value, across: s.across, paper: s.paper, landscape: s.landscape, overlap: s.across > 1 ? OVERLAP : 0 }));
async function print() {
  if (!lines.value.length) return;
  const win = openPrintWindow(t('widgets.bubbles.gettingReady'));
  const pic = await bubblePicture(lines.value, s.look, Math.min(9000, (layout.value.poster.w / 25.4) * 150));
  const exact = plan({ ratio: pic.ratio, across: s.across, paper: s.paper, landscape: s.landscape, overlap: s.across > 1 ? OVERLAP : 0 });
  printPoster({ url: pic.url, layout: exact, title: lines.value.join(' '), win });
  setTimeout(() => URL.revokeObjectURL(pic.url), 5 * 60000);
}
</script>

<template>
  <div class="bl">
    <div ref="stage" class="stage">
      <canvas v-show="lines.length" ref="canvas" role="img" :aria-label="lines.join(' ')"></canvas>
      <p v-if="!lines.length" class="w-muted hint">{{ t('widgets.bubbles.empty') }}</p>
    </div>
    <div class="w-row edit">
      <textarea v-model="s.text" v-keep-typing class="w-input words" rows="2" maxlength="130" :aria-label="t('widgets.bubbles.words')" :placeholder="t('widgets.bubbles.words')"></textarea>
      <div class="looks" role="radiogroup" :aria-label="t('widgets.bubbles.look')">
        <button v-for="(cs, k) in BUBBLE_LOOKS" :key="k" class="look" role="radio" :aria-checked="s.look === k" :title="t('widgets.bubbles.looks.' + k)" :aria-label="t('widgets.bubbles.looks.' + k)" :style="{ background: cs.length > 1 ? `linear-gradient(90deg, ${cs.join(', ')})` : cs[0] }" @click="s.look = k"></button>
      </div>
    </div>
    <div class="w-row bar">
      <label>{{ t('widgets.poster.across') }}
        <select v-model.number="s.across" class="w-input"><option v-for="n in 8" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <label>{{ t('widgets.poster.paper') }}
        <select v-model="s.paper" class="w-input"><option value="letter">{{ t('widgets.poster.letter') }}</option><option value="a4">A4</option></select>
      </label>
      <label>{{ t('widgets.poster.sheets') }}
        <select v-model="s.landscape" class="w-input"><option :value="false">{{ t('widgets.poster.upright') }}</option><option :value="true">{{ t('widgets.poster.sideways') }}</option></select>
      </label>
      <span class="w-muted size">{{ posterSize(layout.poster) }}</span>
      <button class="w-btn primary" :disabled="!lines.length" @click="print">🖨️ {{ t('widgets.poster.print', { n: layout.tiles.length }) }}</button>
    </div>
  </div>
</template>

<style scoped>
.bl { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 2.5cqmin; }
.stage { flex: 1; min-height: 0; display: grid; place-items: center; overflow: hidden; }
.hint { font-size: clamp(11px, 4cqmin, 22px); text-align: center; }
.edit { flex: none; align-items: center; gap: 1.5cqmin; }
.words { flex: 1; min-width: 0; resize: none; font: 700 clamp(11px, 3.4cqmin, 18px)/1.3 var(--font); }
.looks { display: flex; gap: .4em; flex: none; }
.look { width: clamp(18px, 5.2cqmin, 34px); aspect-ratio: 1; border-radius: 50%; border: 2px solid var(--ink); }
.look[aria-checked='true'] { box-shadow: 0 0 0 3px var(--surface), 0 0 0 5px var(--signal); }
.bar { flex: none; flex-wrap: wrap; justify-content: center; align-items: center; gap: .4em .9em; }
.bar label { display: inline-flex; align-items: center; gap: .35em; font-size: clamp(10px, 3cqmin, 16px); color: var(--muted); }
.bar .w-input { font-size: inherit; }
.size { font-size: clamp(10px, 3cqmin, 16px); }
.bar .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
</style>
