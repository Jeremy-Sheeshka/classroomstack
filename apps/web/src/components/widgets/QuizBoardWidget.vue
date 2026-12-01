<script setup>
// Quiz board: a game-show board of the teacher's own questions. Pick a category and points, show the
// question, reveal the answer, then give the points to a team (or nobody). Scores can be fixed by hand.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { parseRows } from '@classroomstack/core';
import { parseQuiz, quizTextFromRows } from '../../kit/data/quiz.js';
import { pickFile } from '../../data/ui.js';
import { fileBytes } from '../../data/library.js';
import { reportError } from '../../data/status.js';
import { celebrate } from '../../kit/celebrate.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { text: t('widgets.quiz.sample'), teams: 3, names: ['', '', '', '', '', ''], scores: [0, 0, 0, 0, 0, 0], used: [], open: '', shown: false });
const root = ref(null);
const cats = computed(() => parseQuiz(s.text));
const rows = computed(() => Math.max(0, ...cats.value.map((c) => c.tiles.length)));
const byId = computed(() => new Map(cats.value.flatMap((c) => c.tiles.map((q) => [q.id, { ...q, cat: c.name }]))));
const current = computed(() => byId.value.get(s.open) || null);
const allUsed = computed(() => byId.value.size > 0 && [...byId.value.keys()].every((id) => s.used.includes(id)));
const teamName = (i) => s.names[i] || t('widgets.quiz.team', { n: i + 1 });
const result = computed(() => {
  if (!allUsed.value) return '';
  const scores = s.scores.slice(0, s.teams), best = Math.max(...scores);
  return scores.filter((x) => x === best).length > 1 ? t('widgets.quiz.tie') : t('widgets.quiz.winner', { team: teamName(scores.indexOf(best)) });
});

function open(q) { if (!s.used.includes(q.id)) Object.assign(s, { open: q.id, shown: false }); }
function award(team) {
  const q = current.value;
  if (!q) return;
  if (team !== null) {
    const scores = s.scores.slice();
    scores[team] += q.points;
    s.scores = scores;
    playSound('chime', { volume: 0.5 });
  }
  Object.assign(s, { used: [...s.used, q.id], open: '', shown: false });
  if (allUsed.value) celebrate(root.value);
}
function setScore(i, v) { const scores = s.scores.slice(); scores[i] = Math.round(Number(v) || 0); s.scores = scores; }
function setName(i, v) { const names = s.names.slice(); names[i] = v.slice(0, 30); s.names = names; }
function newGame() {
  if ((s.used.length || s.scores.some(Boolean)) && !window.confirm(t('widgets.quiz.confirmReset'))) return;
  Object.assign(s, { used: [], scores: [0, 0, 0, 0, 0, 0], open: '', shown: false });
}
const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.text; editing.value = true; }
function save() { Object.assign(s, { text: draft.value, used: [], open: '', shown: false }); editing.value = false; }
// A .csv or .txt from the Library (or this computer) fills the editor, ready to check and save.
async function importFile() {
  const doc = await pickFile({ kinds: ['document'], exts: ['csv', 'txt'], title: t('widgets.quiz.importTitle') });
  if (!doc) return;
  try {
    const text = new TextDecoder().decode(await fileBytes(doc));
    draft.value = /\.csv$/i.test(doc.name) ? quizTextFromRows(parseRows(text, doc.name)) : text;
  } catch (e) { reportError(e); }
}
</script>

<template>
  <div ref="root" class="qb">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.quiz.questionsLabel')" :placeholder="t('widgets.quiz.questionsLabel')"></textarea>
      <div class="w-row">
        <button class="w-btn" @click="importFile">{{ t('widgets.quiz.importFile') }}</button>
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.quiz.saveQuestions') }}</button>
      </div>
    </template>
    <template v-else>
      <div v-if="current" class="question">
        <div class="q-head">{{ current.cat }} · {{ current.points }}</div>
        <div class="q-text">{{ current.question }}</div>
        <div v-if="s.shown" class="q-answer" aria-live="polite">{{ current.answer || '—' }}</div>
        <button v-else class="w-btn primary big" @click="s.shown = true">{{ t('widgets.quiz.showAnswer') }}</button>
        <div class="awards">
          <button v-for="n in s.teams" :key="n" class="w-btn award" @click="award(n - 1)">{{ t('widgets.quiz.award', { pts: current.points, team: teamName(n - 1) }) }}</button>
          <button class="w-btn" @click="award(null)">{{ t('widgets.quiz.nobody') }}</button>
          <button class="w-btn ghost" @click="s.open = ''">{{ t('widgets.quiz.back') }}</button>
        </div>
      </div>
      <template v-else>
        <div v-if="!cats.length" class="w-muted empty">{{ t('widgets.quiz.empty') }}</div>
        <div v-else class="board" :style="{ gridTemplateColumns: `repeat(${cats.length}, 1fr)`, gridTemplateRows: `auto repeat(${rows}, 1fr)` }">
          <div v-for="c in cats" :key="'h' + c.name" class="cat">{{ c.name }}</div>
          <template v-for="r in rows" :key="r">
            <template v-for="c in cats" :key="c.name + r">
              <button v-if="c.tiles[r - 1]" class="tile" :class="{ used: s.used.includes(c.tiles[r - 1].id) }" :disabled="s.used.includes(c.tiles[r - 1].id)"
                :aria-label="t('widgets.quiz.tile', { cat: c.name, pts: c.tiles[r - 1].points }) + (s.used.includes(c.tiles[r - 1].id) ? ' (' + t('widgets.quiz.used') + ')' : '')" @click="open(c.tiles[r - 1])">
                {{ s.used.includes(c.tiles[r - 1].id) ? '' : c.tiles[r - 1].points }}
              </button>
              <span v-else class="tile none" aria-hidden="true"></span>
            </template>
          </template>
        </div>
        <div v-if="result" class="result" aria-live="polite">{{ result }}</div>
      </template>
      <div class="scores">
        <label v-for="n in s.teams" :key="n" class="score">
          <input v-keep-typing class="name" :value="s.names[n - 1]" :placeholder="t('widgets.quiz.team', { n })" :aria-label="t('widgets.quiz.teamName', { n })" @change="setName(n - 1, $event.target.value)" />
          <input v-keep-typing class="pts" type="number" step="100" :value="s.scores[n - 1]" :aria-label="t('widgets.quiz.teamScore', { team: teamName(n - 1) })" @change="setScore(n - 1, $event.target.value)" />
        </label>
      </div>
      <div class="bar">
        <label class="field">{{ t('widgets.quiz.teams') }}
          <select v-model.number="s.teams" class="w-input" :aria-label="t('widgets.quiz.teams')"><option v-for="n in [2, 3, 4, 5, 6]" :key="n" :value="n">{{ n }}</option></select>
        </label>
        <button class="w-btn" @click="newGame">{{ t('widgets.quiz.reset') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.quiz.editQuestions') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.qb { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.board { flex: 1; min-height: 0; display: grid; gap: .8cqmin; }
.cat { display: grid; place-items: center; padding: .4em .3em; border-radius: .8cqmin; background: #1F2A55; color: #fff; text-align: center; font: 800 clamp(9px, 2.8cqmin, 20px)/1.15 var(--font-head); text-transform: uppercase; letter-spacing: .03em; overflow-wrap: anywhere; }
.tile { border: none; border-radius: .8cqmin; background: #2B5CE6; color: #FFE58A; font: 800 clamp(12px, 5cqmin, 44px)/1 var(--font-head); padding: 0; min-height: 0; }
.tile:hover:not(:disabled) { background: #1F45B4; }
.tile.used { background: var(--cloud); cursor: default; }
.tile.none { background: transparent; }
.question { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; padding: 2cqmin; border-radius: 1.4cqmin; background: #1F2A55; color: #fff; text-align: center; }
.q-head { font: 800 clamp(10px, 3cqmin, 20px)/1 var(--font-head); color: #FFE58A; text-transform: uppercase; letter-spacing: .05em; }
.q-text { font: 800 clamp(14px, 6.4cqmin, 56px)/1.2 var(--font-head); max-width: 95%; overflow-wrap: anywhere; }
.q-answer { font: 800 clamp(13px, 5.4cqmin, 46px)/1.2 var(--font-head); color: #8EF0B8; }
.big { font-size: clamp(11px, 3.6cqmin, 22px); }
.awards { display: flex; flex-wrap: wrap; justify-content: center; gap: 1cqmin; }
.awards .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.award { background: #FFE58A; border-color: #FFE58A; color: #131722; }
.ghost { background: transparent; color: #fff; border-color: rgba(255, 255, 255, .5); }
.result { flex: none; text-align: center; font: 800 clamp(12px, 4.4cqmin, 28px)/1.2 var(--font-head); color: var(--green-ink); }
.scores { flex: none; display: flex; flex-wrap: wrap; gap: 1cqmin; justify-content: center; }
.score { display: flex; align-items: center; gap: .3em; padding: .2em .3em .2em .6em; border-radius: 999px; background: var(--cloud); }
.score input { border: none; background: none; font: 700 clamp(10px, 3.2cqmin, 19px)/1.2 var(--font); color: var(--ink); }
.score .name { width: 6.5em; }
.score .pts { width: 4.2em; font-weight: 800; text-align: right; }
.bar { flex: none; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1cqmin; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.8cqmin, 16px)/1 var(--font); color: var(--muted); }
.empty { flex: 1; display: grid; place-items: center; text-align: center; }
.edit { flex: 1; min-height: 0; resize: none; font-size: 14px; }
</style>
