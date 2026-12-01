<script setup>
import { status, dismiss, holdToast, releaseToast } from '../data/status.js';
import { t } from '../kit/i18n.js';

function run(item) {
  dismiss(item.id);
  if (item.action) item.action();
}
</script>

<template>
  <div class="toasts" role="status" aria-live="polite">
    <div v-for="item in status.toasts" :key="item.id" class="toast" :class="item.kind" @pointerenter="holdToast(item.id)" @pointerleave="releaseToast(item.id)" @focusin="holdToast(item.id)" @focusout="releaseToast(item.id)">
      <span class="msg">{{ item.message }}</span>
      <button v-if="item.actionLabel" class="toast-action" @click="run(item)">{{ item.actionLabel }}</button>
      <button class="toast-x" :aria-label="t('common.dismiss')" @click="dismiss(item.id)">×</button>
    </div>
  </div>
</template>

<style scoped>
.toasts { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); display: flex; flex-direction: column; gap: 8px; z-index: 5000; pointer-events: none; }
.toast { pointer-events: auto; display: flex; align-items: center; gap: 12px; min-width: 260px; max-width: 520px; padding: 10px 12px 10px 16px; border-radius: 12px; background: var(--ink-strong, #131722); color: #fff; box-shadow: var(--shadow-lg); font-size: 14px; }
.toast.error { background: #9B1C1C; }
.toast.success { background: #146C43; }
.msg { flex: 1; }
.toast-action { color: #fff; font-weight: 700; padding: 6px 10px; border-radius: 8px; background: rgba(255,255,255,.16); }
.toast-action:hover { background: rgba(255,255,255,.28); }
.toast-x { color: rgba(255,255,255,.7); font-size: 18px; width: 28px; height: 28px; border-radius: 8px; }
.toast-x:hover { color: #fff; background: rgba(255,255,255,.12); }
</style>
