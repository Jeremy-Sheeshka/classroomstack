<script setup>
// Groups: random groups from the class list in one tap, or groups by hand. Tap a name, then a group,
// to move it (or drag it there); name the groups; keep sets like "Reading groups" or "Table groups"
// and switch between them. Students not in a group wait in a tray. Typed names work without a list.
import { ref, computed, watch } from 'vue';
import { parseNames, makeGroups } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { moveTo, ungrouped, prune, saveSet } from '../../kit/data/groups.js';
import { playSound } from '../../kit/audio.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { by: 'count', count: 4, size: 3, names: [], groups: [], titles: [], sets: [], set: '' });
const roster = useClassList(props);

const people = computed(() => (roster.present.value.length
  ? roster.present.value
  : s.names.map((n) => ({ id: 'n:' + n.toLowerCase(), name: n, group: null, hidden: false }))));
const nameOf = (id) => people.value.find((p) => p.id === id)?.name || roster.all.value.find((p) => p.id === id)?.name || '—';
const COLOURS = ['var(--blue-soft)', 'var(--green-soft)', 'var(--orange-soft)', 'var(--purple-soft)', 'var(--yellow-soft)', 'var(--pink-soft)', 'var(--cyan-soft)', 'var(--red-soft)'];
const titleOf = (i) => s.titles[i] || t('widgets.groups.group', { n: i + 1 });

// students who left the class drop out of the groups
watch(() => people.value.map((p) => p.id).join(), () => {
  if (!roster.present.value.length || !s.groups.length) return;
  const next = prune(s.groups, roster.all.value);
  if (JSON.stringify(next) !== JSON.stringify(s.groups)) s.groups = next;
});

function make() {
  const groups = makeGroups(people.value, s.by === 'count' ? { count: s.count } : { size: s.size });
  s.groups = groups.map((g) => g.map((p) => p.id));
  s.titles = s.titles.slice(0, s.groups.length);
  s.set = '';
  selected.value = null;
  playSound('pop');
}
const cols = computed(() => Math.min(4, Math.max(1, Math.ceil(Math.sqrt(s.groups.length || 1)))));
const tray = computed(() => (s.groups.length ? ungrouped(people.value, s.groups) : []));

// ---- by hand: tap a name, then a group (or the tray); or drag
const selected = ref(null);
function pick(id) { selected.value = selected.value === id ? null : id; }
function dropInto(i) {
  if (!selected.value) return;
  s.groups = moveTo(s.groups, selected.value, i);
  s.set = '';
  selected.value = null;
}
function addGroup() { s.groups = [...s.groups, []]; }
function removeGroup(i) { s.groups = s.groups.filter((_, k) => k !== i); s.titles = s.titles.filter((_, k) => k !== i); }
let drag = null;
function down(e, id) {
  drag = { id, x: e.clientX, y: e.clientY, moved: false };
  e.currentTarget.setPointerCapture?.(e.pointerId);
}
function move(e) {
  if (!drag) return;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) { drag.moved = true; selected.value = drag.id; }
}
function up(e) {
  const d = drag;
  drag = null;
  if (!d) return;
  if (!d.moved) { pick(d.id); return; }
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const zone = el && el.closest('[data-group]');
  if (zone) { selected.value = d.id; dropInto(Number(zone.dataset.group)); } else selected.value = null;
}

// ---- names for the groups, and saved sets
const renaming = ref(-1);
const draftTitle = ref('');
function rename(i) { renaming.value = i; draftTitle.value = s.titles[i] || ''; }
function saveTitle() {
  const titles = [...s.titles];
  while (titles.length < s.groups.length) titles.push('');
  titles[renaming.value] = draftTitle.value.trim().slice(0, 40);
  s.titles = titles;
  renaming.value = -1;
}
const savingAs = ref(false);
const setName = ref('');
function startSave() { savingAs.value = true; setName.value = s.set || ''; }
function saveAs() {
  s.sets = saveSet(s.sets, setName.value, s.groups, s.titles);
  s.set = setName.value.trim();
  savingAs.value = false;
}
function useSet(name) {
  const set = s.sets.find((x) => x.name === name);
  if (!set) return;
  s.groups = prune(set.groups, roster.all.value.length ? roster.all.value : people.value);
  s.titles = [...set.titles];
  s.set = set.name;
  selected.value = null;
}
function deleteSet() { s.sets = s.sets.filter((x) => x.name !== s.set); s.set = ''; }

const editingNames = ref(false);
const draft = ref('');
function editNames() { openClassListEditor(roster.info.value.classId, roster.info.value.className); }
function saveNames() { s.names = parseNames(draft.value); editingNames.value = false; }
</script>

<template>
  <div class="groups w-fill" @pointermove="move" @pointerup="up" @pointercancel="drag = null">
    <template v-if="editingNames">
      <textarea v-model="draft" class="w-input names-edit" :placeholder="t('widgets.common.onePerLine')" :aria-label="t('widgets.common.namesLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editingNames = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="saveNames">{{ t('widgets.common.saveNames') }}</button></div>
    </template>
    <template v-else-if="!people.length">
      <div class="w-label">{{ t('widgets.common.whoInClass') }}</div>
      <div class="w-muted">{{ t('widgets.groups.empty') }}</div>
      <button class="w-btn primary" @click="editNames">{{ t('widgets.common.addStudents') }}</button>
    </template>
    <template v-else>
      <p v-if="selected" class="hint" role="status">{{ t('widgets.groups.moveHint', { name: nameOf(selected) }) }}</p>
      <div v-if="s.groups.length" class="group-grid" :style="{ gridTemplateColumns: `repeat(${cols}, 1fr)` }">
        <div v-for="(g, i) in s.groups" :key="i" class="group" :class="{ target: selected }" :style="{ background: COLOURS[i % COLOURS.length] }" :data-group="i" @click.self="dropInto(i)">
          <div class="group-head">
            <input v-if="renaming === i" v-model="draftTitle" class="w-input title-edit" :aria-label="t('widgets.groups.nameGroup', { n: i + 1 })" @keydown.enter="saveTitle" @keydown.esc="renaming = -1" @blur="saveTitle" />
            <button v-else class="group-title" :title="t('widgets.groups.renameHint')" @click="selected ? dropInto(i) : rename(i)">{{ titleOf(i) }}</button>
            <button v-if="!g.length && !selected" class="mini-x" :aria-label="t('widgets.groups.removeGroup', { name: titleOf(i) })" @click="removeGroup(i)">×</button>
          </div>
          <button v-for="id in g" :key="id" class="member" :class="{ chosen: selected === id }" :aria-pressed="selected === id" @pointerdown="down($event, id)">{{ nameOf(id) }}</button>
          <button v-if="selected && !g.includes(selected)" class="drop-here" @click="dropInto(i)">{{ t('widgets.groups.moveHere') }}</button>
        </div>
      </div>
      <div v-if="tray.length || (selected && s.groups.length)" class="tray" :data-group="-1" @click.self="dropInto(-1)">
        <span class="tray-label">{{ t('widgets.groups.notInGroup') }}</span>
        <button v-for="p in tray" :key="p.id" class="member" :class="{ chosen: selected === p.id }" :aria-pressed="selected === p.id" @pointerdown="down($event, p.id)">{{ p.name }}</button>
        <button v-if="selected && !tray.some((p) => p.id === selected)" class="drop-here" @click="dropInto(-1)">{{ t('widgets.groups.takeOut') }}</button>
      </div>
      <div class="w-row controls">
        <select v-model="s.by" class="w-input" :aria-label="t('widgets.groups.by')">
          <option value="count">{{ t('widgets.groups.count') }}</option>
          <option value="size">{{ t('widgets.groups.size') }}</option>
        </select>
        <input v-if="s.by === 'count'" v-model.number="s.count" class="w-input num" type="number" min="2" :max="people.length" :aria-label="t('widgets.groups.count')" />
        <input v-else v-model.number="s.size" class="w-input num" type="number" min="2" :max="people.length" :aria-label="t('widgets.groups.size')" />
        <button class="w-btn primary" @click="make">{{ s.groups.length ? t('widgets.groups.again') : t('widgets.groups.make') }}</button>
        <button v-if="s.groups.length" class="w-btn" :aria-label="t('widgets.groups.addGroup')" @click="addGroup">+</button>
        <button class="w-btn" @click="editNames">{{ t('widgets.common.names') }}</button>
      </div>
      <div v-if="s.groups.length || s.sets.length" class="w-row controls sets">
        <template v-if="savingAs">
          <input v-model="setName" class="w-input set-name" :placeholder="t('widgets.groups.setPlaceholder')" :aria-label="t('widgets.groups.setName')" @keydown.enter="saveAs" @keydown.esc="savingAs = false" />
          <button class="w-btn primary" :disabled="!setName.trim()" @click="saveAs">{{ t('widgets.common.save') }}</button>
          <button class="w-btn" @click="savingAs = false">{{ t('widgets.common.cancel') }}</button>
        </template>
        <template v-else>
          <select v-if="s.sets.length" class="w-input" :value="s.set" :aria-label="t('widgets.groups.sets')" @change="useSet($event.target.value)">
            <option value="" disabled>{{ t('widgets.groups.chooseSet') }}</option>
            <option v-for="x in s.sets" :key="x.name" :value="x.name">{{ x.name }}</option>
          </select>
          <button v-if="s.groups.length" class="w-btn" @click="startSave">{{ t('widgets.groups.saveSet') }}</button>
          <button v-if="s.set" class="w-btn" :aria-label="t('widgets.groups.deleteSet', { name: s.set })" @click="deleteSet">🗑</button>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
.groups { justify-content: flex-start; gap: 2cqmin; }
.hint { flex: none; font-size: clamp(10px, 3.6cqmin, 18px); font-weight: 600; color: var(--signal-ink); }
.group-grid { flex: 1; width: 100%; display: grid; gap: 2cqmin; overflow: auto; min-height: 0; align-content: start; }
.group { border-radius: 2.5cqmin; padding: 1.6cqmin 2cqmin; text-align: left; display: flex; flex-direction: column; align-items: flex-start; gap: .25em; min-height: 3em; }
.group.target { outline: 2px dashed var(--line-strong); outline-offset: -2px; cursor: pointer; }
.group-head { display: flex; align-items: center; gap: .3em; width: 100%; }
.group-title { font: 800 clamp(11px, 4.4cqmin, 26px)/1.2 var(--font-head); color: var(--ink); text-align: left; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.title-edit { flex: 1; font-size: clamp(11px, 4cqmin, 22px); }
.mini-x { width: 1.6em; height: 1.6em; border-radius: 50%; color: var(--muted); font-size: clamp(10px, 3.4cqmin, 18px); }
.member { font-size: clamp(10px, 4cqmin, 24px); line-height: 1.35; padding: .05em .35em; border-radius: .4em; text-align: left; color: var(--ink); touch-action: none; }
.member:hover { background: rgba(255,255,255,.6); }
.member.chosen { background: var(--ink); color: #fff; }
.drop-here { font-size: clamp(9px, 3.4cqmin, 18px); font-weight: 700; color: var(--signal-ink); padding: .2em .5em; border-radius: .4em; border: 1px dashed var(--signal); background: rgba(255,255,255,.7); }
.tray { flex: none; width: 100%; display: flex; flex-wrap: wrap; align-items: center; gap: .3em 1cqmin; padding: 1.4cqmin 2cqmin; border-radius: 2.5cqmin; border: 1px dashed var(--line-strong); text-align: left; }
.tray-label { font-size: clamp(9px, 3.4cqmin, 18px); font-weight: 700; color: var(--muted); margin-right: .4em; }
.controls { flex: none; }
.sets select { max-width: 45%; }
.set-name { flex: 1; min-width: 6em; }
.num { width: 4.2em; text-align: center; }
.names-edit { width: 100%; flex: 1; resize: none; }
</style>
