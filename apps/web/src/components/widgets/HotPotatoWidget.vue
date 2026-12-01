<script setup>
// Hot potato: pass something round the circle while the music plays; it stops at a moment nobody can
// guess, with a buzz, and whoever is holding it… answers a question, does the next turn, or sits out.
// The music is the built-in upbeat kind (the same player as the Music tool, so other music stops).
import { ref, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { playMusic, stopMusic, music } from '../../data/music.js';
import { playEffect } from '../../kit/soundboard.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { min: 10, max: 30, rounds: 0 });
const KEY = 'hot-potato:' + props.widget.id;
const state = ref('ready'); // ready | playing | stopped
let timer = null;
// the music's ours only while this round plays (another tool may take the player over)
const ours = computed(() => music.key === KEY && music.playing);
onUnmounted(() => { clearTimeout(timer); if (ours.value) stopMusic({ fade: 0 }); });

async function go() {
  clearTimeout(timer);
  state.value = 'playing';
  await playMusic('builtin:upbeat', { key: KEY, owner: props.widget.id, fadeIn: 0.2 });
  const lo = Math.min(s.min, s.max), hi = Math.max(s.min, s.max);
  timer = setTimeout(stop, (lo + Math.random() * (hi - lo)) * 1000);
}
function stop() {
  clearTimeout(timer);
  if (ours.value) stopMusic({ fade: 0 });
  playEffect('whistle', 0.8);
  state.value = 'stopped';
  s.rounds += 1;
}
</script>

<template>
  <div class="hpo" :class="state">
    <div class="potato" :class="{ bounce: state === 'playing' }" aria-hidden="true">🥔</div>
    <div class="say" role="status">{{ state === 'playing' ? t('widgets.hotPotato.pass') : state === 'stopped' ? t('widgets.hotPotato.stop') : t('widgets.hotPotato.ready') }}</div>
    <div class="w-row">
      <button v-if="state !== 'playing'" class="w-btn primary big" @click="go">▶ {{ state === 'stopped' ? t('widgets.hotPotato.again') : t('widgets.hotPotato.start') }}</button>
      <button v-else class="w-btn big" @click="stop">⏹ {{ t('widgets.hotPotato.stopNow') }}</button>
    </div>
    <div class="w-row small">
      <label class="w-muted">{{ t('widgets.hotPotato.between') }}
        <select v-model.number="s.min" class="w-input" :aria-label="t('widgets.hotPotato.shortest')"><option v-for="n in [5, 10, 15, 20]" :key="n" :value="n">{{ n }}</option></select>
        {{ t('widgets.hotPotato.and') }}
        <select v-model.number="s.max" class="w-input" :aria-label="t('widgets.hotPotato.longest')"><option v-for="n in [20, 30, 45, 60]" :key="n" :value="n">{{ n }}</option></select>
        {{ t('widgets.hotPotato.seconds') }}
      </label>
      <span v-if="s.rounds" class="w-muted">{{ t('widgets.hotPotato.rounds', { n: s.rounds }) }}</span>
    </div>
    <p v-if="state === 'playing' && !ours && music.problem" class="w-muted">{{ music.problem }}</p>
  </div>
</template>

<style scoped>
.hpo { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2.5cqmin; padding: 3cqmin; text-align: center; transition: background .3s; border-radius: inherit; }
.hpo.stopped { background: #FDE2E0; }
.potato { font-size: clamp(40px, 30cqmin, 220px); line-height: 1; }
.potato.bounce { animation: hop .45s ease-in-out infinite alternate; }
@keyframes hop { from { transform: translateY(0) rotate(-8deg); } to { transform: translateY(-12%) rotate(8deg); } }
.say { font: 800 clamp(14px, 7cqmin, 56px)/1.15 var(--font-head); color: var(--ink); }
.stopped .say { color: #B0263B; }
.big { font-size: clamp(12px, 5cqmin, 30px); padding: .55em 1.2em; }
.small .w-muted, .small .w-input { font-size: clamp(10px, 3.2cqmin, 18px); }
.small label { display: inline-flex; align-items: center; gap: .4em; flex-wrap: wrap; justify-content: center; }
@media (prefers-reduced-motion: reduce) { .potato.bounce { animation: none; } }
</style>
