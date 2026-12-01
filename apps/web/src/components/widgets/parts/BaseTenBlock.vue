<script setup>
// One base-ten block drawn in SVG units (u = the side of a ones cube): a one, a ten (rod), a hundred
// (flat) or a thousand (cube, drawn in perspective).
defineProps({ kind: { type: String, required: true }, u: { type: Number, default: 18 } });
const COLOUR = { unit: '#E0A106', rod: '#12A05A', flat: '#2B5CE6', cube: '#8A3FE0' };
const range9 = [1, 2, 3, 4, 5, 6, 7, 8, 9];
</script>

<template>
  <g v-if="kind === 'unit'">
    <rect :width="u" :height="u" rx="2" :fill="COLOUR.unit" stroke="#8a6300" stroke-width="1" />
  </g>
  <g v-else-if="kind === 'rod'">
    <rect :width="u" :height="u * 10" rx="2" :fill="COLOUR.rod" stroke="#0b6b3b" stroke-width="1" />
    <line v-for="i in range9" :key="i" :x1="0" :x2="u" :y1="i * u" :y2="i * u" stroke="rgba(255,255,255,.65)" stroke-width="1" />
  </g>
  <g v-else-if="kind === 'flat'">
    <rect :width="u * 10" :height="u * 10" rx="2" :fill="COLOUR.flat" stroke="#1a3d9e" stroke-width="1" />
    <line v-for="i in range9" :key="'h' + i" :x1="0" :x2="u * 10" :y1="i * u" :y2="i * u" stroke="rgba(255,255,255,.55)" stroke-width="1" />
    <line v-for="i in range9" :key="'v' + i" :y1="0" :y2="u * 10" :x1="i * u" :x2="i * u" stroke="rgba(255,255,255,.55)" stroke-width="1" />
  </g>
  <g v-else>
    <!-- a thousand: a cube in perspective; front face 120, depth 30 -->
    <polygon points="0,30 30,0 150,0 120,30" :fill="COLOUR.cube" stroke="#4b1f8c" stroke-width="1.5" opacity=".75" />
    <polygon points="120,30 150,0 150,120 120,150" :fill="COLOUR.cube" stroke="#4b1f8c" stroke-width="1.5" opacity=".9" />
    <rect x="0" y="30" width="120" height="120" :fill="COLOUR.cube" stroke="#4b1f8c" stroke-width="1.5" />
    <line v-for="i in range9" :key="'fh' + i" x1="0" x2="120" :y1="30 + i * 12" :y2="30 + i * 12" stroke="rgba(255,255,255,.45)" />
    <line v-for="i in range9" :key="'fv' + i" y1="30" y2="150" :x1="i * 12" :x2="i * 12" stroke="rgba(255,255,255,.45)" />
  </g>
</template>
