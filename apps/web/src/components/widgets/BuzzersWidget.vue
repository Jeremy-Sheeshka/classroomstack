<script setup>
// Buzzers, for a quiz (the Quiz board, or your own questions): who buzzed first. On this screen: two
// to four teams, each with a big button (or keys 1 to 4); the first press lights up and the rest wait.
// On students' devices (on a Classroom Stack server: Pro, a school's own, or classroom network mode):
// each joins with the code and a name, and the board lists the buzzes in the order they came, with how
// far behind the first each one was. Next question starts again; the buzzers can be turned off.
import { computed, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useRoom } from '../../kit/useRoom.js';
import { account, allows, startCheckout } from '../../data/account.js';
import { toast } from '../../data/status.js';
import { playEffect } from '../../kit/soundboard.js';
import JoinPanel from './parts/JoinPanel.vue';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const TEAMS = [['red', '#D93025'], ['blue', '#2B5CE6'], ['green', '#0F7A43'], ['gold', '#8A6200']];
const s = useWidgetState(props, { mode: 'screen', teams: 2, first: null, room: '' });
const { room, error, open, update, end } = useRoom(props.widget.id, () => s.room, (code) => { s.room = code || ''; }, { every: 500 });
const canGoLive = computed(() => account.status === 'signed-in' && !account.offline);
const teamName = (i) => t('widgets.buzzers.team', { colour: t('widgets.buzzers.colours.' + TEAMS[i][0]) });

// ---- on this screen
function press(i) {
  if (s.first !== null || i >= s.teams) return;
  s.first = i;
  playEffect('boing', 0.8);
}
function onKey(e) {
  const n = Number(e.key);
  if (s.mode !== 'screen' || !(n >= 1 && n <= s.teams) || e.target.closest('input, select')) return;
  e.preventDefault();
  press(n - 1);
}

// ---- on students' devices
const buzzes = computed(() => (room.value && room.value.buzzes) || []);
watch(() => buzzes.value.length, (n, was) => { if (n > 0 && !was) playEffect('boing', 0.8); });
const seconds = (ms) => (ms / 1000).toLocaleString(currentLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function goLive() {
  if (!allows('livePolls')) { toast(t('widgets.buzzers.needsPro'), { actionLabel: t('account.getPro'), action: () => startCheckout('month') }); return; }
  open({ kind: 'buzz' });
}
const isOpen = computed(() => !room.value || room.value.open !== false);

const nextQuestion = () => { s.first = null; if (s.room) update({ clear: true, open: true }); };
</script>

<template>
  <div class="bz" tabindex="0" :aria-label="t('widgets.buzzers.keys')" @keydown="onKey">
    <div class="w-row bar" role="radiogroup" :aria-label="t('widgets.buzzers.where')">
      <button v-for="m in ['screen', 'devices']" :key="m" class="w-btn" role="radio" :aria-checked="s.mode === m" :class="{ primary: s.mode === m }" @click="s.mode = m">{{ t('widgets.buzzers.' + m) }}</button>
      <label v-if="s.mode === 'screen'" class="w-muted">{{ t('widgets.buzzers.teams') }}
        <select v-model.number="s.teams" class="w-input" :aria-label="t('widgets.buzzers.teams')" @change="s.first = null"><option v-for="n in [2, 3, 4]" :key="n" :value="n">{{ n }}</option></select>
      </label>
    </div>

    <template v-if="s.mode === 'screen'">
      <div class="teams" :class="'n' + s.teams">
        <button v-for="i in s.teams" :key="i" class="team" :class="{ won: s.first === i - 1, out: s.first !== null && s.first !== i - 1 }" :style="{ '--c': TEAMS[i - 1][1] }" :disabled="s.first !== null" :aria-label="t('widgets.buzzers.press', { team: teamName(i - 1), key: i })" @click="press(i - 1)">
          <span class="key" aria-hidden="true">{{ i }}</span>
          <span class="name">{{ teamName(i - 1) }}</span>
        </button>
      </div>
      <p class="say" role="status">{{ s.first === null ? t('widgets.buzzers.waiting') : t('widgets.buzzers.first', { team: teamName(s.first) }) }}</p>
    </template>

    <template v-else>
      <div v-if="s.room" class="live">
        <div class="order">
          <p v-if="!isOpen" class="w-muted off" role="status">{{ t('widgets.buzzers.offNow') }}</p>
          <ol v-else-if="buzzes.length" class="list" :aria-label="t('widgets.buzzers.order')">
            <li v-for="(b, i) in buzzes" :key="i" :class="{ top: i === 0 }"><span class="pos">{{ i + 1 }}</span> {{ b.name }} <span v-if="i" class="w-muted">+{{ seconds(b.ms) }} s</span></li>
          </ol>
          <p v-else class="say" role="status">{{ t('widgets.buzzers.waiting') }}</p>
        </div>
        <JoinPanel :code="s.room" :status="t('widgets.buzzers.players', { n: room ? room.players || 0 : 0 })" />
      </div>
      <div v-else class="intro">
        <p class="w-muted">{{ t('widgets.buzzers.devicesHelp') }}</p>
        <button v-if="canGoLive" class="w-btn primary" @click="goLive">📱 {{ t('widgets.buzzers.goLive') }}<span v-if="!allows('livePolls')" class="pro">Pro</span></button>
        <p v-else class="w-muted">{{ t('widgets.buzzers.signIn') }}</p>
      </div>
      <p v-if="error" class="w-muted" role="alert">{{ error }}</p>
    </template>

    <div class="w-row foot">
      <button class="w-btn primary" :disabled="s.mode === 'screen' ? s.first === null : !s.room" @click="nextQuestion">{{ t('widgets.buzzers.next') }}</button>
      <template v-if="s.mode === 'devices' && s.room">
        <button class="w-btn" @click="update({ open: !isOpen })">{{ isOpen ? t('widgets.buzzers.off') : t('widgets.buzzers.on') }}</button>
        <button class="w-btn" @click="end">{{ t('widgets.buzzers.end') }}</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.bz { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; outline: none; }
.bz:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); border-radius: 12px; }
.bar { flex: none; justify-content: flex-start; }
.bar label { display: inline-flex; align-items: center; gap: .3em; }
.bar .w-btn, .bar label, .bar .w-input { font-size: clamp(10px, 3.2cqmin, 17px); }
.teams { flex: 1; min-height: 0; display: grid; gap: 2cqmin; grid-template-columns: repeat(2, 1fr); }
.teams.n3 { grid-template-columns: repeat(3, 1fr); }
.teams.n4 { grid-template-columns: repeat(4, 1fr); }
.team { position: relative; border-radius: 2.4cqmin; border: none; background: var(--c); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1cqmin; box-shadow: inset 0 -1cqmin rgba(0, 0, 0, .25); transition: transform .1s, opacity .2s; }
.team:active { transform: scale(.97); }
.team.won { box-shadow: 0 0 0 1cqmin var(--ink), inset 0 -1cqmin rgba(0, 0, 0, .25); animation: flash .5s ease 2; }
.team.out { opacity: .35; }
.team .key { position: absolute; top: 1.5cqmin; left: 2cqmin; font: 800 clamp(10px, 3.4cqmin, 20px)/1 var(--font-head); }
.team:disabled { cursor: default; }
.team .name { font: 800 clamp(13px, 6cqmin, 44px)/1.1 var(--font-head); text-align: center; padding: 0 1cqmin; }
@keyframes flash { 50% { transform: scale(1.05); } }
.say { flex: none; text-align: center; font: 800 clamp(13px, 5.4cqmin, 40px)/1.2 var(--font-head); color: var(--ink); }
.live { flex: 1; min-height: 0; display: flex; gap: 2cqmin; }
.order { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; overflow: auto; }
.list { list-style: none; display: flex; flex-direction: column; gap: .4em; font: 700 clamp(12px, 4.6cqmin, 32px)/1.2 var(--font-head); }
.list li { display: flex; align-items: center; gap: .5em; }
.list .top { font-size: 1.35em; color: var(--signal-ink); }
.pos { width: 1.6em; aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center; background: var(--cloud); font-size: .8em; flex: none; }
.top .pos { background: var(--signal); color: #fff; }
.off { text-align: center; font-size: clamp(12px, 4.4cqmin, 28px); }
.intro { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; text-align: center; padding: 0 6%; }
.intro .w-muted { font-size: clamp(10px, 3.6cqmin, 20px); }
.pro { margin-left: .5em; font-size: .75em; padding: .1em .4em; border-radius: .4em; background: rgba(255, 255, 255, .25); }
.foot { flex: none; }
.foot .w-btn { font-size: clamp(10px, 3.4cqmin, 18px); }
@media (prefers-reduced-motion: reduce) { .team.won { animation: none; } }
</style>
