<script setup>
import { reactive, computed } from 'vue';
import { t, tx } from '../kit/i18n.js';
import { PALETTE_FIELDS, PALETTE_DEFAULTS, loadPalette, savePalette, applyPalette, resetPalette } from '../palette.js';
const palette = reactive(loadPalette());
function update(key, val) { palette[key] = val; applyPalette(palette); savePalette(palette); }
function reset() { resetPalette(); Object.assign(palette, PALETTE_DEFAULTS); }
// live brand preview — the blue front card picks up the chosen accent instantly;
// the two cards behind are the fixed brand red + yellow.
const previewStyle = computed(() => ({
  '--preview-front': palette.signal || '#2B5CE6'
}));
</script>
<template>
  <div class="palette-editor">
    <div class="palette-brand" :style="previewStyle">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <g transform-box="fill-box" transform-origin="center">
          <rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--brand-red)" transform="translate(86,90) rotate(-14)"/>
          <rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--brand-yellow)" transform="translate(114,89) rotate(12)"/>
          <rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--preview-front)" transform="translate(100,108) rotate(-3)"/>
          <rect x="-34" y="2" width="68" height="11" rx="5.5" fill="#FDFDFC" transform="translate(100,108) rotate(-3)"/>
          <rect x="-34" y="19" width="48" height="11" rx="5.5" fill="#FDFDFC" transform="translate(100,108) rotate(-3)"/>
        </g>
      </svg>
      <div class="palette-brand-name">Classroom Stack</div>
    </div>
    <div class="palette-rows">
      <label v-for="f in PALETTE_FIELDS" :key="f.key" class="palette-row">
        <span class="palette-label">{{ tx(f.label) }}</span>
        <input type="color" :value="palette[f.key]" @input="update(f.key, $event.target.value)" />
        <code class="palette-hex">{{ palette[f.key] }}</code>
      </label>
    </div>
    <button class="btn-ghost" @click="reset">{{ t('palette.reset') }}</button>
  </div>
</template>
<style scoped>
.palette-editor { display: flex; flex-direction: column; gap: 16px; }
.palette-brand { display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--cloud); border-radius: 12px; }
.palette-brand svg { width: 44px; height: 44px; overflow: visible; }
.palette-brand-name { font-family: var(--font-head); font-weight: 700; font-size: 17px; color: var(--ink); }
.palette-rows { display: flex; flex-direction: column; gap: 8px; max-width: 360px; }
.palette-row { display: flex; align-items: center; gap: 10px; }
.palette-label { flex: 1; font-size: 13.5px; }
.palette-row input[type=color] { width: 40px; height: 32px; border: 1px solid var(--line); border-radius: 8px; padding: 2px; background: var(--surface); cursor: pointer; }
.palette-hex { font-family: monospace; font-size: 12px; color: var(--muted); background: var(--cloud); border-radius: 6px; padding: 3px 7px; }
</style>