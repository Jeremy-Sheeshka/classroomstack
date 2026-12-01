<script setup>
// Class quiz game: the teacher's questions on the board, answered from students' own devices with a
// nickname (no accounts). Each question is timed; a right answer scores more the quicker it comes;
// the answer, the counts and the top five come after each question, and a podium at the end. Needs a
// Classroom Stack server (Pro, a school's own, or the classroom network mode on the teacher's laptop).
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { account, api, allows, startCheckout } from '../../data/account.js';
import { toast } from '../../data/status.js';
import { parseQuiz } from '../../kit/data/quizgame.js';
import { playSound } from '../../kit/audio.js';
import JoinPanel from './parts/JoinPanel.vue';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { lines: tl('widgets.quizGame.starter'), seconds: 20, room: '' });
const canGoLive = computed(() => account.status === 'signed-in' && !account.offline);
const questions = computed(() => parseQuiz(s.lines, s.seconds, s.lines.length + 7));

// ---- the room: the board asks every second while a game is on
const room = ref(null); // { code, quiz: { phase, index, total, startedAt, now, players, question, counts, answered } }
const error = ref('');
const skew = ref(0); // the server's clock minus this one's, for the countdown
let poller = null;
async function refresh() {
  try {
    const r = await api('GET', '/rooms/' + s.room);
    skew.value = r.quiz.now - Date.now();
    room.value = r;
  } catch (e) { if (e && e.code === 'room_ended') { stopPolling(); room.value = null; s.room = ''; } }
}
function stopPolling() { clearInterval(poller); poller = null; }
function follow() { stopPolling(); refresh(); poller = setInterval(refresh, 1000); }
onMounted(() => { if (s.room) follow(); });
onUnmounted(stopPolling);
async function open() {
  error.value = '';
  if (!allows('livePolls')) {
    toast(t('widgets.quizGame.needsPro'), { actionLabel: t('account.getPro'), action: () => startCheckout('month') });
    return;
  }
  try {
    room.value = await api('POST', '/rooms', { kind: 'quiz', widgetId: props.widget.id, questions: questions.value });
    s.room = room.value.code;
    follow();
  } catch (e) { error.value = (e && e.message) || ''; }
}
async function stepTo(to) {
  try { room.value = await api('PATCH', '/rooms/' + s.room, { quiz: to }); } catch { /* the next refresh shows where the game is */ }
}
async function endGame() {
  stopPolling();
  try { await api('DELETE', '/rooms/' + s.room); } catch { /* it ends by itself after two hours */ }
  room.value = null;
  s.room = '';
}

// ---- the game on the board
const quiz = computed(() => (room.value && room.value.quiz) || null);
const now = ref(Date.now());
const tick = setInterval(() => { now.value = Date.now(); }, 250);
onUnmounted(() => clearInterval(tick));
const left = computed(() => {
  const q = quiz.value;
  if (!q || q.phase !== 'question' || !q.question) return 0;
  return Math.max(0, q.startedAt + q.question.seconds * 1000 - (now.value + skew.value));
});
// time's up, or everyone has answered: the answer shows by itself
watch(() => quiz.value && quiz.value.phase === 'question' && (left.value <= 0 || (quiz.value.players.length > 0 && quiz.value.answered >= quiz.value.players.length)), (done) => {
  if (done) { playSound('chime', { volume: 0.6 }); stepTo('reveal'); }
});
const SHAPES = ['▲', '◆', '●', '■'];
const COLOURS = ['#E23B2E', '#2B5CE6', '#E0A106', '#12A05A'];
const top5 = computed(() => (quiz.value ? quiz.value.players.slice(0, 5) : []));
const podium = computed(() => (quiz.value ? quiz.value.players.slice(0, 3) : []));

// ---- writing the questions
const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.lines.join('\n'); editing.value = true; }
function save() { s.lines = draft.value.split('\n').map((x) => x.trim()).filter(Boolean); editing.value = false; }
</script>

<template>
  <div class="qg">
    <template v-if="!s.room">
      <template v-if="editing">
        <div class="w-label">{{ t('widgets.quizGame.write') }}</div>
        <p class="w-muted">{{ t('widgets.quizGame.writeHelp') }}</p>
        <textarea v-model="draft" class="w-input qs" :aria-label="t('widgets.quizGame.write')"></textarea>
        <div class="w-row">
          <label class="w-muted">{{ t('widgets.quizGame.seconds') }} <select v-model.number="s.seconds" class="w-input"><option v-for="n in [10, 15, 20, 30, 45, 60]" :key="n" :value="n">{{ n }}</option></select></label>
          <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
          <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
        </div>
      </template>
      <template v-else>
        <div class="title">🏁 {{ t('widgets.quizGame.title') }}</div>
        <p class="w-muted">{{ t('widgets.quizGame.count', { n: questions.length }) }}</p>
        <ol class="preview">
          <li v-for="(q, i) in questions.slice(0, 4)" :key="i">{{ q.q }}</li>
          <li v-if="questions.length > 4" class="w-muted">…</li>
        </ol>
        <div class="w-row">
          <button v-if="canGoLive" class="w-btn primary" :disabled="!questions.length" @click="open">📱 {{ t('widgets.quizGame.start') }}<span v-if="!allows('livePolls')" class="pro">Pro</span></button>
          <button class="w-btn" @click="edit">{{ t('widgets.quizGame.edit') }}</button>
        </div>
        <p v-if="!canGoLive" class="w-muted need">{{ t('widgets.quizGame.needsServer') }}</p>
        <p v-if="error" class="w-muted err" role="alert">{{ error }}</p>
      </template>
    </template>

    <template v-else-if="quiz">
      <template v-if="quiz.phase === 'lobby'">
        <div class="lobby">
          <JoinPanel :code="s.room" :status="t('widgets.quizGame.joined', { n: quiz.players.length })" />
          <div class="names" aria-live="polite">
            <span v-for="p in quiz.players" :key="p.name" class="name">{{ p.name }}</span>
            <span v-if="!quiz.players.length" class="w-muted">{{ t('widgets.quizGame.waiting') }}</span>
          </div>
        </div>
        <div class="w-row">
          <button class="w-btn primary" :disabled="!quiz.players.length" @click="stepTo('start')">▶ {{ t('widgets.quizGame.go') }}</button>
          <button class="w-btn" @click="endGame">{{ t('widgets.quizGame.end') }}</button>
        </div>
      </template>

      <template v-else-if="quiz.phase === 'question' || quiz.phase === 'reveal'">
        <div class="q-head">
          <span class="w-muted">{{ t('widgets.quizGame.of', { n: quiz.index + 1, total: quiz.total }) }}</span>
          <span v-if="quiz.phase === 'question'" class="clock" role="timer">{{ Math.ceil(left / 1000) }}</span>
          <span class="w-muted">{{ t('widgets.quizGame.answered', { n: quiz.answered, total: quiz.players.length }) }}</span>
        </div>
        <div class="q">{{ quiz.question.q }}</div>
        <div class="opts">
          <div v-for="(o, i) in quiz.question.options" :key="i" class="opt" :class="{ right: quiz.phase === 'reveal' && quiz.question.answer === i, faded: quiz.phase === 'reveal' && quiz.question.answer !== i }" :style="{ background: COLOURS[i] }">
            <span class="shape" aria-hidden="true">{{ SHAPES[i] }}</span>
            <span class="o-text">{{ o }}</span>
            <span v-if="quiz.phase === 'reveal'" class="o-count">{{ quiz.counts[i] }}</span>
          </div>
        </div>
        <template v-if="quiz.phase === 'reveal'">
          <ol class="board" :aria-label="t('widgets.quizGame.leaders')">
            <li v-for="(p, i) in top5" :key="p.name"><span>{{ i + 1 }}. {{ p.name }}</span><strong>{{ p.score }}</strong></li>
          </ol>
          <div class="w-row"><button class="w-btn primary" @click="stepTo('next')">{{ quiz.index + 1 < quiz.total ? t('widgets.quizGame.next') : t('widgets.quizGame.winners') }} ›</button></div>
        </template>
        <div v-else class="w-row"><button class="w-btn" @click="stepTo('reveal')">{{ t('widgets.quizGame.showAnswer') }}</button></div>
      </template>

      <template v-else>
        <div class="title">🏆 {{ t('widgets.quizGame.podium') }}</div>
        <ol class="podium">
          <li v-for="(p, i) in podium" :key="p.name" :class="'place' + (i + 1)"><span class="medal">{{ ['🥇', '🥈', '🥉'][i] }}</span><span class="pn">{{ p.name }}</span><strong>{{ p.score }}</strong></li>
        </ol>
        <div class="w-row">
          <button class="w-btn primary" @click="stepTo('restart')">↻ {{ t('widgets.quizGame.again') }}</button>
          <button class="w-btn" @click="endGame">{{ t('widgets.quizGame.end') }}</button>
        </div>
      </template>
    </template>
    <div v-else class="w-muted">…</div>
  </div>
</template>

<style scoped>
.qg { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3.5cqmin; }
.title { font: 800 clamp(14px, 7cqmin, 48px)/1.1 var(--font-head); }
.preview { flex: 1; min-height: 0; overflow: auto; padding-left: 1.4em; font-size: clamp(11px, 4cqmin, 24px); display: flex; flex-direction: column; gap: .3em; }
.qs { flex: 1; min-height: 6em; resize: none; }
.need, .err { font-size: clamp(10px, 3.4cqmin, 18px); }
.err { color: var(--red-ink); }
.pro { margin-left: .4em; font-size: .7em; padding: .1em .4em; border-radius: 999px; background: rgba(255,255,255,.3); }
.lobby { flex: 1; min-height: 0; display: flex; gap: 3cqmin; align-items: flex-start; }
.names { flex: 1; display: flex; flex-wrap: wrap; gap: 1cqmin; align-content: flex-start; overflow: auto; max-height: 100%; }
.name { font: 700 clamp(11px, 4.2cqmin, 26px)/1 var(--font); padding: .4em .7em; border-radius: 999px; background: var(--signal-soft); color: var(--signal-ink); }
.q-head { display: flex; align-items: center; justify-content: space-between; gap: 2cqmin; }
.clock { font: 800 clamp(16px, 9cqmin, 64px)/1 var(--font-head); color: var(--signal-ink); font-variant-numeric: tabular-nums; }
.q { font: 800 clamp(14px, 7cqmin, 52px)/1.15 var(--font-head); text-align: center; }
.opts { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1.5cqmin; }
.opt { display: flex; align-items: center; gap: .6em; padding: 0 1em; border-radius: 2cqmin; color: #fff; font: 800 clamp(12px, 5cqmin, 36px)/1.1 var(--font-head); transition: opacity .3s, transform .3s; }
.opt.right { box-shadow: 0 0 0 5px var(--ink); transform: scale(1.02); }
.opt.faded { opacity: .35; }
.shape { font-size: 1.1em; }
.o-text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.o-count { font-size: .9em; background: rgba(0,0,0,.2); border-radius: 999px; padding: .1em .5em; }
.board { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: .3em 1.8em; font-size: clamp(11px, 4cqmin, 24px); }
.board li { display: flex; gap: .45em; min-width: 0; max-width: 100%; }
.board li span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.podium { flex: 1; list-style: none; display: flex; align-items: flex-end; justify-content: center; gap: 3cqmin; }
.podium li { display: flex; flex-direction: column; align-items: center; gap: .3em; padding: 1em; border-radius: 2cqmin 2cqmin 0 0; background: var(--cloud); min-width: 22%; font-size: clamp(11px, 4.4cqmin, 28px); }
.podium .place1 { order: 2; min-height: 70%; background: var(--yellow-soft); }
.podium .place2 { order: 1; min-height: 52%; }
.podium .place3 { order: 3; min-height: 40%; }
.medal { font-size: 2em; }
.pn { font-weight: 800; }
</style>
