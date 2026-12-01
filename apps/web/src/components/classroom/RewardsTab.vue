<script setup>
// Prize store: rewards the class can spend points on. Pick a student to see what they can afford,
// then spend; it's written in the student log, so points always add up.
import { ref, computed } from 'vue';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { act, toast } from '../../data/status.js';
import { today } from '../../kit/day.js';
import { tl, t } from '../../kit/i18n.js';

const props = defineProps({ cls: Object, classId: String, list: Object, students: Array });
const live = useLive(async () => ({
  rewards: await repo.rewards.list(props.classId),
  balances: await repo.log.balances(props.classId),
  spent: (await repo.log.list(props.classId)).filter((e) => e.kind === 'reward').slice(0, 10),
}), ['rewards', 'logEntries'], () => props.classId);
const data = computed(() => live.value.value || { rewards: [], balances: {}, spent: [] });
const pointsOf = (id) => data.value.balances[id] || 0;
const nameOf = (id) => (props.students.find((s) => s.id === id) || { name: '?' }).name;
const chosen = ref('');

async function spend(r) {
  const s = props.students.find((x) => x.id === chosen.value);
  if (!s) { toast(t('classroom.rewards.choose')); return; }
  if (!window.confirm(t('classroom.rewards.confirm', { cost: r.cost, name: s.name, points: pointsOf(s.id), reward: r.name }))) return;
  const done = await act(null, () => repo.rewards.redeem(props.classId, s.id, r.id, today()));
  if (done) toast(t('classroom.rewards.spent', { name: s.name, cost: r.cost, reward: r.name }), { kind: 'success' });
}
const draft = ref({ emoji: '🎁', name: '', cost: 10 });
async function add() {
  if (!draft.value.name.trim()) return;
  await act(null, () => repo.rewards.add(props.classId, { name: draft.value.name.trim(), cost: Number(draft.value.cost) || 0, emoji: draft.value.emoji || '🎁' }));
  draft.value = { emoji: '🎁', name: '', cost: 10 };
}
async function addStarter() {
  for (const line of tl('classroom.rewards.starter')) {
    const [emoji, name, cost] = line.split('|').map((x) => x.trim());
    await act(null, () => repo.rewards.add(props.classId, { name, cost: Number(cost), emoji }));
  }
}
const remove = (r) => act(null, () => repo.rewards.remove(r.id));
const sorted = computed(() => [...props.students].sort((a, b) => pointsOf(b.id) - pointsOf(a.id) || a.name.localeCompare(b.name)));
</script>

<template>
  <section class="rw">
    <div class="cols">
      <div class="col">
        <h3>{{ t('classroom.rewards.balances') }}</h3>
        <ul class="bal" :aria-label="t('classroom.rewards.balances')">
          <li v-for="s in sorted" :key="s.id"><button class="who" :class="{ on: chosen === s.id }" :aria-pressed="chosen === s.id" @click="chosen = chosen === s.id ? '' : s.id"><span>{{ s.name }}</span><b>{{ pointsOf(s.id) }}</b></button></li>
        </ul>
      </div>
      <div class="col wide">
        <h3>{{ chosen ? t('classroom.rewards.spendFor', { name: nameOf(chosen) }) : t('classroom.rewards.choose') }}</h3>
        <div v-if="data.rewards.length" class="store">
          <div v-for="r in data.rewards" :key="r.id" class="item" :class="{ afford: chosen && pointsOf(chosen) >= r.cost }">
            <span class="emoji" aria-hidden="true">{{ r.emoji }}</span>
            <span class="rname">{{ r.name }}</span>
            <span class="cost">{{ t('classroom.students.points', { n: r.cost }) }}</span>
            <button class="btn-primary sm" :disabled="!chosen || pointsOf(chosen) < r.cost" :title="chosen && pointsOf(chosen) < r.cost ? t('classroom.rewards.notEnough') : ''" @click="spend(r)">{{ t('classroom.rewards.spend') }}</button>
            <button class="x" :aria-label="t('classroom.rewards.remove', { name: r.name })" @click="remove(r)">×</button>
          </div>
        </div>
        <div v-else class="empty">
          <p class="w-muted">{{ t('classroom.rewards.empty') }}</p>
          <button class="btn-ghost" @click="addStarter">{{ t('classroom.rewards.addStarter') }}</button>
        </div>
        <form class="add" @submit.prevent="add">
          <input v-model="draft.emoji" class="in emoji-in" :aria-label="t('classroom.rewards.emoji')" maxlength="8" />
          <input v-model="draft.name" class="in" :placeholder="t('classroom.rewards.name')" :aria-label="t('classroom.rewards.name')" />
          <input v-model.number="draft.cost" class="in cost-in" type="number" min="0" :aria-label="t('classroom.rewards.cost')" />
          <button class="btn-ghost" type="submit">{{ t('classroom.rewards.add') }}</button>
        </form>
        <template v-if="data.spent.length">
          <h3>{{ t('classroom.rewards.recent') }}</h3>
          <ul class="spent"><li v-for="e in data.spent" :key="e.id">{{ e.date }} · <b>{{ nameOf(e.studentId) }}</b> · {{ e.label }} ({{ e.points }})</li></ul>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: 260px 1fr; gap: 18px; align-items: start; }
.col { display: flex; flex-direction: column; gap: 10px; }
h3 { font: 700 16px var(--font-head); }
.bal { list-style: none; display: flex; flex-direction: column; gap: 4px; max-height: 60vh; max-height: 60dvh; overflow: auto; }
.who { width: 100%; display: flex; justify-content: space-between; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); font-size: 14px; font-weight: 600; color: var(--ink); }
.who.on { border-color: var(--signal); box-shadow: 0 0 0 2px var(--signal); }
.who b { color: var(--signal-ink); }
.store { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
.item { position: relative; display: grid; grid-template-columns: auto 1fr; grid-template-areas: 'e n' 'e c' 'b b'; gap: 2px 10px; padding: 12px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.item.afford { border-color: var(--green); }
.emoji { grid-area: e; font-size: 30px; line-height: 1; }
.rname { grid-area: n; font-weight: 700; padding-right: 20px; }
.cost { grid-area: c; font-size: 13px; color: var(--muted); font-weight: 600; }
.item .btn-primary { grid-area: b; margin-top: 8px; justify-content: center; }
.item .btn-primary:disabled { opacity: .45; cursor: default; }
.sm { font-size: 13px; padding: 7px 12px; }
.x { position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; border-radius: 7px; color: var(--muted); }
.x:hover { background: var(--cloud); color: var(--ink); }
.add { display: flex; flex-wrap: wrap; gap: 6px; }
.in { border: 1px solid var(--line-strong); border-radius: 10px; padding: 7px 10px; font: inherit; font-size: 14px; }
.emoji-in { width: 3.2em; text-align: center; }
.cost-in { width: 5em; }
.spent { list-style: none; font-size: 13.5px; display: flex; flex-direction: column; gap: 3px; }
.empty { display: flex; align-items: center; gap: 10px; }
@media (max-width: 760px) { .cols { grid-template-columns: 1fr; } }
</style>
