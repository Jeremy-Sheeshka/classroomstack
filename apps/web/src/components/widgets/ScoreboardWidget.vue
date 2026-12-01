<script setup>
// Scoreboard: two to six teams. Tap a score to add points; use − to take one away.
import { useWidgetState } from '../../kit/widgetState.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#2B5CE6', '#E4552E', '#12A05A', '#8A3FE0', '#E0A106', '#E13A8A'];
const teamN = (n) => t('widgets.scoreboard.team', { n });
const s = useWidgetState(props, { teams: [{ name: teamN(1), score: 0 }, { name: teamN(2), score: 0 }], step: 1, goal: null });

function add(i, d) {
  const teams = s.teams.map((x) => ({ ...x }));
  teams[i].score = Math.max(-999, teams[i].score + d * s.step);
  s.teams = teams;
  if (d > 0) playSound('pop', { volume: 0.6 });
}
function addTeam() { if (s.teams.length < 6) s.teams = [...s.teams, { name: teamN(s.teams.length + 1), score: 0 }]; }
function removeTeam() { if (s.teams.length > 2) s.teams = s.teams.slice(0, -1); }
function resetScores() { s.teams = s.teams.map((x) => ({ ...x, score: 0 })); }
function rename(i, name) { const teams = s.teams.map((x) => ({ ...x })); teams[i].name = name.slice(0, 30) || teamN(i + 1); s.teams = teams; }
</script>

<template>
  <div class="sb w-fill">
    <div class="teams" :style="{ gridTemplateColumns: `repeat(${Math.min(s.teams.length, 3)}, 1fr)` }">
      <div v-for="(team, i) in s.teams" :key="i" class="team" :style="{ '--c': COLOURS[i % COLOURS.length] }">
        <input v-keep-typing class="name" :value="team.name" :aria-label="t('widgets.scoreboard.nameLabel', { n: i + 1 })" @change="rename(i, $event.target.value)" />
        <button class="score" :aria-label="t('widgets.scoreboard.scoreLabel', { team: team.name, n: team.score, step: s.step })" @click="add(i, 1)">{{ team.score }}</button>
        <div class="w-row"><button class="w-btn round" :aria-label="t('widgets.scoreboard.minus', { team: team.name })" @click="add(i, -1)">−</button><button class="w-btn round" :aria-label="t('widgets.scoreboard.plus', { team: team.name })" @click="add(i, 1)">+</button></div>
      </div>
    </div>
    <div class="w-row">
      <button class="w-btn" :disabled="s.teams.length >= 6" @click="addTeam">{{ t('widgets.scoreboard.addTeam') }}</button>
      <button class="w-btn" :disabled="s.teams.length <= 2" @click="removeTeam">{{ t('widgets.scoreboard.removeTeam') }}</button>
      <button class="w-btn" @click="resetScores">{{ t('widgets.scoreboard.reset') }}</button>
    </div>
  </div>
</template>

<style scoped>
.sb { gap: 2cqmin; }
.teams { flex: 1; min-height: 0; width: 100%; display: grid; gap: 2cqmin; }
.team { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1cqmin; border-radius: 3cqmin; border: max(2px, .6cqmin) solid var(--c); background: color-mix(in srgb, var(--c) 8%, var(--surface)); padding: 1.5cqmin; min-height: 0; }
.name { width: 100%; text-align: center; border: none; background: none; font: 800 clamp(11px, 5cqmin, 34px)/1.1 var(--font-head); color: color-mix(in srgb, var(--c) 55%, #000); outline: none; }
.name:focus-visible { background: #fff; border-radius: 1.5cqmin; box-shadow: 0 0 0 2px var(--c); } /* the name is being edited */
.score { font: 800 min(16cqw, 24cqh)/1 var(--font-head); font-variant-numeric: tabular-nums; color: var(--ink); }
</style>
