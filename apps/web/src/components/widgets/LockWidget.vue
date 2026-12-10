<script setup>
// Lock screen: a tap freezes the board (StackView covers every other tool, hides the dock, and the app's menus
// and shortcuts stop answering). Unlocking takes a 3-second hold on the lock, so a passing tap can't undo it.
import { ref, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { saveWidgetData } from '../../data/widgetData.js';
import { t } from '../../kit/i18n.js';

const HOLD = 3000;
const props = defineProps({ widget: Object });
const s = useWidgetState(props, { locked: false });
const holding = ref(false);
let timer = null;
let justUnlocked = false; // the click that ends an unlocking hold mustn't lock it again

function set(locked) { s.locked = locked; saveWidgetData(props.widget, { locked }); }
function press() { // a pointer or Enter/Space going down
  justUnlocked = false; // a hold that ended off the lock, or by Enter, has no click to swallow
  if (!s.locked || holding.value) return;
  holding.value = true;
  timer = setTimeout(() => { holding.value = false; justUnlocked = true; set(false); }, HOLD);
}
function release() { clearTimeout(timer); holding.value = false; }
function click() {
  if (justUnlocked) { justUnlocked = false; return; }
  if (!s.locked) set(true);
}
// the keyboard: Enter or Space locks, and held for 3 seconds unlocks
function keydown(e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  if (e.repeat || s.locked) e.preventDefault(); // no clicks while held: one would lock it again
  if (!e.repeat) press();
}
function keyup(e) { if (e.key === 'Enter' || e.key === ' ') release(); }
onUnmounted(release);
</script>

<template>
  <button class="lock w-fill" :class="{ on: s.locked, holding }" :aria-pressed="s.locked"
    @pointerdown="press" @pointerup="release" @pointerleave="release" @pointercancel="release" @click="click"
    @keydown="keydown" @keyup="keyup" @contextmenu.prevent>
    <span class="icon" aria-hidden="true">{{ s.locked ? '🔒' : '🔓' }}</span>
    <span class="txt" aria-live="polite">{{ holding ? t('widgets.lock.holding') : s.locked ? t('widgets.lock.locked') : t('widgets.lock.tap') }}</span>
    <span v-if="s.locked" class="hold" aria-hidden="true"></span>
  </button>
</template>

<style scoped>
.lock { position: relative; overflow: hidden; background: #15171f; color: #fff; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.lock.on { background: var(--signal-ink); }
.icon { font-size: min(30cqw, 40cqh); line-height: 1; }
.txt { font: 800 clamp(11px, 6cqmin, 40px)/1.2 var(--font-head); text-align: center; padding: 0 4cqmin; }
/* how much longer to hold: a bar that fills across the bottom in 3 seconds */
.hold { position: absolute; left: 0; right: 0; bottom: 0; height: max(6px, 4cqmin); background: rgba(255, 255, 255, .85); transform: scaleX(0); transform-origin: left; }
.holding .hold { animation: hold 3s linear forwards; }
@keyframes hold { to { transform: scaleX(1); } }
</style>
