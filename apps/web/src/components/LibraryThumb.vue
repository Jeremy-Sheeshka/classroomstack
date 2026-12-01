<script setup>
// A file's picture in the Library: the image itself (loaded only once it scrolls into view), or an
// icon for its kind.
import { ref, onMounted, onUnmounted } from 'vue';
import { kindOf } from '@classroomstack/core';
import WidgetIcon from './WidgetIcon.vue';
import { useFile } from '../kit/fileUrl.js';

const props = defineProps({ file: { type: Object, required: true } });
const ICON = { image: 'Mountain Photo', pdf: 'PDF', audio: 'Music', video: 'Video', document: 'Document', link: 'Hyperlink', other: 'Document' };
const kind = kindOf(props.file);
const el = ref(null);
const visible = ref(false);
let io = null;
onMounted(() => {
  if (kind !== 'image') return;
  io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { visible.value = true; io.disconnect(); } });
  io.observe(el.value);
});
onUnmounted(() => io && io.disconnect());
const { url } = useFile(() => (visible.value ? props.file.id : null));
</script>

<template>
  <div ref="el" class="thumb" :class="kind">
    <img v-if="kind === 'image' && url" :src="url" alt="" loading="lazy" />
    <WidgetIcon v-else :name="ICON[kind]" :size="34" />
  </div>
</template>

<style scoped>
.thumb { width: 100%; aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--cloud); border-radius: 10px; overflow: hidden; }
.thumb img { width: 100%; height: 100%; object-fit: cover; }
</style>
