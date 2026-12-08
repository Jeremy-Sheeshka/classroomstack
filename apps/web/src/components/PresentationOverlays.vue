<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { music, stopMusic, setMusicVolume, clearMusicProblem } from '../data/music.js';
import { overlays, nudgeQuickTimer, stopQuickTimer } from '../data/overlays.js';
import { formatMs } from '../kit/countdown.js';
import { playSound } from '../kit/audio.js';
import { t } from '../kit/i18n.js';

const props = defineProps({ presenting: { type: Boolean, default: false }, projector: { type: Boolean, default: false }, railHidden: { type: Boolean, default: false } });

const now = ref(Date.now());
// Position the timer inside the teaching area.
const area = ref({ left: 16, right: 16, top: 72 });
function measure() {
  const main = document.querySelector('.app > main');
  const r = main ? main.getBoundingClientRect() : { left: 0, right: window.innerWidth, top: 0 };
  const top = props.presenting || props.projector ? 14 : 64;
  area.value = { left: Math.round(r.left) + 16, right: Math.round(window.innerWidth - r.right) + 16, top: Math.round(r.top) + top };
}
let timer = null;
onMounted(() => { measure(); timer = setInterval(() => { now.value = Date.now(); measure(); }, 250); window.addEventListener('resize', measure); });
onUnmounted(() => { clearInterval(timer); window.removeEventListener('resize', measure); });

const quick = computed(() => {
  const q = overlays.quick;
  if (!q || now.value > q.endsAt + 8000) return null;
  return { text: t('routines.quickTimer', { n: q.minutes }), startedAt: q.startedAt, endsAt: q.endsAt };
});
const left = (tm) => tm.endsAt - now.value;
const fraction = (tm) => Math.max(0, Math.min(1, left(tm) / Math.max(1, tm.endsAt - tm.startedAt)));

// Several teacher windows can show the same quick timer. Only one rings the bell.
function ringOnce(endsAt) {
  try {
    if (localStorage.getItem('cs.quickTimer.rang') === String(endsAt)) return;
    localStorage.setItem('cs.quickTimer.rang', String(endsAt));
  } catch { /* Storage can be unavailable in a private window. */ }
  playSound('bell');
}
watch(() => quick.value && left(quick.value) <= 0, up => {
  if (!up || props.projector) return;
  const endsAt = quick.value.endsAt;
  if (navigator.locks) navigator.locks.request('cs.quickTimer.bell', () => ringOnce(endsAt)).catch(() => ringOnce(endsAt));
  else ringOnce(endsAt);
});
watch(() => overlays.quick && now.value > overlays.quick.endsAt + 8000, expired => {
  if (expired && !props.projector) stopQuickTimer();
}, { immediate: true });
</script>

<template>
  <div class="presentation-overlays" :class="{ presenting, projector }">
    <div v-if="quick" class="rl-top" :style="{ left: area.left + 'px', right: area.right + 'px', top: area.top + 'px' }">
      <div class="rl-timers">
        <div class="rl-timer" :class="{ up: left(quick) <= 0 }" data-overlay role="timer" :aria-label="quick.text">
          <span class="rl-label">{{ quick.text }}</span>
          <strong class="rl-time">{{ left(quick) <= 0 ? t('routines.timesUp') : formatMs(left(quick)) }}</strong>
          <span class="rl-bar"><span :style="{ width: fraction(quick) * 100 + '%' }"></span></span>
          <div v-if="!projector" class="rl-timer-actions">
            <button :aria-label="t('routines.lessTime')" @click="nudgeQuickTimer(-60000)">−1</button>
            <button :aria-label="t('routines.moreTime')" @click="nudgeQuickTimer(60000)">+1</button>
            <button :aria-label="t('routines.hideTimer')" @click="stopQuickTimer">×</button>
          </div>
        </div>
      </div>
    </div>

    <div class="rl-corner" :class="{ floating: presenting || railHidden }">
      <div v-if="!projector && (music.playing || music.blocked || music.problem)" class="rl-music" :class="{ idle: presenting }" data-overlay>
        <template v-if="music.problem && !music.playing"><span class="rl-problem">🎵 {{ music.problem }}</span><button class="rl-x" :aria-label="t('routines.hideMessage')" @click="clearMusicProblem">×</button></template>
        <template v-else>
          <div class="rl-music-row">
            <span class="rl-note" aria-hidden="true">♪</span>
            <span class="rl-title">{{ music.blocked ? t('routines.tapForMusic') : music.title || t('routines.music') }}</span>
            <button class="rl-stop" :aria-label="t('routines.stopMusic')" @click="stopMusic">■</button>
          </div>
          <input type="range" min="0.05" max="1" step="0.05" :value="music.volume" :aria-label="t('widgets.media.volume')" @input="setMusicVolume($event.target.value)" />
        </template>
      </div>

    </div>
  </div>
</template>

<style scoped>
.presentation-overlays { position: fixed; inset: 0; pointer-events: none; z-index: 90; }
.presentation-overlays > * { pointer-events: auto; }
.rl-top { position: absolute; display: flex; align-items: flex-start; justify-content: flex-end; gap: 12px; pointer-events: none; }
.rl-top > * { pointer-events: auto; }
.rl-x { position: absolute; top: 8px; right: 10px; width: 34px; height: 34px; border-radius: 50%; font-size: 22px; color: var(--muted); }
.rl-x:hover { background: var(--cloud); color: var(--ink); }
.rl-timers { flex: none; display: flex; flex-direction: column; gap: 10px; width: clamp(220px, 22vw, 420px); }
.rl-timer { position: relative; background: var(--ink); color: #fff; border-radius: 18px; padding: 12px 16px 14px; box-shadow: var(--shadow-lg); display: flex; flex-direction: column; gap: 4px; }
.rl-timer.up { background: var(--red-ink); animation: rl-pulse 1s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .rl-timer.up { animation: none; } }
@keyframes rl-pulse { 50% { transform: scale(1.03); } }
.rl-label { font-size: clamp(13px, 1.1vw, 20px); font-weight: 700; opacity: .85; padding-right: 64px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rl-time { font: 800 clamp(38px, 5.4vw, 104px)/1 var(--font-head); font-variant-numeric: tabular-nums; letter-spacing: -.02em; white-space: nowrap; }
.rl-timer.up .rl-time { font-size: clamp(26px, 3.2vw, 64px); }
.rl-bar { height: 8px; border-radius: 99px; background: rgba(255,255,255,.2); overflow: hidden; }
.rl-bar span { display: block; height: 100%; background: #fff; border-radius: inherit; transition: width .25s linear; }
.rl-timer-actions { position: absolute; top: 8px; right: 8px; display: flex; gap: 4px; }
.rl-timer-actions button { min-width: 30px; height: 30px; padding: 0 6px; border-radius: 15px; background: rgba(255,255,255,.14); color: #fff; font-weight: 700; font-size: 14px; }
.rl-timer-actions button:hover { background: rgba(255,255,255,.28); }
/* the corner: the foot of the side rail (192px wide), or floating bottom-left while presenting */
.rl-corner { position: absolute; left: 8px; bottom: 12px; width: 192px; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
.rl-corner > * { pointer-events: auto; }
.rl-corner.floating { left: 16px; bottom: 16px; width: 240px; }
.rl-music { position: relative; display: flex; flex-direction: column; gap: 4px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; box-shadow: var(--shadow-md); padding: 8px 10px; }
.rl-music.idle { opacity: .55; }
.rl-music.idle:hover, .rl-music.idle:focus-within { opacity: 1; }
.rl-music-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.rl-note { color: var(--signal); font-size: 16px; }
.rl-title { flex: 1; min-width: 0; font-size: 12.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rl-music input { width: 100%; }
.rl-stop { flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--cloud); font-size: 11px; }
.rl-stop:hover { background: var(--line-strong); }
.rl-problem { font-size: 12.5px; color: var(--red-ink); }
.rl-music .rl-x { position: absolute; top: 4px; right: 4px; width: 26px; height: 26px; font-size: 16px; }
</style>
