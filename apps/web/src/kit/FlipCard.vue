<script setup>
// A card that turns over to show its back (Flashcards now, Memory match later): a quick 3D turn, or a
// plain swap with reduced motion. Text size follows how much text there is.
import { computed } from 'vue';
import { reducedMotion } from '../data/prefs.js';

const props = defineProps({ front: { type: String, default: '' }, back: { type: String, default: '' }, flipped: Boolean, label: { type: String, default: '' } });
const emit = defineEmits(['flip']);
const calm = reducedMotion();
const size = (text) => (text.length <= 4 ? 'xl' : text.length <= 12 ? 'l' : text.length <= 40 ? 'm' : 's');
const frontSize = computed(() => size(props.front));
const backSize = computed(() => size(props.back));
</script>

<template>
  <button class="flip-card" :class="{ flipped, calm }" :aria-label="label" @click="emit('flip')">
    <span class="face front" :class="frontSize" :aria-hidden="flipped">{{ front }}</span>
    <span class="face back" :class="backSize" :aria-hidden="!flipped">{{ back }}</span>
  </button>
</template>

<style scoped>
.flip-card { position: relative; width: 100%; height: 100%; padding: 0; border: none; background: none; perspective: 1400px; cursor: pointer; }
.face { position: absolute; inset: 0; display: grid; place-items: center; padding: 6%; text-align: center; border-radius: 3cqmin; background: var(--surface); border: 2px solid var(--line-strong); box-shadow: var(--shadow-md); backface-visibility: hidden; transition: transform .45s ease; font-family: var(--font-head); font-weight: 800; color: var(--ink); overflow-wrap: anywhere; line-height: 1.15; }
.back { transform: rotateY(180deg); background: var(--lavender); }
.flipped .front { transform: rotateY(-180deg); }
.flipped .back { transform: rotateY(0deg); }
.xl { font-size: clamp(24px, 24cqmin, 220px); }
.l { font-size: clamp(18px, 13cqmin, 140px); }
.m { font-size: clamp(14px, 7.5cqmin, 72px); }
.s { font-size: clamp(12px, 4.8cqmin, 40px); font-weight: 700; }
.calm .face { transition: none; transform: none; }
.calm .back, .calm.flipped .front { visibility: hidden; }
.calm.flipped .back { visibility: visible; }
</style>
