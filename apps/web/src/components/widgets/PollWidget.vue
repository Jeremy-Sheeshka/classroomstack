<script setup>
// Poll on the board: ask a question, students vote by coming up and tapping (or by show of hands
// while the teacher taps). Signed in to a Classroom Stack server (Pro or self-hosted), students can
// also vote from their own devices: the poll gets a 6-digit code to enter at <this site>/join.
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import QRCode from 'qrcode';
import { joinUrl as joinAddress } from '../../kit/joinUrl.js';
import { saveWidgetData } from '../../data/widgetData.js';
import { account, api, allows, startCheckout } from '../../data/account.js';
import { toast } from '../../data/status.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });

const question = ref('');
const options = ref(['', '']);
const votes = ref({});
const showResults = ref(true);
const editMode = ref(false);

// Live voting from students' devices: the room's code, its counts (fetched every 1.5 seconds) and
// whether voting is open. The code is kept with the widget, so a reload carries on.
const room = ref(null); // { code, counts, open, voters }
const roomCode = ref('');
const qr = ref(null);
const canGoLive = computed(() => account.status === 'signed-in' && !account.offline);
const joinUrl = computed(() => joinAddress());
let poller = null;

onMounted(() => {
  const d = props.widget.data || {};
  question.value = d.question || '';
  options.value = Array.isArray(d.options) && d.options.length ? d.options.slice() : ['', ''];
  votes.value = d.votes && typeof d.votes === 'object' ? { ...d.votes } : {};
  showResults.value = d.showResults !== false;
  editMode.value = !d.question;
  roomCode.value = typeof d.room === 'string' ? d.room : '';
  if (roomCode.value) follow();
});
onUnmounted(() => clearInterval(poller));

async function refresh() {
  try {
    room.value = await api('GET', '/rooms/' + roomCode.value);
  } catch (e) {
    if (e && e.code === 'room_ended') { clearInterval(poller); room.value = null; roomCode.value = ''; persist(); }
  }
}
function follow() {
  clearInterval(poller);
  refresh();
  poller = setInterval(refresh, 1500);
  nextTick(drawQr);
}
async function drawQr() {
  await nextTick();
  if (qr.value && roomCode.value) QRCode.toCanvas(qr.value, `${joinUrl.value}?code=${roomCode.value}`, { margin: 1, width: 160 }).catch(() => {});
}
async function goLive() {
  if (!allows('livePolls')) {
    toast(t('widgets.poll.needsPro'), { actionLabel: t('account.getPro'), action: () => startCheckout('month') });
    return;
  }
  try {
    room.value = await api('POST', '/rooms', { kind: 'poll', widgetId: props.widget.id, question: question.value.trim(), options: live.value.map((o) => o.text.trim()) });
    roomCode.value = room.value.code;
    persist();
    follow();
  } catch (e) { liveError.value = (e && e.message) || ''; }
}
async function setOpen(open) { try { room.value = await api('PATCH', '/rooms/' + roomCode.value, { open }); } catch { /* the next refresh shows the truth */ } }
async function endLive() {
  clearInterval(poller);
  try { await api('DELETE', '/rooms/' + roomCode.value); } catch { /* it ends on its own after two hours */ }
  room.value = null;
  roomCode.value = '';
  persist();
}
const liveError = ref('');

const live = computed(() => options.value.map((text, i) => ({ i, text })).filter((o) => o.text.trim()));
// in a live poll the counts come from students' devices; otherwise from taps on the board
const countOf = (o, k) => (roomCode.value ? (room.value && room.value.counts[k]) || 0 : votes.value[o.i] || 0);
const total = computed(() => live.value.reduce((n, o, k) => n + countOf(o, k), 0));
const results = computed(() => live.value.map((o, k) => {
  const count = countOf(o, k);
  return { ...o, count, pct: total.value ? Math.round((count / total.value) * 100) : 0 };
}));

function persist() {
  saveWidgetData(props.widget, { question: question.value, options: options.value.slice(), votes: { ...votes.value }, showResults: showResults.value, room: roomCode.value || null });
}
function start() {
  if (!question.value.trim() || live.value.length < 2) return;
  editMode.value = false;
  persist();
  if (roomCode.value) api('PATCH', '/rooms/' + roomCode.value, { question: question.value.trim(), options: live.value.map((o) => o.text.trim()) }).then((r) => { room.value = r; }, () => {});
}
function vote(i, delta = 1) {
  if (roomCode.value) return; // a live poll counts students' devices
  votes.value = { ...votes.value, [i]: Math.max(0, (votes.value[i] || 0) + delta) };
  persist();
}
function reset() { votes.value = {}; persist(); }
function toggleResults() { showResults.value = !showResults.value; persist(); }
// Quick starts: "Question | choice | choice" (a quick check of understanding, yes or no, agree or not)
const PRESETS = tl('widgets.poll.presets');
function usePreset(p) {
  const [q, ...opts] = p.split('|').map((x) => x.trim());
  question.value = q;
  options.value = opts;
}
function addOption() { if (options.value.length < 8) options.value.push(''); }
function removeOption(i) { if (options.value.length > 2) options.value.splice(i, 1); }
</script>

<template>
  <div class="poll-widget">
    <template v-if="editMode">
      <input class="pw-input" v-model="question" :placeholder="t('widgets.poll.question')" :aria-label="t('widgets.poll.questionLabel')" />
      <div v-for="(o, i) in options" :key="i" class="pw-opt">
        <input v-model="options[i]" :placeholder="t('widgets.poll.choice', { n: i + 1 })" :aria-label="t('widgets.poll.choice', { n: i + 1 })" />
        <button class="pw-x" :aria-label="t('widgets.poll.remove', { n: i + 1 })" :disabled="options.length <= 2" @click="removeOption(i)">×</button>
      </div>
      <button v-if="options.length < 8" class="pw-link" @click="addOption">{{ t('widgets.poll.add') }}</button>
      <div class="pw-presets">
        <span class="pw-meta">{{ t('widgets.poll.presetsLabel') }}</span>
        <button v-for="p in PRESETS" :key="p" class="pw-btn" @click="usePreset(p)">{{ p.split('|')[0].trim() }}</button>
      </div>
      <div class="pw-actions">
        <button class="pw-btn primary" :disabled="!question.trim() || live.length < 2" @click="start">{{ t('widgets.poll.start') }}</button>
      </div>
    </template>
    <template v-else>
      <div class="pw-q">{{ question }}</div>
      <div class="poll-bars">
        <button v-for="b in results" :key="b.i" class="pw-row" :aria-label="t('widgets.poll.voteFor', { choice: b.text })" @click="vote(b.i)" @contextmenu.prevent="vote(b.i, -1)">
          <span class="pw-opt-text">{{ b.text }}</span>
          <span class="poll-bar"><span :style="{ width: (showResults ? b.pct : 0) + '%' }"></span></span>
          <span class="pw-count">{{ showResults ? b.count : '•' }}</span>
        </button>
      </div>
      <div v-if="roomCode" class="pw-live">
        <canvas ref="qr" class="pw-qr" role="img" :aria-label="t('widgets.poll.qr')"></canvas>
        <div class="pw-join">
          <span>{{ t('widgets.poll.goTo') }} <strong>{{ joinUrl.replace(/^https?:\/\//, '') }}</strong></span>
          <span class="pw-code" :aria-label="t('widgets.poll.codeIs', { code: roomCode.split('').join(' ') })">{{ roomCode }}</span>
          <span class="pw-meta" aria-live="polite">{{ room && !room.open ? t('widgets.poll.closed') : t('widgets.poll.devices', { n: room ? room.voters : 0 }) }}</span>
        </div>
      </div>
      <div v-else class="pw-meta">{{ t('widgets.poll.votes', { n: total }) }} · {{ t('widgets.poll.tapToVote') }}</div>
      <p v-if="liveError" class="pw-meta" role="alert">{{ liveError }}</p>
      <div class="pw-actions">
        <button class="pw-btn" @click="editMode = true">{{ t('widgets.common.edit') }}</button>
        <button class="pw-btn" @click="toggleResults">{{ showResults ? t('widgets.poll.hide') : t('widgets.poll.show') }}</button>
        <template v-if="roomCode">
          <button class="pw-btn" @click="setOpen(!(room && room.open))">{{ room && !room.open ? t('widgets.poll.reopen') : t('widgets.poll.close') }}</button>
          <button class="pw-btn" @click="endLive">{{ t('widgets.poll.endLive') }}</button>
        </template>
        <template v-else>
          <button class="pw-btn" :disabled="!total" @click="reset">{{ t('widgets.common.reset') }}</button>
          <button v-if="canGoLive" class="pw-btn primary" @click="goLive">📱 {{ t('widgets.poll.goLive') }}<span v-if="!allows('livePolls')" class="pw-pro">Pro</span></button>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
.poll-widget { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.6cqmin; overflow: auto; padding: 3cqmin; }
.pw-q { font: 800 clamp(13px, 6.5cqmin, 48px)/1.15 var(--font-head); }
.pw-input { width: 100%; border: 1px solid var(--line-strong); border-radius: .5em; padding: .45em .6em; font-size: clamp(12px, 5cqmin, 28px); }
.pw-opt { display: flex; gap: 5px; align-items: center; }
.pw-opt input { flex: 1; border: 1px solid var(--line-strong); border-radius: .5em; padding: .4em .6em; font-size: clamp(11px, 4.4cqmin, 24px); }
.pw-x { width: 2em; height: 2em; border-radius: .4em; background: var(--cloud); color: var(--muted); font-size: clamp(11px, 4cqmin, 22px); }
.pw-x:disabled { opacity: .4; }
.pw-link { align-self: flex-start; font-size: clamp(11px, 4cqmin, 22px); font-weight: 600; color: var(--signal); }
.poll-bars { display: flex; flex-direction: column; gap: 6px; }
.pw-row { display: flex; align-items: center; gap: 2cqmin; width: 100%; padding: 1.4cqmin 2cqmin; border-radius: 2cqmin; border: 1px solid var(--line); background: var(--surface); text-align: left; min-height: max(36px, 11cqh); }
.pw-row:hover { border-color: var(--signal); }
.pw-row:active { transform: scale(.99); }
.pw-opt-text { font-size: clamp(11px, 4.6cqmin, 30px); font-weight: 700; width: 34%; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.poll-bar { flex: 1; height: max(10px, 4cqmin); border-radius: 99px; background: var(--cloud); overflow: hidden; }
.poll-bar span { display: block; height: 100%; background: var(--signal); border-radius: 6px; transition: width .3s; }
.pw-count { font-size: clamp(12px, 5cqmin, 32px); min-width: 1.6em; text-align: right; font-weight: 800; font-variant-numeric: tabular-nums; }
.pw-meta { font-size: clamp(10px, 3.6cqmin, 20px); color: var(--muted); }
.pw-actions { display: flex; gap: 6px; margin-top: auto; flex-wrap: wrap; }
.pw-presets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.pw-presets .pw-btn { font-size: clamp(10px, 3.6cqmin, 20px); }
.pw-live { display: flex; align-items: center; gap: 3cqmin; }
.pw-qr { width: min(26cqmin, 160px) !important; height: auto !important; border-radius: 6px; }
.pw-join { display: flex; flex-direction: column; gap: .2em; font-size: clamp(11px, 4cqmin, 24px); }
.pw-pro { margin-left: .4em; font-size: .75em; font-weight: 800; padding: .05em .4em; border-radius: 99px; background: #fff; color: var(--signal-ink); }
.pw-code { font: 800 clamp(20px, 11cqmin, 80px)/1 var(--font-head); letter-spacing: .08em; font-variant-numeric: tabular-nums; color: var(--ink); }
.pw-btn { border: 1px solid var(--line-strong); border-radius: .6em; padding: .45em .8em; font-size: clamp(11px, 4.4cqmin, 24px); font-weight: 600; background: var(--surface); }
.pw-btn:disabled { opacity: .45; }
.pw-btn.primary { background: var(--signal); color: #fff; border-color: var(--signal); }
@media (prefers-reduced-motion: reduce) { .poll-bar span { transition: none; } }
</style>
