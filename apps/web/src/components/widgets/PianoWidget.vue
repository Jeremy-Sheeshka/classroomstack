<script setup>
// Piano: two octaves from middle C. Several fingers can play at once on a touch screen.
import { ref } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { tone } from '../../kit/audio.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { labels: true });
const NAMES = tl('widgets.piano.names'); // C C♯ D … or do do♯ ré …
const WHITE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83];
const BLACK = [{ midi: 61, pos: 1 }, { midi: 63, pos: 2 }, { midi: 66, pos: 4 }, { midi: 68, pos: 5 }, { midi: 70, pos: 6 }, { midi: 73, pos: 8 }, { midi: 75, pos: 9 }, { midi: 78, pos: 11 }, { midi: 80, pos: 12 }, { midi: 82, pos: 13 }];
const down = ref(new Set());
const last = ref('');
const name = (m) => NAMES[m % 12];
function play(m) {
  tone(440 * Math.pow(2, (m - 69) / 12), { dur: 1.1, type: 'triangle', gain: 0.22 });
  last.value = name(m) + (Math.floor(m / 12) - 1);
  down.value = new Set(down.value).add(m);
  setTimeout(() => { const d = new Set(down.value); d.delete(m); down.value = d; }, 180);
}
</script>

<template>
  <div class="piano">
    <div class="keys">
      <button v-for="m in WHITE" :key="m" class="white" :class="{ down: down.has(m) }" :aria-label="t('widgets.piano.play', { note: name(m) })" @pointerdown.prevent="play(m)">
        <span v-if="s.labels" class="lbl">{{ name(m) }}</span>
      </button>
      <button v-for="b in BLACK" :key="b.midi" class="black" :class="{ down: down.has(b.midi) }" :style="{ left: `calc(${(b.pos / 14) * 100}% - 3.4%)` }" :aria-label="t('widgets.piano.play', { note: name(b.midi) })" @pointerdown.prevent="play(b.midi)"></button>
    </div>
    <div class="w-muted now">{{ last || t('widgets.piano.tap') }}</div>
  </div>
</template>

<style scoped>
.piano { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 3cqmin; }
.keys { position: relative; flex: 1; display: flex; gap: .4%; touch-action: none; }
.white { flex: 1; background: #fff; border: 1px solid var(--line-strong); border-radius: 0 0 1.5cqmin 1.5cqmin; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 2cqmin; }
.white.down { background: var(--lavender); }
.black { position: absolute; top: 0; width: 6.8%; height: 60%; background: #1d1f27; border-radius: 0 0 1cqmin 1cqmin; z-index: 1; }
.black.down { background: var(--signal-ink); }
.lbl { font: 700 clamp(10px, min(6cqh, 2.6cqw), 26px)/1 var(--font); color: var(--muted); }
.now { text-align: center; font: 800 clamp(11px, min(8cqh, 3cqw), 28px)/1.2 var(--font); color: var(--signal-ink); }
</style>
