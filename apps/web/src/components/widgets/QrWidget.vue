<script setup>
// QR code: turn any link into a code students can scan with a tablet or phone.
import { ref, watch, onMounted, nextTick } from 'vue';
import QRCode from 'qrcode';
import { useWidgetState } from '../../kit/widgetState.js';
import LinkPrompt from '../../kit/LinkPrompt.vue';
import { t } from '../../kit/i18n.js';
const props = defineProps({ widget: Object });
const s = useWidgetState(props, { url: '' });
const canvas = ref(null);
async function render() {
  await nextTick();
  if (!canvas.value || !s.url) return;
  try { await QRCode.toCanvas(canvas.value, s.url, { width: 600, margin: 1, color: { dark: '#111111', light: '#FFFFFF' } }); } catch { /* too long for a QR code */ }
}
onMounted(render);
watch(() => s.url, render);
</script>

<template>
  <LinkPrompt v-if="!s.url" :label="t('widgets.qr.prompt')" :hint="t('widgets.qr.hint')" @save="(u) => (s.url = u)" />
  <div v-else class="w-fill qr">
    <canvas ref="canvas" class="code" :aria-label="t('widgets.qr.codeFor', { url: s.url })" role="img"></canvas>
    <div class="w-muted url">{{ s.url }}</div>
    <button class="w-btn" @click="s.url = ''">{{ t('widgets.video.change') }}</button>
  </div>
</template>

<style scoped>
.qr { gap: 1.5cqmin; }
.code { width: min(86cqw, 66cqh) !important; height: auto !important; aspect-ratio: 1; image-rendering: pixelated; }
.url { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
