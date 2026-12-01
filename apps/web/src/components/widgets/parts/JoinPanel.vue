<script setup>
// Where students join a live room: the address, the code, and a QR code that opens both at once.
import { joinUrl as joinAddress } from '../../../kit/joinUrl.js';
import { ref, watch, onMounted, nextTick } from 'vue';
import QRCode from 'qrcode';
import { t } from '../../../kit/i18n.js';

const props = defineProps({ code: String, status: String });
const qr = ref(null);
const joinUrl = joinAddress();
async function draw() {
  await nextTick();
  if (qr.value && props.code) QRCode.toCanvas(qr.value, `${joinUrl}?code=${props.code}`, { margin: 1, width: 160 }).catch(() => {});
}
onMounted(draw);
watch(() => props.code, draw);
</script>

<template>
  <div class="jp">
    <canvas ref="qr" class="jp-qr" role="img" :aria-label="t('widgets.poll.qr')"></canvas>
    <div class="jp-text">
      <span>{{ t('widgets.poll.goTo') }} <strong>{{ joinUrl.replace(/^https?:\/\//, '') }}</strong></span>
      <span class="jp-code" :aria-label="t('widgets.poll.codeIs', { code: code.split('').join(' ') })">{{ code }}</span>
      <span class="jp-status" aria-live="polite">{{ status }}</span>
    </div>
  </div>
</template>

<style scoped>
.jp { display: flex; align-items: center; gap: 3cqmin; }
.jp-qr { width: min(26cqmin, 160px) !important; height: auto !important; border-radius: 6px; flex: none; }
.jp-text { display: flex; flex-direction: column; gap: .2em; font-size: clamp(11px, 4cqmin, 24px); min-width: 0; }
.jp-code { font: 800 clamp(20px, 11cqmin, 80px)/1 var(--font-head); letter-spacing: .08em; font-variant-numeric: tabular-nums; color: var(--ink); }
.jp-status { font-size: clamp(10px, 3.4cqmin, 18px); color: var(--muted); }
</style>
