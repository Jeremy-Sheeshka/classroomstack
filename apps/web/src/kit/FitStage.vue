<script setup>
// Draws an activity at a fixed design size (say 1000 x 600) scaled to fit its widget, so pieces keep
// their places at any widget size. toLocal(event) turns a pointer position into design units.
import { ref, onMounted, onUnmounted } from 'vue';

const props = defineProps({ width: { type: Number, required: true }, height: { type: Number, required: true } });
const outer = ref(null);
const fit = ref({ scale: 1, left: 0, top: 0 });
let ro = null;
function measure() {
  const el = outer.value;
  if (!el) return;
  const scale = Math.min(el.clientWidth / props.width, el.clientHeight / props.height) || 1;
  fit.value = { scale, left: (el.clientWidth - props.width * scale) / 2, top: (el.clientHeight - props.height * scale) / 2 };
}
onMounted(() => { ro = new ResizeObserver(measure); ro.observe(outer.value); measure(); });
onUnmounted(() => ro && ro.disconnect());

function toLocal(ev) {
  const r = outer.value.getBoundingClientRect();
  const { scale, left, top } = fit.value;
  // The board itself may be scaled too: getBoundingClientRect already includes that, so compare
  // against the drawn size of the outer box.
  const k = r.width / outer.value.clientWidth || 1;
  return { x: ((ev.clientX - r.left) / k - left) / scale, y: ((ev.clientY - r.top) / k - top) / scale };
}
defineExpose({ toLocal });
</script>

<template>
  <div ref="outer" class="fit-outer">
    <div class="fit-inner" :style="{ width: width + 'px', height: height + 'px', transform: `translate(${fit.left}px, ${fit.top}px) scale(${fit.scale})` }">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.fit-outer { position: relative; width: 100%; height: 100%; overflow: hidden; touch-action: none; }
.fit-inner { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
</style>
