<script setup>
// The student page for live polls, exit tickets, word clouds, quiz games and buzzers: type the code from
// the teacher's screen, then tap a choice (a poll), write a few words (an exit ticket), send up to three
// words (a word cloud), join a quiz discussion or competition, or give a name and buzz.
// A random device identifier associates a response with its sender. Only competitions and buzzers ask for a nickname.
import { ref, computed, onUnmounted } from 'vue';
import { t, currentLocale } from '../kit/i18n.js';

const step = ref('code'); // code | poll | done | ended | quiz | cloud | buzz
const code = ref((new URLSearchParams(location.search).get('code') || '').replace(/\D/g, '').slice(0, 6));
const error = ref('');
const poll = ref(null); // { question, options, open, version }
const choice = ref(null);
const answer = ref('');
const loading = ref(false);
let timer = null;
let deviceId;

function voter() {
  if (deviceId) return deviceId;
  try { deviceId = localStorage.getItem('classroomstack.voter'); } catch { /* storage may be disabled */ }
  if (!deviceId) {
    deviceId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem('classroomstack.voter', deviceId); } catch { /* keep this tab's ID for the session */ }
  }
  return deviceId;
}
async function call(method, path, body) {
  const res = await fetch('/api/v1/join/' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error((json && json.error && json.error.message) || t('join.unreachable')), { code: json && json.error && json.error.code });
  return json;
}
async function enter() {
  const c = code.value.replace(/\D/g, '');
  if (c.length !== 6) { error.value = t('join.sixDigits'); return; }
  error.value = '';
  loading.value = true;
  try {
    poll.value = await call('GET', c + '?voter=' + voter());
    code.value = c;
    step.value = { quiz: 'quiz', cloud: 'cloud', buzz: 'buzz' }[poll.value.kind] || 'poll';
    keepUp();
  } catch (e) {
    error.value = e.code === 'unknown_code' ? t('join.unknown') : e.message;
  } finally {
    loading.value = false;
  }
}
// Every few seconds: a new question opens voting again; an ended poll says so.
function keepUp() {
  clearInterval(timer);
  timer = setInterval(async () => {
    try {
      const previous = poll.value;
      const p = await call('GET', code.value + '?voter=' + voter());
      if (poll.value !== previous) return;
      if (poll.value && p.version !== poll.value.version && step.value === 'done' && p.open) { step.value = 'poll'; choice.value = null; answer.value = ''; }
      poll.value = p;
    } catch (e) {
      if (e.code === 'unknown_code') { clearInterval(timer); step.value = 'ended'; }
    }
  }, poll.value && (poll.value.kind === 'quiz' || poll.value.kind === 'buzz') ? 1000 : 3000); // a quiz and buzzers move faster
}
async function vote(i) {
  error.value = '';
  try {
    await call('POST', code.value + '/vote', poll.value.kind === 'ticket' ? { voter: voter(), text: answer.value } : { voter: voter(), option: i });
    choice.value = i;
    step.value = 'done';
  } catch (e) {
    error.value = e.message;
  }
}
// ---- quiz participation: discussion joins directly; competition and buzzers use a nickname
const nickname = ref('');
const quiz = computed(() => (poll.value && poll.value.quiz) || null);
const discussion = computed(() => quiz.value?.mode === 'discussion');
async function setName() {
  error.value = '';
  try { poll.value = await call('POST', code.value + '/name', { voter: voter(), name: discussion.value ? '' : nickname.value }); } catch (e) { error.value = e.message; }
}
async function pick(i) {
  error.value = '';
  try {
    await call('POST', code.value + '/vote', { voter: voter(), option: i, version: poll.value.version });
    poll.value = await call('GET', code.value + '?voter=' + voter());
  } catch (e) { error.value = e.code === 'question_changed' ? t('join.quiz.changed') : e.message; }
}
const SHAPES = ['▲', '◆', '●', '■'];
const COLOURS = ['#E23B2E', '#2B5CE6', '#B07F00', '#12A05A'];

// ---- a word cloud: up to three words, one at a time
const word = ref('');
async function sendWord() {
  error.value = '';
  try {
    await call('POST', code.value + '/vote', { voter: voter(), text: word.value });
    word.value = '';
    poll.value = await call('GET', code.value + '?voter=' + voter());
  } catch (e) { error.value = e.message; }
}

// ---- buzzers: a name (as a quiz's nickname), then one buzz a question
async function buzzIn() {
  error.value = '';
  try { const r = await call('POST', code.value + '/buzz', { voter: voter() }); poll.value = { ...poll.value, place: r.place }; } catch (e) { error.value = e.message; }
}
// 1st, 2nd… or 1re, 2e…, by the language's own rules for ordinals
function ordinal(n) {
  const key = 'join.buzz.ord.' + new Intl.PluralRules(currentLocale(), { type: 'ordinal' }).select(n);
  const s = t(key, { n });
  return s === key ? t('join.buzz.ord.other', { n }) : s;
}

function leave() {
  clearInterval(timer);
  step.value = 'code';
  code.value = '';
  poll.value = null;
  choice.value = null;
  error.value = '';
}
onUnmounted(() => clearInterval(timer));
// From the QR code on the board: the code is in the address, so join straight away (one tap less for
// every student). A wrong or ended code stays in the box with the reason, to fix and try again.
if (code.value.length === 6) enter();
</script>

<template>
  <div class="join">
    <div class="join-card">
      <div class="join-brand">
        <svg viewBox="0 0 200 200" fill="none" style="width:34px;height:34px">
          <g transform-box="fill-box" transform-origin="center">
            <rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--brand-red)" transform="translate(86,90) rotate(-14)"/>
            <rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--brand-yellow)" transform="translate(114,89) rotate(12)"/>
            <rect x="-59" y="-42" width="118" height="84" rx="20" fill="var(--signal)" transform="translate(100,108) rotate(-3)"/>
            <rect x="-34" y="2" width="68" height="11" rx="5.5" fill="#FDFDFC" transform="translate(100,108) rotate(-3)"/>
            <rect x="-34" y="19" width="48" height="11" rx="5.5" fill="#FDFDFC" transform="translate(100,108) rotate(-3)"/>
          </g>
        </svg>
        <span>Classroom Stack</span>
      </div>

      <!-- enter code -->
      <template v-if="step === 'code'">
        <h1>{{ t('join.title') }}</h1>
        <p class="join-sub">{{ t('join.sub') }}</p>
        <input v-model="code" class="join-code" inputmode="numeric" autocomplete="off" :aria-label="t('join.code')" :placeholder="t('join.code')" maxlength="7" @keyup.enter="enter" />
        <p v-if="error" class="join-error" role="alert">{{ error }}</p>
        <button class="join-btn" :disabled="loading || !code.trim()" @click="enter">{{ loading ? t('join.joining') : t('join.join') }}</button>
      </template>

      <!-- vote -->
      <template v-else-if="step === 'poll' && poll">
        <h1>{{ poll.question || t('join.question') }}</h1>
        <p v-if="!poll.open" class="join-sub" role="status">{{ t('join.closed') }}</p>
        <form v-if="poll.kind === 'ticket'" class="join-options" @submit.prevent="vote(null)">
          <p class="join-hint" id="answer-audience">{{ t('join.answerAudience') }}</p>
          <textarea aria-describedby="answer-audience" v-model="answer" class="join-answer" maxlength="280" rows="4" :aria-label="t('join.answerLabel')" :placeholder="t('join.answerLabel')" :disabled="!poll.open"></textarea>
          <button class="join-btn" type="submit" :disabled="!poll.open || !answer.trim()">{{ t('join.send') }}</button>
        </form>
        <div v-else class="join-options">
          <button v-for="(o, i) in poll.options" :key="i" class="join-option" :class="{ chosen: choice === i }" :disabled="!poll.open" @click="vote(i)">{{ o }}</button>
        </div>
        <p v-if="error" class="join-error" role="alert">{{ error }}</p>
      </template>

      <!-- voted -->
      <template v-else-if="step === 'done'">
        <div class="join-check" aria-hidden="true">&#10003;</div>
        <h1>{{ poll && poll.kind === 'ticket' ? t('join.thanksAnswer') : t('join.thanks') }}</h1>
        <p class="join-sub">{{ t('join.sent') }}</p>
        <button class="join-btn" @click="step = 'poll'">{{ poll && poll.kind === 'ticket' ? t('join.changeAnswer') : t('join.again') }}</button>
      </template>

      <!-- a word cloud -->
      <template v-else-if="step === 'cloud' && poll">
        <h1>{{ poll.question }}</h1>
        <p v-if="!poll.open" class="join-sub" role="status">{{ t('join.closed') }}</p>
        <form v-else-if="poll.sent < poll.max" class="join-options" @submit.prevent="sendWord">
          <p class="join-sub">{{ t('join.cloud.help', { n: poll.max - poll.sent }) }}</p>
          <input v-model="word" class="join-name" maxlength="30" autocomplete="off" :aria-label="t('join.cloud.word')" :placeholder="t('join.cloud.word')" />
          <button class="join-btn" type="submit" :disabled="!word.trim()">{{ t('join.send') }}</button>
        </form>
        <template v-else>
          <div class="join-check" aria-hidden="true">&#10003;</div>
          <p class="join-sub" role="status">{{ t('join.cloud.done') }}</p>
        </template>
        <p v-if="error" class="join-error" role="alert">{{ error }}</p>
      </template>

      <!-- a quiz game -->
      <template v-else-if="step === 'quiz' && quiz">
        <template v-if="discussion && quiz.phase === 'end'">
          <h1>{{ t('join.quiz.discussed') }}</h1>
        </template>
        <template v-else-if="!quiz.you && discussion">
          <h1>{{ t('join.quiz.discuss') }}</h1>
          <p class="join-sub">{{ t('join.quiz.discussionHelp') }}</p>
          <button class="join-btn" @click="setName">{{ t('join.quiz.joinDiscussion') }}</button>
        </template>
        <template v-else-if="!quiz.you">
          <h1>{{ t('join.quiz.nameTitle') }}</h1>
          <p class="join-sub">{{ t('join.quiz.nameSub') }}</p>
          <input v-model="nickname" class="join-name" maxlength="20" autocomplete="off" :aria-label="t('join.quiz.name')" :placeholder="t('join.quiz.name')" @keyup.enter="setName" />
          <button class="join-btn" :disabled="!nickname.trim()" @click="setName">{{ t('join.quiz.play') }}</button>
        </template>
        <template v-else-if="quiz.phase === 'lobby'">
          <div class="join-check" aria-hidden="true">&#10003;</div>
          <h1>{{ discussion ? t('join.quiz.ready') : t('join.quiz.in', { name: quiz.you.name }) }}</h1>
          <p class="join-sub">{{ t('join.quiz.watch') }}</p>
        </template>
        <template v-else-if="quiz.phase === 'question' && quiz.question">
          <p class="join-sub">{{ t('join.quiz.of', { n: quiz.index + 1, total: quiz.total }) }}</p>
          <h1>{{ quiz.question.q }}</h1>
          <p v-if="quiz.you.answered" class="join-locked" role="status">{{ t(discussion ? 'join.quiz.received' : 'join.quiz.locked') }}</p>
          <div v-if="!quiz.you.answered || discussion" class="join-quiz" :class="{ discussion }">
            <button v-for="(o, i) in quiz.question.options" :key="i" class="join-quiz-opt" :style="discussion ? {} : { background: COLOURS[i] }" :disabled="quiz.you.answered" :aria-pressed="discussion ? quiz.you.choice === i : undefined" @click="pick(i)"><span aria-hidden="true">{{ SHAPES[i] }}</span> {{ o }}</button>
          </div>
        </template>
        <template v-else-if="discussion && quiz.phase === 'reveal'">
          <h1>{{ quiz.reveal.q }}</h1>
          <p class="join-feedback" role="status">{{ t('join.quiz.answerWas', { answer: quiz.reveal.options[quiz.reveal.answer] }) }}</p>
          <ul class="join-distribution" :aria-label="t('join.quiz.results')"><li v-for="(o, i) in quiz.reveal.options" :key="i"><span>{{ o }}</span><span>{{ t('join.quiz.responses', { n: quiz.reveal.counts[i] }) }}</span></li></ul>
          <p>{{ t('join.quiz.reasoning') }}</p>
        </template>
        <template v-else-if="quiz.phase === 'reveal'">
          <div class="join-result" :class="{ right: quiz.you.last && quiz.you.last.correct }" aria-hidden="true">{{ quiz.you.last && quiz.you.last.correct ? '✓' : '✗' }}</div>
          <h1 role="status">{{ quiz.you.last ? (quiz.you.last.correct ? t('join.quiz.right', { n: quiz.you.last.points }) : t('join.quiz.wrong')) : t('join.quiz.missed') }}</h1>
          <p class="join-sub">{{ t('join.quiz.answerWas', { answer: quiz.reveal.options[quiz.reveal.answer] }) }}</p>
          <p class="join-score">{{ t('join.quiz.place', { rank: quiz.you.rank, score: quiz.you.score }) }}</p>
        </template>
        <template v-else-if="quiz.phase === 'end'">
          <h1>🏆 {{ t('join.quiz.final', { rank: quiz.you.rank, score: quiz.you.score }) }}</h1>
          <ol class="join-podium"><li v-for="(p, i) in quiz.podium" :key="p.name">{{ ['🥇', '🥈', '🥉'][i] }} {{ p.name }} · {{ p.score }}</li></ol>
        </template>
        <p v-if="error" class="join-error" role="alert">{{ error }}</p>
      </template>

      <!-- buzzers -->
      <template v-else-if="step === 'buzz' && poll">
        <template v-if="!poll.name">
          <h1>{{ t('join.buzz.nameTitle') }}</h1>
          <p class="join-sub">{{ t('join.buzz.nameSub') }}</p>
          <input v-model="nickname" class="join-name" maxlength="20" autocomplete="off" :aria-label="t('join.quiz.name')" :placeholder="t('join.quiz.name')" @keyup.enter="setName" />
          <button class="join-btn" :disabled="!nickname.trim()" @click="setName">{{ t('join.buzz.join') }}</button>
        </template>
        <template v-else-if="poll.place">
          <div class="join-place" aria-hidden="true">{{ poll.place }}</div>
          <h1 role="status">{{ t('join.buzz.youWere', { place: ordinal(poll.place) }) }}</h1>
          <p class="join-sub">{{ t('join.buzz.wait') }}</p>
        </template>
        <template v-else-if="!poll.open">
          <h1>{{ poll.name }}</h1>
          <p class="join-sub" role="status">{{ t('join.buzz.off') }}</p>
        </template>
        <template v-else>
          <p class="join-sub">{{ t('join.buzz.ready', { name: poll.name }) }}</p>
          <button class="join-buzz" @click="buzzIn">{{ t('join.buzz.buzz') }}</button>
        </template>
        <p v-if="error" class="join-error" role="alert">{{ error }}</p>
      </template>

      <!-- the poll ended -->
      <template v-else>
        <h1>{{ poll && poll.kind === 'quiz' ? t(discussion ? 'join.quiz.discussed' : 'join.quiz.ended') : poll && poll.kind === 'buzz' ? t('join.buzz.ended') : t('join.ended') }}</h1>
        <button class="join-btn" @click="leave">{{ poll && poll.kind === 'quiz' ? t('join.quiz.another') : t('join.another') }}</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.join { min-height: 100vh; min-height: 100dvh; display: grid; grid-template-columns: minmax(0, 420px); justify-content: center; align-items: center; padding: 20px 16px; background: radial-gradient(circle at 50% 0%, var(--lavender), transparent 60%), var(--bg); }
.join-card { width: 100%; max-width: 420px; background: var(--surface); border: 1px solid var(--line); border-radius: 22px; box-shadow: var(--shadow-lg); padding: 30px 28px; display: flex; flex-direction: column; gap: 16px; }
.join-brand { display: flex; align-items: center; gap: 9px; font-family: var(--font-head); font-weight: 700; font-size: 15px; color: var(--ink); }
.join-card h1 { font-family: var(--font-head); font-size: 22px; font-weight: 700; letter-spacing: -.02em; }
.join-sub { font-size: 13.5px; color: var(--muted); }
.join-code { width: 100%; min-width: 0; font-size: 32px; font-weight: 700; text-align: center; letter-spacing: .15em; padding: 12px; border: 2px solid var(--line); border-radius: 14px; outline: none; font-variant-numeric: tabular-nums; }
.join-code:focus { border-color: var(--signal); }
.join-error { font-size: 12.5px; color: #B42318; }
.join-btn { background: var(--signal); color: #fff; font-family: var(--font-head); font-weight: 600; font-size: 15px; padding: 13px; border-radius: 13px; transition: background .15s; }
.join-btn:hover { background: var(--signal-ink); }
.join-btn:disabled { opacity: .5; cursor: default; }
.join-options { display: flex; flex-direction: column; gap: 10px; }
.join-option { border: 1.5px solid var(--line); background: var(--surface); border-radius: 14px; padding: 15px; font-size: 15.5px; font-weight: 600; transition: border-color .15s, background .15s; }
.join-option:hover { border-color: var(--signal); background: var(--lavender); }
.join-option:disabled { opacity: .55; }
.join-answer { width: 100%; min-width: 0; font: 500 16px/1.4 var(--font); padding: 12px; border: 1.5px solid var(--line); border-radius: 14px; resize: vertical; outline: none; }
.join-answer:focus { border-color: var(--signal); }
.join-option.chosen { border-color: var(--signal); background: var(--lavender); }
.join-name { width: 100%; min-width: 0; font-size: 20px; font-weight: 700; text-align: center; padding: 12px; border: 2px solid var(--line); border-radius: 14px; outline: none; }
.join-name:focus { border-color: var(--signal); }
.join-quiz { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.join-quiz-opt { min-height: 96px; border-radius: 16px; color: #fff; font: 800 17px/1.2 var(--font-head); padding: 10px; display: flex; align-items: center; justify-content: center; gap: 6px; text-align: center; }
.discussion .join-quiz-opt { color: var(--ink); background: var(--surface); border: 2px solid var(--line-strong); overflow-wrap: anywhere; min-width: 0; }
.discussion .join-quiz-opt[aria-pressed="true"] { background: var(--signal-soft); border-color: var(--signal); }
.join-feedback { font-weight: 700; color: var(--signal-ink); }
.join-distribution { list-style: none; padding: 0; }
.join-distribution li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
.join-distribution li span:last-child { flex: none; color: var(--muted); }
.join-locked { font: 700 18px var(--font-head); color: var(--signal-ink); text-align: center; padding: 16px; border-radius: 14px; background: var(--lavender); }
.join-result { width: 64px; height: 64px; border-radius: 50%; background: #FBE9EC; color: #B0263B; display: grid; place-items: center; font-size: 32px; font-weight: 800; margin: 0 auto; }
.join-result.right { background: var(--mint); color: #0F6A3C; }
.join-score { font: 700 16px var(--font-head); text-align: center; }
.join-podium { list-style: none; display: flex; flex-direction: column; gap: 6px; font: 600 16px var(--font); }
.join-buzz { width: min(70vw, 260px); aspect-ratio: 1; margin: 6px auto; border-radius: 50%; background: #D93025; color: #fff; font: 800 38px/1 var(--font-head); box-shadow: inset 0 -10px rgba(0, 0, 0, .25), 0 10px 26px rgba(217, 48, 37, .35); transition: transform .08s; touch-action: manipulation; }
.join-buzz:active { transform: scale(.95); }
.join-place { width: 88px; height: 88px; border-radius: 50%; background: var(--signal); color: #fff; display: grid; place-items: center; font: 800 44px/1 var(--font-head); margin: 0 auto; }
.join-check { width: 56px; height: 56px; border-radius: 50%; background: var(--mint); color: #0F6A3C; display: grid; place-items: center; font-size: 28px; margin: 0 auto; }
</style>
