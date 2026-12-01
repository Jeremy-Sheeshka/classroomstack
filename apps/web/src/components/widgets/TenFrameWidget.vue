<script setup>
// Ten frames: tap a box to put a red counter in it, tap again for yellow, again to empty it. One or
// two frames (to 20). "Flash" shows the frame for two seconds for quick counting.
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { frames: 1, cells: Array(20).fill(0), showCount: true }); // 0 empty, 1 red, 2 yellow
const flashing = ref(false);
const hiddenNow = ref(false);
let timer = null;
onUnmounted(() => clearTimeout(timer));

const n = computed(() => s.frames * 10);
const red = computed(() => s.cells.slice(0, n.value).filter((c) => c === 1).length);
const yellow = computed(() => s.cells.slice(0, n.value).filter((c) => c === 2).length);
function tap(i) {
  const cells = [...s.cells];
  cells[i] = (cells[i] + 1) % 3;
  s.cells = cells;
}
function fill(k) { s.cells = Array.from({ length: 20 }, (_, i) => (i < k ? 1 : 0)); }
function flash() {
  hiddenNow.value = false;
  flashing.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => { hiddenNow.value = true; flashing.value = false; }, 2000);
}
const what = (c) => (c === 1 ? t('widgets.tenFrame.red') : c === 2 ? t('widgets.tenFrame.yellow') : t('widgets.tenFrame.empty'));
</script>

<template>
  <div class="tf w-fill">
    <div class="bar">
      <button class="w-btn opt" :class="{ on: s.frames === 1 }" :aria-pressed="s.frames === 1" @click="s.frames = 1">{{ t('widgets.tenFrame.one') }}</button>
      <button class="w-btn opt" :class="{ on: s.frames === 2 }" :aria-pressed="s.frames === 2" @click="s.frames = 2">{{ t('widgets.tenFrame.two') }}</button>
      <button class="w-btn" :title="t('widgets.tenFrame.flashHelp')" @click="flash">⚡ {{ t('widgets.tenFrame.flash') }}</button>
      <button class="w-btn" @click="s.showCount = !s.showCount">{{ s.showCount ? t('widgets.tenFrame.hideCount') : t('widgets.tenFrame.showCount') }}</button>
      <button class="w-btn" @click="fill(0)">{{ t('widgets.common.clear') }}</button>
    </div>
    <div class="frames" :class="{ hidden: hiddenNow }">
      <div v-for="f in s.frames" :key="f" class="frame" role="group">
        <button v-for="i in 10" :key="i" class="box" :aria-label="t('widgets.tenFrame.cell', { f, n: i, what: what(s.cells[(f - 1) * 10 + i - 1]) })" @click="tap((f - 1) * 10 + i - 1)">
          <span v-if="s.cells[(f - 1) * 10 + i - 1]" class="counter" :class="s.cells[(f - 1) * 10 + i - 1] === 1 ? 'red' : 'yellow'"></span>
        </button>
      </div>
      <button v-if="hiddenNow" class="cover w-btn primary" @click="hiddenNow = false">{{ t('widgets.tenFrame.hidden') }} · {{ t('widgets.tenFrame.showAgain') }}</button>
    </div>
    <div v-if="s.showCount && !flashing && !hiddenNow" class="count" aria-live="polite">
      {{ t('widgets.tenFrame.count', { n: red + yellow }) }}<span v-if="red && yellow" class="w-muted"> · {{ t('widgets.tenFrame.parts', { a: red, b: yellow }) }}</span>
    </div>
  </div>
</template>

<style scoped>
.tf { gap: 2cqmin; }
.bar { display: flex; flex-wrap: wrap; gap: 1cqmin; justify-content: center; }
.bar .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.frames { position: relative; flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; gap: 2.5cqmin; align-items: center; justify-content: center; }
.frames.hidden .frame { visibility: hidden; }
.frame { display: grid; grid-template-columns: repeat(5, 1fr); width: min(92cqw, 150cqh); aspect-ratio: 5 / 2; max-height: 46%; border: .8cqmin solid #131722; background: #131722; gap: .6cqmin; border-radius: .8cqmin; }
.box { background: #fff; display: grid; place-items: center; padding: 0; border: none; }
.counter { width: 72%; aspect-ratio: 1; border-radius: 50%; box-shadow: inset 0 -.6cqmin 0 rgba(0,0,0,.18); }
.counter.red { background: #D9363E; }
.counter.yellow { background: #F2C230; }
.cover { position: absolute; }
.count { font: 800 clamp(12px, 6cqmin, 40px)/1.2 var(--font-head); color: var(--ink); }
</style>
