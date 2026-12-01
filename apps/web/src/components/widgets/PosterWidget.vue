<script setup>
// Poster maker: one picture blown up across several sheets, for a wall. Choose how many sheets across
// (the sheets down follow from the picture's shape), Letter or A4, upright or sideways, and whether the
// sheets overlap a little to tape them. The board shows the picture with the sheets marked on it, and the
// size it comes out; it warns when the picture is too small to look good that big. Printing adds a page
// on putting it together (kit/posterPrint.js).
import { ref, computed, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useFile } from '../../kit/fileUrl.js';
import { saveWidgetData } from '../../data/widgetData.js';
import { pickFile } from '../../data/ui.js';
import { plan, sharpness, OVERLAP } from '../../kit/data/poster.js';
import { printPoster, posterSize } from '../../kit/posterPrint.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { fileId: null, across: 3, paper: 'letter', landscape: false, overlap: true });
const file = useFile(() => s.fileId);
// the picture's own size in pixels: its shape, and whether it's big enough
const natural = ref({ w: 0, h: 0 });
watch(() => file.url.value, (url) => {
  natural.value = { w: 0, h: 0 };
  if (!url) return;
  const img = new Image();
  img.onload = () => { if (file.url.value === url) natural.value = { w: img.naturalWidth, h: img.naturalHeight }; };
  img.src = url;
}, { immediate: true });

async function choose() {
  const doc = await pickFile({ kinds: ['image'], title: t('widgets.media.choosePicture'), folder: '/Pictures' });
  if (!doc) return;
  s.fileId = doc.id;
  await saveWidgetData(props.widget, { fileId: doc.id });
}

const ratio = computed(() => (natural.value.h ? natural.value.w / natural.value.h : 4 / 3));
const layout = computed(() => plan({ ratio: ratio.value, across: s.across, paper: s.paper, landscape: s.landscape, overlap: s.overlap ? OVERLAP : 0 }));
// the whole grid of sheets, in millimetres (the last row can reach past the picture's foot)
const grid = computed(() => ({ w: layout.value.poster.w, h: layout.value.down * (layout.value.area.h - layout.value.overlap) + layout.value.overlap }));
const label = computed(() => Math.min(layout.value.area.w, layout.value.area.h) * 0.13);
const summary = computed(() => t('widgets.poster.summary', { across: layout.value.across, down: layout.value.down, size: posterSize(layout.value.poster) }));
const blurry = computed(() => natural.value.w > 0 && sharpness(natural.value.w, layout.value.poster.w) === 'blurry');

function print() {
  if (file.url.value) printPoster({ url: file.url.value, layout: layout.value, title: t('widgets.poster.title') });
}
</script>

<template>
  <div class="pm">
    <div v-if="!s.fileId" class="empty">
      <span class="big" aria-hidden="true">🖼️</span>
      <p>{{ t('widgets.poster.intro') }}</p>
      <button class="w-btn primary" @click="choose">{{ t('widgets.media.choosePicture') }}</button>
    </div>
    <template v-else>
      <div class="stage">
        <svg v-if="file.url.value" class="grid" :viewBox="`0 0 ${grid.w} ${grid.h}`" preserveAspectRatio="xMidYMid meet" role="img" :aria-label="summary">
          <rect :width="grid.w" :height="grid.h" fill="#eef0f4" />
          <image :href="file.url.value" :width="layout.poster.w" :height="layout.poster.h" preserveAspectRatio="none" />
          <g v-for="tile in layout.tiles" :key="tile.name">
            <rect :x="tile.x" :y="tile.y" :width="layout.area.w" :height="layout.area.h" fill="none" stroke="#1d2530" stroke-opacity=".8" stroke-width="2" stroke-dasharray="7 5" vector-effect="non-scaling-stroke" />
            <text :x="tile.x + label * 0.35" :y="tile.y + label * 1.05" class="tname" :font-size="label">{{ tile.name }}</text>
          </g>
        </svg>
        <span v-else class="w-muted">{{ file.missing.value ? t('widgets.media.missing') : '…' }}</span>
      </div>
      <p class="size">{{ summary }}</p>
      <p v-if="blurry" class="warn" role="status">{{ t('widgets.poster.blurry') }}</p>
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
        <label class="check"><input v-model="s.overlap" type="checkbox" /> {{ t('widgets.poster.overlap') }}</label>
      </div>
      <div class="w-row foot">
        <button class="w-btn" @click="choose">{{ t('widgets.media.change') }}</button>
        <button class="w-btn primary" :disabled="!file.url.value" @click="print">🖨️ {{ t('widgets.poster.print', { n: layout.tiles.length }) }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.pm { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 2.5cqmin; }
.empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; text-align: center; padding: 0 8%; }
.empty .big { font-size: clamp(28px, 16cqmin, 110px); line-height: 1; }
.empty p { font: 600 clamp(11px, 4cqmin, 22px)/1.35 var(--font); color: var(--muted); }
.empty .w-btn { font-size: clamp(11px, 3.8cqmin, 20px); }
.stage { flex: 1; min-height: 0; display: grid; place-items: center; }
.grid { width: 100%; height: 100%; }
.tname { font-family: var(--font-head); font-weight: 800; fill: #fff; stroke: #1d2530; stroke-width: 3px; paint-order: stroke; vector-effect: non-scaling-stroke; }
.size { flex: none; text-align: center; font: 700 clamp(11px, 3.8cqmin, 22px)/1.2 var(--font-head); color: var(--ink); }
.warn { flex: none; text-align: center; font-size: clamp(10px, 3cqmin, 16px); color: var(--red-ink); }
.bar { flex: none; flex-wrap: wrap; justify-content: center; gap: .4em .9em; }
.bar label { display: inline-flex; align-items: center; gap: .35em; font-size: clamp(10px, 3cqmin, 16px); color: var(--muted); }
.bar .w-input { font-size: inherit; }
.foot { flex: none; justify-content: center; }
.foot .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
</style>
