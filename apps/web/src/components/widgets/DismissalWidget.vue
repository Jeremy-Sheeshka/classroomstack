<script setup>
// Dismissal: home time, sorted. Each student belongs to a way home (a bus, walking, a pick-up, after-
// school care), set up once; at the end of the day, tap a name as that student leaves, and Call a group
// when its bus or ride is here (it lights up, with a chime). Who has left starts fresh each day.
import { ref, computed, watch, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { playSound } from '../../kit/audio.js';
import { today } from '../../kit/day.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { groups: tl('widgets.dismissal.sampleGroups').map((name, i) => ({ id: 'g' + i, name })), assign: {}, day: null, gone: [], called: null });
const roster = useClassList(props);
const students = computed(() => roster.present.value.map((p) => ({ id: p.id, name: p.name })));

const day = ref(today());
const dayTimer = setInterval(() => { day.value = today(); }, 60000);
onUnmounted(() => clearInterval(dayTimer));
watch(day, (d) => { if (s.day !== d) Object.assign(s, { day: d, gone: [], called: null }); }, { immediate: true });

const columns = computed(() => {
  const cols = s.groups.map((g) => ({ ...g, students: students.value.filter((p) => s.assign[p.id] === g.id) }));
  const unset = students.value.filter((p) => !s.groups.some((g) => g.id === s.assign[p.id]));
  if (unset.length) cols.push({ id: '', name: t('widgets.dismissal.notSet'), students: unset });
  return cols;
});
const isGone = (id) => s.gone.includes(id);
const left = (col) => col.students.filter((p) => !isGone(p.id)).length;
function toggle(p) { s.gone = isGone(p.id) ? s.gone.filter((x) => x !== p.id) : [...s.gone, p.id]; }
function call(g) { s.called = s.called === g.id ? null : g.id; if (s.called) playSound('chime', { volume: 0.7 }); }

// setting up: who goes home which way, and the ways home
const setup = ref(false);
const groupDraft = ref('');
function assign(id, gid) { const a = { ...s.assign }; if (gid) a[id] = gid; else delete a[id]; s.assign = a; }
function startSetup() { groupDraft.value = s.groups.map((g) => g.name).join('\n'); setup.value = true; }
function saveGroups() {
  const names = groupDraft.value.split('\n').map((x) => x.trim().slice(0, 30)).filter(Boolean).slice(0, 8);
  // keep each group's id when its place in the list is the same, so the assignments stay
  s.groups = names.map((name, i) => ({ id: (s.groups[i] && s.groups[i].id) || 'g' + Date.now() + i, name }));
}
</script>

<template>
  <div class="dm">
    <template v-if="!students.length">
      <div class="w-fill">
        <div class="w-label">{{ t('widgets.common.whoInClass') }}</div>
        <div class="w-muted">{{ t('widgets.dismissal.empty') }}</div>
        <button class="w-btn primary" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.common.addStudents') }}</button>
      </div>
    </template>
    <template v-else-if="setup">
      <div class="setup">
        <label class="groups-edit">{{ t('widgets.dismissal.ways') }}
          <textarea v-model="groupDraft" class="w-input" rows="5" @change="saveGroups"></textarea>
        </label>
        <ul class="who" :aria-label="t('widgets.dismissal.whoGoes')">
          <li v-for="p in students" :key="p.id">
            <span>{{ p.name }}</span>
            <select class="w-input" :value="s.assign[p.id] || ''" :aria-label="t('widgets.dismissal.wayFor', { name: p.name })" @change="assign(p.id, $event.target.value)">
              <option value="">{{ t('widgets.dismissal.notSet') }}</option>
              <option v-for="g in s.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
            </select>
          </li>
        </ul>
      </div>
      <div class="w-row foot"><button class="w-btn primary" @click="saveGroups(); setup = false">{{ t('widgets.dismissal.done') }}</button></div>
    </template>
    <template v-else>
      <div class="cols">
        <section v-for="col in columns" :key="col.id" class="col" :class="{ called: s.called && s.called === col.id }" :aria-label="col.name">
          <header>
            <span class="gname">{{ col.name }}</span>
            <span class="w-muted">{{ t('widgets.dismissal.left', { n: left(col) }) }}</span>
          </header>
          <button v-if="col.id" class="w-btn call" :aria-pressed="s.called === col.id" @click="call(col)">{{ s.called === col.id ? t('widgets.dismissal.here') : t('widgets.dismissal.call') }}</button>
          <div class="names">
            <button v-for="p in col.students" :key="p.id" class="name" :class="{ gone: isGone(p.id) }" :aria-pressed="isGone(p.id)" :aria-label="t('widgets.dismissal.leaves', { name: p.name })" @click="toggle(p)">{{ p.name }}</button>
          </div>
        </section>
      </div>
      <div class="w-row foot">
        <span class="w-muted">{{ t('widgets.dismissal.gone', { n: s.gone.length, total: students.length }) }}</span>
        <button class="w-btn" :disabled="!s.gone.length && !s.called" @click="s.gone = []; s.called = null">{{ t('widgets.dismissal.reset') }}</button>
        <button class="w-btn" @click="startSetup">{{ t('widgets.dismissal.setUp') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dm { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; }
.cols { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1.5cqmin; overflow: auto; }
.col { display: flex; flex-direction: column; gap: 1cqmin; padding: 1.5cqmin; border-radius: 1.5cqmin; background: var(--cloud); min-height: 0; transition: background .2s; }
.col.called { background: #FFE58A; box-shadow: inset 0 0 0 3px #E0A106; }
.col header { display: flex; justify-content: space-between; align-items: baseline; gap: 1cqmin; }
.gname { font: 800 clamp(11px, 4.2cqmin, 28px)/1.15 var(--font-head); }
.call { align-self: flex-start; font-size: clamp(10px, 3cqmin, 16px); }
.names { display: flex; flex-wrap: wrap; gap: .8cqmin; align-content: flex-start; overflow: auto; }
.name { font: 700 clamp(10px, 3.4cqmin, 22px)/1.1 var(--font); padding: .4em .7em; border-radius: 999px; border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink); }
.name.gone { opacity: .45; text-decoration: line-through; }
.foot { flex: none; justify-content: flex-start; }
.foot .w-btn, .foot .w-muted { font-size: clamp(10px, 3.2cqmin, 18px); }
.setup { flex: 1; min-height: 0; display: flex; gap: 2cqmin; overflow: hidden; }
.groups-edit { flex: 0 0 34%; display: flex; flex-direction: column; gap: .5em; font: 700 clamp(10px, 3.2cqmin, 18px) var(--font); }
.groups-edit textarea { flex: 1; resize: none; }
.who { flex: 1; min-width: 0; overflow: auto; list-style: none; display: flex; flex-direction: column; gap: .8cqmin; }
.who li { display: flex; align-items: center; justify-content: space-between; gap: 1cqmin; font: 600 clamp(10px, 3.4cqmin, 20px) var(--font); }
.who .w-input { font-size: clamp(10px, 3.2cqmin, 18px); }
</style>
