<script setup>
// What routines (and the number-key quick timer) show over every view: messages across the top, timers
// in the corner, the music that's playing, and a small chip with what's next. A projector window shows
// the messages and timers only; the window that runs routines (data/routines.js) does the sounds.
// Each is marked data-overlay, so presenting's buttons (StackView) go to a corner they leave free.
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useDialogFocus } from '../kit/dialogFocus.js';
import { routines, startRoutines, dismiss, skipNext, pauseUntil, stopTrial, clockOf } from '../data/routines.js';
import { music, stopMusic, setMusicVolume, clearMusicProblem } from '../data/music.js';
import { overlays, nudgeQuickTimer, stopQuickTimer } from '../data/overlays.js';
import { prefs } from '../data/prefs.js';
import { formatMs } from '../kit/countdown.js';
import { playSound } from '../kit/audio.js';
import { today } from '../kit/day.js';
import { t, currentLocale } from '../kit/i18n.js';

const props = defineProps({ presenting: { type: Boolean, default: false }, projector: { type: Boolean, default: false }, railHidden: { type: Boolean, default: false } });
const emit = defineEmits(['open-routines']);

startRoutines();
const now = ref(Date.now());
// Messages and timers sit over the page itself (the main column), never over the rail or the side
// panel; while presenting that's the whole screen.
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

// A birthday note (a student's birthday is today), until hidden for the day.
const BDAY_KEY = 'cs.birthdayHidden';
const bdayHidden = ref((() => { try { return localStorage.getItem(BDAY_KEY) === today(); } catch { return false; } })());
const birthdayNote = computed(() => {
  if (bdayHidden.value || !overlays.birthdays.length) return '';
  const names = new Intl.ListFormat(currentLocale(), { type: 'conjunction' }).format(overlays.birthdays);
  return t('routines.birthday', { names });
});
function hideBirthday() { bdayHidden.value = true; try { localStorage.setItem(BDAY_KEY, today()); } catch { /* private window */ } }

const quick = computed(() => {
  const q = overlays.quick;
  if (!q || now.value > q.endsAt + 8000) return null;
  return { key: 'quick', title: '', text: t('routines.quickTimer', { n: q.minutes }), startedAt: q.startedAt, endsAt: q.endsAt, quick: true };
});
const timers = computed(() => [...(quick.value ? [quick.value] : []), ...routines.showing.timers]);
const left = (tm) => tm.endsAt - now.value;
const fraction = (tm) => Math.max(0, Math.min(1, left(tm) / Math.max(1, tm.endsAt - tm.startedAt)));
function closeTimer(tm) { if (tm.quick) stopQuickTimer(); else dismiss(tm.key); }

// The quick timer rings when it reaches zero, once, in the window that runs routines (or this one).
let rangFor = null;
watch(() => quick.value && left(quick.value) <= 0, (up) => {
  const q = overlays.quick;
  if (up && q && rangFor !== q.endsAt && !props.projector && (routines.leader || !navigator.locks)) { rangFor = q.endsAt; playSound('bell'); }
});

const paused = computed(() => !!routines.pausedUntil && routines.pausedUntil >= today());
// The chip and the music sit in the empty foot of the side rail, so they never cover a page; while
// presenting (no rail) the music floats in that corner, faded until the pointer comes near.
const showChip = computed(() => !props.presenting && !props.projector && !props.railHidden && (routines.next.length > 0 || paused.value || routines.trial));
const nextUp = computed(() => routines.next[0] || null);
const menu = ref(false);
const menuEl = ref(null);
useDialogFocus(menuEl);
const ACTION_ICON = { open: '📚', timer: '⏱️', music: '🎵', 'stop-music': '🔇', message: '💬', sound: '🔔', 'next-screen': '➡️' };
const describe = (p) => t('routines.action.' + p.step.action);
function toggleMenu() { menu.value = !menu.value; }
function onKey(e) { if (e.key === 'Escape') menu.value = false; }
onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));
function pauseToday() { pauseUntil(today()); menu.value = false; }
function resume() { pauseUntil(null); menu.value = false; }
function stopMusicHere() { if (music.key) dismiss(music.key); else stopMusic(); }
</script>

<template>
  <div class="routine-layer" :class="{ presenting, projector }">
    <div v-if="routines.showing.messages.length || timers.length || birthdayNote" class="rl-top" :style="{ left: area.left + 'px', right: area.right + 'px', top: area.top + 'px' }">
    <div v-if="routines.showing.messages.length || birthdayNote" class="rl-messages" role="status" aria-live="polite">
      <div v-if="birthdayNote" class="rl-message rl-birthday" data-overlay>
        <p>🎂 {{ birthdayNote }}</p>
        <button v-if="!projector" class="rl-x" :aria-label="t('routines.hideBirthday')" @click="hideBirthday">×</button>
      </div>
      <div v-for="m in routines.showing.messages" :key="m.key" class="rl-message" data-overlay>
        <span class="rl-from">{{ m.title }}</span>
        <p>{{ m.text }}</p>
        <button v-if="!projector" class="rl-x" :aria-label="t('routines.hideMessage')" @click="dismiss(m.key)">×</button>
      </div>
    </div>

    <div v-if="timers.length" class="rl-timers">
      <div v-for="tm in timers" :key="tm.key" class="rl-timer" :class="{ up: left(tm) <= 0 }" data-overlay role="timer" :aria-label="tm.text || tm.title">
        <span class="rl-label">{{ tm.text || tm.title }}</span>
        <strong class="rl-time">{{ left(tm) <= 0 ? t('routines.timesUp') : formatMs(left(tm)) }}</strong>
        <span class="rl-bar"><span :style="{ width: fraction(tm) * 100 + '%' }"></span></span>
        <div v-if="!projector" class="rl-timer-actions">
          <template v-if="tm.quick">
            <button :aria-label="t('routines.lessTime')" @click="nudgeQuickTimer(-60000)">−1</button>
            <button :aria-label="t('routines.moreTime')" @click="nudgeQuickTimer(60000)">+1</button>
          </template>
          <button :aria-label="t('routines.hideTimer')" @click="closeTimer(tm)">×</button>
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
            <button class="rl-stop" :aria-label="t('routines.stopMusic')" @click="stopMusicHere">■</button>
          </div>
          <input type="range" min="0.05" max="1" step="0.05" :value="music.volume" :aria-label="t('widgets.media.volume')" @input="setMusicVolume($event.target.value)" />
        </template>
      </div>

      <div v-if="showChip" class="rl-chip-wrap">
        <button class="rl-chip" :aria-expanded="menu" @click="toggleMenu">
          <span class="rl-dot" :class="{ paused }"></span>
          <span class="rl-chip-text">
            <template v-if="routines.trial">{{ t('routines.trying') }}</template>
            <template v-else-if="paused">{{ t('routines.pausedChip') }}</template>
            <template v-else-if="nextUp">{{ t('routines.nextChip', { time: clockOf(nextUp.at, prefs.timeFormat), title: nextUp.title }) }}</template>
          </span>
        </button>
        <div v-if="menu" ref="menuEl" class="rl-menu" role="dialog" tabindex="-1" :aria-label="t('routines.comingUp')">
          <p class="rl-menu-head">{{ t('routines.comingUp') }}</p>
          <ul v-if="routines.next.length" class="rl-next">
            <li v-for="p in routines.next" :key="p.key"><span class="rl-at">{{ clockOf(p.at, prefs.timeFormat) }}</span><span aria-hidden="true">{{ ACTION_ICON[p.step.action] }}</span><span>{{ p.title }}: {{ describe(p) }}</span></li>
          </ul>
          <p v-else class="rl-none">{{ t('routines.nothingNext') }}</p>
          <button v-if="routines.trial" @click="stopTrial(); menu = false">{{ t('routines.stopTrying') }}</button>
          <button v-if="nextUp && !paused" @click="skipNext(); menu = false">{{ t('routines.skipNext') }}</button>
          <button v-if="paused" @click="resume">{{ t('routines.resume') }}</button>
          <button v-else @click="pauseToday">{{ t('routines.pauseToday') }}</button>
          <button @click="emit('open-routines'); menu = false">{{ t('routines.openRoutines') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.routine-layer { position: fixed; inset: 0; pointer-events: none; z-index: 90; }
.routine-layer > * { pointer-events: auto; }
/* Messages and timers share the top row, so a timer never covers a message (or its close button).
   Below the stack's top bar while editing; at the very top while presenting. */
.rl-top { position: absolute; display: flex; align-items: flex-start; justify-content: flex-end; gap: 12px; pointer-events: none; }
.rl-top > * { pointer-events: auto; }
.rl-messages { flex: 1; min-width: 0; max-width: 1300px; margin-right: auto; margin-left: auto; display: flex; flex-direction: column; gap: 8px; }
.rl-message { position: relative; background: var(--surface); border: 1px solid var(--line); border-left: 8px solid var(--signal); border-radius: 16px; box-shadow: var(--shadow-lg); padding: 12px 52px 14px 20px; }
.rl-birthday { border-left-color: var(--pink); background: linear-gradient(90deg, var(--pink-soft), var(--surface) 60%); }
.rl-from { display: block; font-size: 13px; font-weight: 700; color: var(--signal-ink); }
.rl-message p { font: 800 clamp(18px, 2vw, 40px)/1.2 var(--font-head); color: var(--ink); white-space: pre-line; }
.presenting .rl-message p, .projector .rl-message p { font-size: clamp(22px, 2.8vw, 58px); }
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
.rl-chip-wrap { position: relative; }
.rl-chip { width: 100%; display: flex; align-items: flex-start; gap: 8px; text-align: left; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow-sm); padding: 8px 10px; font-size: 12.5px; font-weight: 600; line-height: 1.3; }
.rl-chip:hover { border-color: var(--line-strong); }
.rl-chip-text { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.rl-dot { flex: none; width: 8px; height: 8px; margin-top: 4px; border-radius: 50%; background: var(--green); box-shadow: 0 0 0 3px var(--green-soft); }
.rl-dot.paused { background: var(--yellow); box-shadow: 0 0 0 3px var(--yellow-soft); }
.rl-menu { position: absolute; left: 0; bottom: calc(100% + 8px); width: 320px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; box-shadow: var(--shadow-lg); padding: 8px; display: flex; flex-direction: column; }
.rl-menu-head { font-size: 12px; font-weight: 700; color: var(--muted); padding: 4px 8px; }
.rl-next { list-style: none; padding: 0 8px 6px; display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
.rl-next li { display: flex; gap: 6px; }
.rl-at { flex: none; width: 3.4em; color: var(--muted); font-variant-numeric: tabular-nums; }
.rl-none { font-size: 13px; color: var(--muted); padding: 0 8px 6px; }
.rl-menu button { text-align: left; padding: 8px 10px; border-radius: 9px; font-size: 13.5px; }
.rl-menu button:hover { background: var(--cloud); }
</style>
