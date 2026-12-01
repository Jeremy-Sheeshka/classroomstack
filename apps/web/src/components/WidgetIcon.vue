<script setup>
import { computed } from 'vue';
import { icon } from '../icons.js';
const props = defineProps({ name: String, size: { type: Number, default: 24 } });
const svg = computed(() => icon(props.name, props.size));
</script>
<template><span class="icon" v-html="svg" /></template>
