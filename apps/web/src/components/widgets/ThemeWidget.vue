<script setup>
import { ref } from 'vue';
import { t, tx } from '../../kit/i18n.js';
import { loadPalette, applyPalette, savePalette } from '../../palette';
const themes = [
  { name: 'Signal blue', accent: '#2B5CE6' },
  { name: 'Indigo', accent: '#4338EE' },
  { name: 'Sky blue', accent: '#0E9DE4' },
  { name: 'Ocean', accent: '#1F6FB2' }
];
const cur = ref((loadPalette().signal === '#2B5CE6') ? 0 : -1);
function apply(i) {
  cur.value = i;
  const p = loadPalette();
  p.signal = themes[i].accent;
  applyPalette(p);
  savePalette(p);
}
</script>
<template>
  <div style="display:flex;flex-direction:column;gap:8px;width:100%;height:100%;justify-content:center;padding:8px">
    <div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.05em">{{ t('widgets.background.theme') }}</div>
    <div style="display:flex;flex-direction:column;gap:6px">
      <button v-for="(th, i) in themes" :key="i" @click="apply(i)" style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;border:1px solid var(--line);background:var(--surface);cursor:pointer;text-align:left">
        <span :style="{ width: '18px', height: '18px', borderRadius: '6px', background: th.accent }"></span>
        <span style="font-size:12.5px;font-weight:600">{{ tx(th.name) }}</span>
        <span v-if="cur === i" style="margin-left:auto;color:var(--signal);font-weight:700">&#10003;</span>
      </button>
    </div>
  </div>
</template>
