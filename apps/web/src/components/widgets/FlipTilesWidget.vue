<script setup>
// Flip tiles: numbered tiles that turn over, one at a time, to show what's behind them: a word, a
// picture (emoji), an answer. Write them one per line ("front | back", or just the back to number the
// fronts). Turn them all over or back, or shuffle them for a game.
import { ref, computed } from 'vue';
import { shuffle } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import FlipCard from '../../kit/FlipCard.vue';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { lines: tl('widgets.flipTiles.sample'), flipped: [], order: [] });

const tiles = computed(() => s.lines.slice(0, 30).map((line, i) => {
  const [a, ...rest] = line.split('|').map((x) => x.trim());
  return rest.length ? { front: a, back: rest.join(' | ') } : { front: String(i + 1), back: a };
}));
const order = computed(() => (s.order.length === tiles.value.length ? s.order : tiles.value.map((_, i) => i)));
const cols = computed(() => Math.ceil(Math.sqrt(tiles.value.length * 1.6)));
const isUp = (i) => s.flipped.includes(i);
function flip(i) { s.flipped = isUp(i) ? s.flipped.filter((x) => x !== i) : [...s.flipped, i]; }
function all(up) { s.flipped = up ? tiles.value.map((_, i) => i) : []; }
function mix() { Object.assign(s, { order: shuffle(tiles.value.map((_, i) => i)), flipped: [] }); }

const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.lines.join('\n'); editing.value = true; }
function save() { Object.assign(s, { lines: draft.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30), flipped: [], order: [] }); editing.value = false; }
</script>

<template>
  <div class="ft">
    <template v-if="editing">
      <p class="w-muted">{{ t('widgets.flipTiles.help') }}</p>
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.flipTiles.tiles')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="grid" :style="{ gridTemplateColumns: `repeat(${cols}, 1fr)` }">
        <div v-for="i in order" :key="i" class="tile">
          <FlipCard :front="tiles[i].front" :back="tiles[i].back" :flipped="isUp(i)" :label="isUp(i) ? tiles[i].back : t('widgets.flipTiles.tile', { n: tiles[i].front })" @flip="flip(i)" />
        </div>
      </div>
      <div class="w-row bar">
        <button class="w-btn" @click="all(true)">{{ t('widgets.flipTiles.showAll') }}</button>
        <button class="w-btn" :disabled="!s.flipped.length" @click="all(false)">{{ t('widgets.flipTiles.hideAll') }}</button>
        <button class="w-btn" :disabled="tiles.length < 2" @click="mix">🔀 {{ t('widgets.flipTiles.shuffle') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.flipTiles.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ft { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 2.5cqmin; }
.grid { flex: 1; min-height: 0; display: grid; grid-auto-rows: 1fr; gap: 1.5cqmin; }
.tile { container-type: size; min-height: 0; }
.bar { flex: none; }
.bar .w-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
