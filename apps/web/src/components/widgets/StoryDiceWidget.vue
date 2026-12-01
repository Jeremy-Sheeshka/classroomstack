<script setup>
// Story dice: roll for who, where, a problem and an object, then write the story. Change any die's
// list to match a unit or a novel.
import { ref, computed } from 'vue';
import { lines } from '../../kit/lines.js';
import { useWidgetState } from '../../kit/widgetState.js';
import { playSound } from '../../kit/audio.js';
import { reducedMotion } from '../../data/prefs.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const KINDS = ['who', 'where', 'problem', 'object'];
const COLOURS = { who: '#2B5CE6', where: '#12A05A', problem: '#E8611B', object: '#8A3FE0' };
const defaults = Object.fromEntries(KINDS.map((k) => [k, tl('widgets.storyDice.lists.' + k)]));
const s = useWidgetState(props, { lists: defaults, rolled: null }); // rolled: kind -> index
const spinning = ref(false);
const face = (k) => { const list = s.lists[k] || []; return s.rolled && list.length ? list[s.rolled[k] % list.length] : '?'; };
const prompt = computed(() => (s.rolled ? t('widgets.storyDice.prompt', Object.fromEntries(KINDS.map((k) => [k, face(k)]))) : ''));
function roll() {
  const pick = () => Object.fromEntries(KINDS.map((k) => [k, Math.floor(Math.random() * Math.max(1, (s.lists[k] || []).length))]));
  playSound('pop', { volume: 0.5 });
  if (reducedMotion()) { s.rolled = pick(); return; }
  spinning.value = true;
  let n = 0;
  const timer = setInterval(() => { s.rolled = pick(); if (++n > 7) { clearInterval(timer); spinning.value = false; } }, 90);
}
const editing = ref(false);
const drafts = ref({});
function edit() { drafts.value = Object.fromEntries(KINDS.map((k) => [k, (s.lists[k] || []).join('\n')])); editing.value = true; }
function save() { s.lists = Object.fromEntries(KINDS.map((k) => [k, lines(drafts.value[k], { max: 40 })])); s.rolled = null; editing.value = false; }
</script>

<template>
  <div class="sd w-fill">
    <template v-if="editing">
      <div class="lists">
        <label v-for="k in KINDS" :key="k" class="lst"><span>{{ t('widgets.storyDice.kinds.' + k) }}</span>
          <textarea v-model="drafts[k]" class="w-input" :aria-label="t('widgets.storyDice.listLabel', { kind: t('widgets.storyDice.kinds.' + k) })"></textarea>
        </label>
      </div>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.storyDice.save') }}</button></div>
    </template>
    <template v-else>
      <div class="dice" :class="{ spinning }">
        <div v-for="k in KINDS" :key="k" class="die" :style="{ '--c': COLOURS[k] }">
          <span class="kind">{{ t('widgets.storyDice.kinds.' + k) }}</span>
          <span class="txt">{{ face(k) }}</span>
        </div>
      </div>
      <p v-if="prompt && !spinning" class="prompt" aria-live="polite">{{ prompt }}</p>
      <div class="w-row">
        <button class="w-btn primary" :disabled="spinning" @click="roll">🎲 {{ t('widgets.storyDice.roll') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.storyDice.editLists') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dice { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2cqmin; width: 100%; flex: 1; min-height: 0; max-height: 50cqh; }
.die { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .4em; padding: .6em; border-radius: 1.6cqmin; background: color-mix(in srgb, var(--c) 12%, var(--surface)); border: .6cqmin solid var(--c); text-align: center; }
.spinning .die { transform: rotate(-2deg); }
.kind { font: 800 clamp(9px, 3cqmin, 18px)/1 var(--font-head); text-transform: uppercase; letter-spacing: .05em; color: color-mix(in srgb, var(--c) 62%, #000); }
.txt { font: 800 clamp(11px, 4.6cqmin, 32px)/1.15 var(--font-head); color: var(--ink); }
.prompt { font: 600 clamp(11px, 4.2cqmin, 26px)/1.35 var(--font); color: var(--ink); max-width: 90%; }
.lists { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.5cqmin; width: 100%; flex: 1; min-height: 0; }
.lst { display: flex; flex-direction: column; gap: .4em; font: 700 clamp(10px, 3.2cqmin, 18px)/1 var(--font); }
.lst textarea { flex: 1; min-height: 0; resize: none; font-size: clamp(10px, 3cqmin, 16px); }
@media (prefers-reduced-motion: reduce) { .spinning .die { transform: none; } }
</style>
