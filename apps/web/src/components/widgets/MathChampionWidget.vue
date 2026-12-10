<script setup>
// Math Champion: the owner's smartboard game (their blog, March 2026), rebuilt as a tool. Two or three
// players at the board race to tap the right answer, round the world style: the first right tap wins
// the round and that player stays, while the others hand over to the next challengers. A wrong tap freezes
// that player for a few seconds (and shuffles their answers). A streak of wins makes the champion.
// The settings are saved; a game isn't (a reload goes back to the setup).
import { ref, reactive, computed, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { tone } from '../../kit/audio.js';
import { celebrate } from '../../kit/celebrate.js';
import { prefs } from '../../data/prefs.js';
import { makeQuestion, TOPICS } from '../../kit/data/mathChampion.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { players: 2, level: 'medium', streak: 5, timer: 15, cooldown: 5000, shuffle: true, sound: true, topics: ['add', 'sub'] });
const T = (key, params) => t('widgets.mathChampion.' + key, params);
const root = ref(null);

const LEVELS = ['easy', 'medium', 'hard', 'adaptive'];
const STREAKS = [3, 5, 7, 10];
const TIMERS = [10, 15, 20, 0];
const COOLDOWNS = [2500, 5000, 8000, 10000];
const MILESTONES = [3, 5, 7, 10];
const players = computed(() => [...Array(s.players).keys()]);
const playerName = (i) => T('player', { n: i + 1 });

const fresh = () => ({
  phase: 'setup', // setup, countdown, question, ready, end, summary
  count: 3, paused: false,
  q: null, options: [[], [], []], marks: [{}, {}, {}], qCount: 0,
  champion: -1, streak: 0, roundOver: false, noWinner: false,
  frozen: [0, 0, 0], timeLeft: 0, ready: [false, false, false],
  milestone: '', pops: [null, null, null], timesUp: false,
  adapt: 'medium', wins: 0, losses: 0,
  used: [], stats: { total: 0, right: 0, tries: 0, topics: {}, times: [], qStart: 0, champions: [], longest: 0, longestPlayer: -1 },
});
const g = reactive(fresh());

// every timer the game starts, so leaving the setup, a new game or closing the tool stops them all
const timers = new Set();
const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
const every = (fn, ms) => { const id = setInterval(fn, ms); timers.add(id); return id; };
const stop = (id) => { clearTimeout(id); clearInterval(id); timers.delete(id); };
function stopAll() { for (const id of timers) { clearTimeout(id); clearInterval(id); } timers.clear(); }
onUnmounted(stopAll);

function snd(kind) {
  if (!s.sound || prefs.sounds === false) return;
  const arp = (fs, gap, dur, gain = 0.16) => fs.forEach((f, i) => tone(f, { at: i * gap, dur, gain }));
  if (kind === 'tick') tone(880, { dur: 0.1, gain: 0.2 });
  else if (kind === 'go') [523, 659, 784].forEach((f) => tone(f, { dur: 0.3, gain: 0.11 }));
  else if (kind === 'right') arp([523, 659, 784, 1047], 0.07, 0.35);
  else if (kind === 'wrong') tone(180, { dur: 0.4, type: 'sawtooth', gain: 0.1 });
  else if (kind === 'milestone') arp([523, 659, 784, 1047, 1319], 0.09, 0.5);
  else if (kind === 'victory') arp([523, 659, 784, 1047, 784, 1047, 1319], 0.14, 0.28, 0.18);
}

// ---- setup
function toggleTopic(topic) {
  const on = s.topics.includes(topic) ? s.topics.filter((x) => x !== topic) : [...s.topics, topic];
  s.topics = on.length ? TOPICS.filter((x) => on.includes(x)) : [topic]; // at least one
}
const allTopics = computed(() => TOPICS.every((x) => s.topics.includes(x)));
function start() { stopAll(); Object.assign(g, fresh(), { adapt: s.level === 'adaptive' ? 'medium' : s.level }); countdown(); }
function toSetup() { stopAll(); Object.assign(g, fresh()); }

function countdown() {
  g.phase = 'countdown'; g.count = 3; snd('tick');
  const id = every(() => {
    g.count--;
    if (g.count > 0) { snd('tick'); return; }
    stop(id); snd('go');
    later(ask, 650);
  }, 900);
}

// ---- a question
const shuffled = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const level = () => (s.level === 'adaptive' ? g.adapt : s.level);
function nextQuestion() {
  let q;
  for (let tries = 0; tries < 25; tries++) {
    q = makeQuestion(s.topics[Math.floor(Math.random() * s.topics.length)] || 'add', level());
    if (!g.used.includes(q.oe ? 'oe ' + q.n : q.text)) break;
  }
  g.used.push(q.oe ? 'oe ' + q.n : q.text);
  return q;
}
let clock = null;
const freezes = [null, null, null];
function ask() {
  Object.assign(g, { phase: 'question', q: nextQuestion(), roundOver: false, noWinner: false, timesUp: false, frozen: [0, 0, 0], marks: [{}, {}, {}], ready: [false, false, false] });
  g.qCount++;
  g.options = [0, 1, 2].map(() => (g.q.oe ? [...g.q.choices] : shuffled(g.q.choices)));
  g.stats.total++; g.stats.qStart = Date.now();
  freezes.forEach((id, i) => { stop(id); freezes[i] = null; });
  stop(clock);
  if (!s.timer) { g.timeLeft = 0; return; }
  g.timeLeft = s.timer;
  clock = every(() => {
    if (g.paused) return;
    g.timeLeft--;
    if (g.timeLeft <= 4 && g.timeLeft > 0) snd('tick');
    if (g.timeLeft > 0) return;
    stop(clock);
    if (g.roundOver) return;
    Object.assign(g, { roundOver: true, noWinner: true, timesUp: true });
    if (g.champion >= 0) { g.streak = 0; g.losses++; g.wins = 0; adjust(); }
    later(readyUp, 1400);
  }, 1000);
}

function answer(i, value) {
  if (g.phase !== 'question' || g.roundOver || g.frozen[i] || g.paused) return;
  const st = g.stats;
  st.tries++;
  if (!st.topics[g.q.topic]) st.topics[g.q.topic] = { right: 0, tries: 0 };
  const topic = st.topics[g.q.topic]; // (read back, so the stats on screen follow it)
  topic.tries++;
  if (value === g.q.answer) {
    g.roundOver = true; stop(clock);
    st.times.push((Date.now() - st.qStart) / 1000); st.right++; topic.right++;
    g.marks[i] = { [value]: 'right' };
    pop(i, T('plusOne'), Math.random() < 0.27 ? pick(T('cheers')) : '');
    snd('right');
    win(i);
  } else {
    g.marks[i] = { ...g.marks[i], [value]: 'wrong' };
    snd('wrong');
    if (Math.random() < 0.27) pop(i, pick(T('tryAgain')), '');
    freeze(i);
    if (s.shuffle && !g.q.oe) later(() => { if (!g.roundOver) { g.options[i] = shuffled(g.options[i]); g.marks[i] = {}; } }, 450);
  }
}
function freeze(i) {
  const until = Date.now() + s.cooldown;
  g.frozen[i] = Math.ceil(s.cooldown / 1000);
  stop(freezes[i]);
  freezes[i] = every(() => {
    const left = until - Date.now();
    g.frozen[i] = left > 0 ? Math.ceil(left / 1000) : 0;
    if (left <= 0) { stop(freezes[i]); freezes[i] = null; }
  }, 100);
}
// one of a few messages, kept in one line of text as "Great job!|Amazing!|…"
const pick = (line) => { const list = line.split('|'); return list[Math.floor(Math.random() * list.length)]; };
const decimal = (n) => Number(n).toLocaleString(currentLocale(), { maximumFractionDigits: 1 });
function pop(i, main, sub) { g.pops[i] = { main, sub, at: Date.now() }; const at = g.pops[i].at; later(() => { if (g.pops[i] && g.pops[i].at === at) g.pops[i] = null; }, 1300); }

function win(i) {
  const st = g.stats;
  if (g.champion === i) { g.streak++; g.wins++; g.losses = 0; }
  else { g.champion = i; g.streak = 1; g.wins = 0; g.losses = 0; st.champions.push(i); }
  if (g.streak > st.longest) { st.longest = g.streak; st.longestPlayer = i; }
  adjust();
  if (g.streak >= s.streak) { later(finish, 500); return; }
  later(() => {
    if (MILESTONES.includes(g.streak)) {
      g.milestone = pick(T('milestones'));
      celebrate(root.value, { pieces: 50 }); snd('milestone');
      later(() => { g.milestone = ''; readyUp(); }, 2000);
    } else readyUp();
  }, 1700);
}
// Adaptive: three wins in a row by the champion make it harder; three rounds the champion lost make it easier.
function adjust() {
  if (s.level !== 'adaptive') return;
  const order = ['easy', 'medium', 'hard'], at = order.indexOf(g.adapt);
  if (g.wins >= 3) { g.adapt = order[Math.min(2, at + 1)]; g.wins = 0; }
  else if (g.losses >= 3) { g.adapt = order[Math.max(0, at - 1)]; g.losses = 0; }
}

// ---- between questions: the champion stays, the others switch, and everyone taps Ready
function readyUp() {
  if (g.streak >= s.streak) return;
  g.phase = 'ready';
  g.ready = [false, false, false];
}
const stays = (i) => g.noWinner || i === g.champion;
const readyCount = computed(() => g.ready.slice(0, s.players).filter(Boolean).length);
function ready(i) {
  if (g.phase !== 'ready' || g.ready[i]) return;
  g.ready[i] = true;
  snd('tick');
  if (readyCount.value === s.players) later(countdown, 600);
}

// ---- pause, skip, the end
function pause() { g.paused = true; }
function resume() { g.paused = false; }
function skip() { g.paused = false; g.roundOver = true; stop(clock); later(readyUp, 400); }
function finish() { stop(clock); g.phase = 'end'; celebrate(root.value, { pieces: 80 }); snd('victory'); }

const summary = computed(() => {
  const st = g.stats;
  const champs = {};
  for (const p of st.champions) champs[p] = (champs[p] || 0) + 1;
  return {
    percent: st.tries ? Math.round((st.right / st.tries) * 100) : 0,
    average: st.times.length ? decimal(st.times.reduce((a, b) => a + b, 0) / st.times.length) : '—',
    topics: TOPICS.filter((x) => st.topics[x]).map((x) => ({ topic: x, ...st.topics[x], percent: Math.round((st.topics[x].right / st.topics[x].tries) * 100) })),
    champions: Object.entries(champs).map(([p, n]) => T('timesChampion', { name: playerName(Number(p)), n })).join(' · ') || '—',
  };
});
const label = (q, value) => (q.oe ? T(value) : value);
</script>

<template>
  <div ref="root" class="mc w-fill">
    <!-- setup -->
    <div v-if="g.phase === 'setup'" class="mc-setup">
      <h3 class="mc-title"><span aria-hidden="true">🏆</span> {{ T('title') }}</h3>
      <div class="mc-opts">
        <div class="mc-row" role="group" :aria-label="T('players')">
          <span class="mc-lbl">{{ T('players') }}</span>
          <button v-for="n in [2, 3]" :key="n" class="mc-opt" :class="{ on: s.players === n }" :aria-pressed="s.players === n" @click="s.players = n">{{ n }}</button>
        </div>
        <div class="mc-row" role="group" :aria-label="T('level')">
          <span class="mc-lbl">{{ T('level') }}</span>
          <button v-for="l in LEVELS" :key="l" class="mc-opt" :class="{ on: s.level === l }" :aria-pressed="s.level === l" @click="s.level = l">{{ T('levels.' + l) }}</button>
        </div>
        <div class="mc-row" role="group" :aria-label="T('streakToWin')">
          <span class="mc-lbl">{{ T('streakToWin') }}</span>
          <button v-for="n in STREAKS" :key="n" class="mc-opt" :class="{ on: s.streak === n }" :aria-pressed="s.streak === n" @click="s.streak = n">{{ n }}</button>
        </div>
        <div class="mc-row" role="group" :aria-label="T('timer')">
          <span class="mc-lbl">{{ T('timer') }}</span>
          <button v-for="n in TIMERS" :key="n" class="mc-opt" :class="{ on: s.timer === n }" :aria-pressed="s.timer === n" @click="s.timer = n">{{ n ? T('seconds', { n }) : T('noTimer') }}</button>
        </div>
        <div class="mc-row" role="group" :aria-label="T('cooldown')">
          <span class="mc-lbl">{{ T('cooldown') }}</span>
          <button v-for="n in COOLDOWNS" :key="n" class="mc-opt" :class="{ on: s.cooldown === n }" :aria-pressed="s.cooldown === n" @click="s.cooldown = n">{{ T('seconds', { n: decimal(n / 1000) }) }}</button>
        </div>
        <div class="mc-row">
          <label class="mc-check"><input v-model="s.shuffle" type="checkbox" /> {{ T('shuffle') }}</label>
          <label class="mc-check"><input v-model="s.sound" type="checkbox" /> {{ T('sound') }}</label>
        </div>
        <div class="mc-row" role="group" :aria-label="T('topics')">
          <span class="mc-lbl">{{ T('topics') }}</span>
          <button v-for="x in TOPICS" :key="x" class="mc-opt" :class="{ on: s.topics.includes(x) }" :aria-pressed="s.topics.includes(x)" @click="toggleTopic(x)">{{ T('topic.' + x) }}</button>
          <button class="mc-opt" :class="{ on: allTopics }" :aria-pressed="allTopics" @click="s.topics = [...TOPICS]">{{ T('topic.mix') }}</button>
        </div>
      </div>
      <button class="mc-start" @click="start">{{ T('start') }}</button>
    </div>

    <!-- countdown -->
    <div v-else-if="g.phase === 'countdown'" class="mc-center">
      <div :key="g.count" class="mc-count" :class="{ go: !g.count }" role="status">{{ g.count || T('go') }}</div>
    </div>

    <!-- the game: the question, the champion and streak, and a zone of answers for each player -->
    <div v-else-if="g.phase === 'question' || g.phase === 'ready'" class="mc-game">
      <div class="mc-bar">
        <button class="mc-small" @click="pause">⏸ {{ T('pause') }}</button>
        <span class="mc-q">{{ T('question', { n: g.qCount }) }}</span>
        <span class="mc-champ">🏆 {{ g.champion >= 0 ? T('champion', { name: playerName(g.champion) }) : T('noChampion') }}</span>
        <span class="mc-pips" role="img" :aria-label="T('streakOf', { n: g.streak, total: s.streak })">
          <i v-for="n in s.streak" :key="n" :class="{ on: n <= g.streak }"></i>
        </span>
        <span class="mc-time" :class="{ warn: s.timer && g.timeLeft <= 5 }">{{ s.timer && g.phase === 'question' ? T('seconds', { n: g.timeLeft }) : '—' }}</span>
      </div>
      <div v-if="g.phase === 'question'" class="mc-question" aria-live="polite">{{ g.timesUp ? T('timesUp') : g.q.oe ? T('oddEven', { n: g.q.n }) : g.q.text }}</div>
      <div v-else class="mc-question mc-between" role="status">
        <strong>{{ g.noWinner ? T('noWinner') : T('switchPlayers') }}</strong>
        <span>{{ readyCount < s.players ? T('readyCount', { n: readyCount, total: s.players }) : T('allReady') }}</span>
      </div>
      <div class="mc-zones">
        <section v-for="i in players" :key="i" class="mc-zone" :class="['p' + i, { champion: i === g.champion }]" :aria-label="playerName(i)">
          <header class="mc-zone-head">
            <span class="mc-badge">{{ i === g.champion ? '🏆 ' + T('championBadge') : T('challengerBadge') }}</span>
            <span class="mc-name">{{ playerName(i) }}</span>
          </header>
          <div v-if="g.phase === 'question'" class="mc-answers" :class="{ two: g.q.oe }">
            <button v-for="v in g.options[i]" :key="v" class="mc-ans" :class="g.marks[i][v]" :disabled="g.roundOver || g.frozen[i] > 0 || g.paused" @click="answer(i, v)">{{ label(g.q, v) }}</button>
          </div>
          <div v-else class="mc-ready">
            <strong class="mc-stay" :class="{ switch: !stays(i) }">{{ stays(i) ? T('stay') : T('switch') }}</strong>
            <span>{{ g.noWinner ? T('stayNoWin') : stays(i) ? T('stayWon') : T('stepUp') }}</span>
            <button class="mc-start mc-ready-btn" :class="{ done: g.ready[i] }" :disabled="g.ready[i]" @click="ready(i)">{{ g.ready[i] ? T('isReady') : T('tapReady') }}</button>
          </div>
          <div v-if="g.phase === 'question' && g.frozen[i] && !g.roundOver" class="mc-frozen" role="status">
            <strong>{{ T('timeOut') }}</strong><span>{{ T('seconds', { n: g.frozen[i] }) }}</span>
          </div>
          <div v-if="g.pops[i]" class="mc-pop" aria-hidden="true"><strong>{{ g.pops[i].main }}</strong><span v-if="g.pops[i].sub">{{ g.pops[i].sub }}</span></div>
        </section>
      </div>
      <div v-if="g.milestone" class="mc-overlay mc-milestone" role="status">{{ g.milestone }}</div>
      <div v-if="g.paused" class="mc-overlay" role="dialog" :aria-label="T('paused')">
        <strong class="mc-paused">⏸ {{ T('paused') }}</strong>
        <div class="mc-menu">
          <button class="mc-start" @click="resume">▶ {{ T('resume') }}</button>
          <button v-if="g.phase === 'question' && !g.roundOver" class="mc-small" @click="skip">⏭ {{ T('skip') }}</button>
          <button class="mc-small" :aria-pressed="!s.sound" @click="s.sound = !s.sound">{{ s.sound ? '🔇 ' + T('mute') : '🔊 ' + T('unmute') }}</button>
          <button class="mc-small" @click="toSetup">⚙ {{ T('newSetup') }}</button>
        </div>
      </div>
    </div>

    <!-- the champion -->
    <div v-else-if="g.phase === 'end'" class="mc-center mc-end">
      <div class="mc-trophy" aria-hidden="true">🏆</div>
      <strong class="mc-winner" role="status">{{ T('wins', { name: playerName(g.champion) }) }}</strong>
      <span class="mc-sub">{{ T('winStreak', { n: g.streak }) }}</span>
      <div class="mc-menu">
        <button class="mc-start" @click="start">{{ T('playAgain') }}</button>
        <button class="mc-small" @click="g.phase = 'summary'">📊 {{ T('stats') }}</button>
        <button class="mc-small" @click="toSetup">⚙ {{ T('newSetup') }}</button>
      </div>
    </div>

    <!-- how the game went -->
    <div v-else class="mc-summary">
      <h3 class="mc-title">📊 {{ T('summary') }}</h3>
      <div class="mc-cards">
        <div class="mc-card"><span>{{ T('rightAnswers') }}</span><strong>{{ summary.percent }} %</strong><small>{{ T('rightOf', { right: g.stats.right, tries: g.stats.tries }) }} · {{ T('questions', { n: g.stats.total }) }}</small></div>
        <div class="mc-card"><span>{{ T('average') }}</span><strong>{{ summary.average === '—' ? '—' : T('seconds', { n: summary.average }) }}</strong><small>{{ T('longest', { n: g.stats.longest, name: g.stats.longestPlayer >= 0 ? playerName(g.stats.longestPlayer) : '—' }) }}</small></div>
        <div class="mc-card wide">
          <span>{{ T('topics') }}</span>
          <div v-for="row in summary.topics" :key="row.topic" class="mc-topic"><em>{{ T('topic.' + row.topic) }}</em><b><i :style="{ width: row.percent + '%' }"></i></b><small>{{ row.right }}/{{ row.tries }}</small></div>
        </div>
        <div class="mc-card wide"><span>{{ T('champions') }}</span><small>{{ summary.champions }}</small></div>
      </div>
      <div class="mc-menu">
        <button class="mc-start" @click="start">{{ T('playAgain') }}</button>
        <button class="mc-small" @click="toSetup">⚙ {{ T('newSetup') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mc { position: relative; overflow: hidden; padding: 0; gap: 0; align-items: stretch; text-align: left; background: var(--paper); color: var(--ink); --p0: #2B5CE6; --p1: #E8611B; --p2: #12A05A; --gold: #E0A106; }
.mc-title { font: 800 clamp(14px, 5cqmin, 44px)/1.1 var(--font-head); letter-spacing: -0.02em; text-align: center; }
.mc-setup, .mc-summary { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 2.4cqmin; padding: 3cqmin 4cqmin; overflow: auto; }
.mc-opts { display: flex; flex-direction: column; gap: 1.6cqmin; }
.mc-row { display: flex; flex-wrap: wrap; align-items: center; gap: 1.2cqmin; }
.mc-lbl { min-width: 9em; font: 700 clamp(10px, 2.6cqmin, 22px)/1.2 var(--font-head); color: var(--muted); }
.mc-opt, .mc-small { padding: .45em .9em; border-radius: 999px; border: 2px solid var(--line-strong); background: var(--surface); color: var(--ink); font: 700 clamp(10px, 2.5cqmin, 22px)/1.1 var(--font-head); }
.mc-opt.on { background: var(--signal); border-color: var(--signal); color: #fff; }
.mc-check { display: inline-flex; align-items: center; gap: .5em; font: 600 clamp(10px, 2.5cqmin, 22px)/1.2 var(--font); margin-right: 2em; }
.mc-check input { width: 1.2em; height: 1.2em; }
.mc-start { align-self: center; padding: .55em 1.8em; border-radius: 999px; background: var(--signal); color: #fff; font: 800 clamp(12px, 3.6cqmin, 32px)/1.1 var(--font-head); border: none; }
.mc-start:disabled { opacity: 1; }
.mc-center { flex: 1; display: flex; text-align: center; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; }
.mc-count { font: 900 clamp(40px, 40cqmin, 400px)/1 var(--font-head); color: var(--signal); animation: pulse .9s ease-out; }
.mc-count.go { color: var(--green); }
@keyframes pulse { from { transform: scale(1.4); opacity: 0; } 30% { opacity: 1; } to { transform: scale(1); } }
.mc-game { flex: 1; min-height: 0; display: flex; flex-direction: column; position: relative; }
.mc-bar { display: flex; align-items: center; gap: 2cqmin; padding: 1.4cqmin 2cqmin; border-bottom: 1px solid var(--line); font: 700 clamp(10px, 2.6cqmin, 24px)/1.2 var(--font-head); }
.mc-q { color: var(--muted); }
.mc-champ { flex: 1; text-align: center; }
.mc-pips { display: inline-flex; gap: .3em; }
.mc-pips i { width: .9em; height: .9em; border-radius: 50%; border: 2px solid var(--gold); }
.mc-pips i.on { background: var(--gold); }
.mc-time { min-width: 3.2em; text-align: right; font-variant-numeric: tabular-nums; }
.mc-time.warn { color: var(--red, #D93025); }
.mc-question { flex: 0 0 auto; padding: 2cqmin; text-align: center; justify-content: center; font: 850 clamp(16px, 9cqmin, 120px)/1.1 var(--font-head); font-variant-numeric: tabular-nums; }
.mc-between { display: flex; flex-direction: column; gap: 1cqmin; font-size: clamp(13px, 4.4cqmin, 48px); }
.mc-between span { font: 600 clamp(10px, 2.6cqmin, 22px)/1.2 var(--font); color: var(--muted); }
.mc-zones { flex: 1; min-height: 0; display: flex; gap: 1.4cqmin; padding: 0 1.4cqmin 1.4cqmin; }
.mc-zone { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; border-radius: 2cqmin; border: 3px solid var(--line-strong); background: var(--surface); overflow: hidden; }
.mc-zone.champion { border-color: var(--gold); box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 35%, transparent); }
.mc-zone-head { display: flex; align-items: center; justify-content: space-between; gap: 1cqmin; padding: 1cqmin 1.6cqmin; color: #fff; font: 800 clamp(10px, 2.6cqmin, 24px)/1.2 var(--font-head); }
.p0 .mc-zone-head { background: var(--p0); } .p1 .mc-zone-head { background: var(--p1); } .p2 .mc-zone-head { background: var(--p2); }
.mc-badge { padding: .15em .6em; border-radius: 999px; background: rgba(255, 255, 255, .22); font-size: .85em; }
.champion .mc-badge { background: var(--gold); color: #1d1f27; }
.mc-answers { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1.2cqmin; padding: 1.4cqmin; }
.mc-answers.two { grid-template-columns: 1fr; }
.mc-ans { border-radius: 1.6cqmin; border: 2px solid var(--line-strong); background: var(--paper); color: var(--ink); font: 850 clamp(14px, 7cqmin, 90px)/1 var(--font-head); font-variant-numeric: tabular-nums; touch-action: manipulation; }
.mc-ans:disabled { opacity: .55; }
.mc-ans.right { background: var(--green); border-color: var(--green); color: #fff; opacity: 1; }
.mc-ans.wrong { background: var(--red, #D93025); border-color: var(--red, #D93025); color: #fff; }
.mc-frozen { position: absolute; inset: 0; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1cqmin; background: rgba(29, 31, 39, .72); color: #fff; font: 800 clamp(12px, 4.4cqmin, 44px)/1.1 var(--font-head); }
.mc-frozen span { font-size: 1.6em; font-variant-numeric: tabular-nums; }
.mc-pop { position: absolute; left: 50%; top: 22%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: .3em; padding: .5em 1em; border-radius: 999px; background: var(--ink); color: #fff; font: 800 clamp(11px, 3.4cqmin, 34px)/1.1 var(--font-head); white-space: nowrap; pointer-events: none; animation: rise 1.3s ease-out forwards; }
.mc-pop span { font-size: .7em; font-weight: 600; }
@keyframes rise { from { opacity: 0; transform: translate(-50%, -30%); } 15% { opacity: 1; transform: translate(-50%, -50%); } 80% { opacity: 1; } to { opacity: 0; transform: translate(-50%, -70%); } }
.mc-ready { flex: 1; display: flex; text-align: center; flex-direction: column; align-items: center; justify-content: center; gap: 1.4cqmin; padding: 1.4cqmin; text-align: center; font: 600 clamp(10px, 2.6cqmin, 24px)/1.3 var(--font); }
.mc-stay { font: 850 clamp(16px, 6cqmin, 64px)/1 var(--font-head); color: var(--green-ink); }
.mc-stay.switch { color: var(--signal); }
.mc-ready-btn.done { background: var(--green); }
.mc-overlay { position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2.4cqmin; background: color-mix(in srgb, var(--paper) 92%, transparent); }
.mc-milestone { font: 900 clamp(20px, 11cqmin, 140px)/1 var(--font-head); color: var(--gold); text-align: center; }
.mc-paused { font: 850 clamp(18px, 7cqmin, 80px)/1 var(--font-head); }
.mc-menu { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 1.4cqmin; }
.mc-trophy { font-size: clamp(40px, 22cqmin, 260px); line-height: 1; }
.mc-winner { font: 900 clamp(18px, 8cqmin, 100px)/1.05 var(--font-head); text-align: center; }
.mc-sub { color: var(--muted); font: 600 clamp(11px, 3.2cqmin, 30px)/1.2 var(--font); }
.mc-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 1.6cqmin; }
.mc-card { display: flex; flex-direction: column; gap: .5cqmin; padding: 1.8cqmin; border-radius: 1.6cqmin; border: 1px solid var(--line-strong); background: var(--surface); font: 600 clamp(10px, 2.4cqmin, 22px)/1.3 var(--font); }
.mc-card.wide { grid-column: 1 / -1; }
.mc-card > span { color: var(--muted); font-weight: 700; }
.mc-card strong { font: 850 clamp(18px, 7cqmin, 72px)/1 var(--font-head); }
.mc-topic { display: grid; grid-template-columns: 11em 1fr auto; align-items: center; gap: 1.2cqmin; }
.mc-topic em { font-style: normal; }
.mc-topic b { height: .7em; border-radius: 999px; background: var(--cloud); overflow: hidden; }
.mc-topic i { display: block; height: 100%; background: var(--green); }
@media (prefers-reduced-motion: reduce) { .mc-count, .mc-pop { animation: none; } }
</style>
