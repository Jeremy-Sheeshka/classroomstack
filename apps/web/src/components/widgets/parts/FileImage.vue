<script setup>
// A picture from the Library inside a widget (Memory match cards). Shows a quiet placeholder while it
// loads, and "?" when the file is gone or its linked folder needs reconnecting.
import { useFile } from '../../../kit/fileUrl.js';

const props = defineProps({ fileId: { type: String, default: '' }, alt: { type: String, default: '' } });
const file = useFile(() => props.fileId);
</script>

<template>
  <img v-if="file.url.value" class="file-image" :src="file.url.value" :alt="alt" draggable="false" />
  <span v-else class="file-image gone" :title="alt">{{ file.missing.value || file.reconnect.value ? '?' : '' }}</span>
</template>

<style scoped>
.file-image { width: 100%; height: 100%; object-fit: contain; display: block; }
.gone { display: grid; place-items: center; color: var(--muted); font-weight: 800; }
</style>
