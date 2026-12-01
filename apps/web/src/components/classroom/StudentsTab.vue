<script setup>
// Students: a card for each student with their points and today's attendance. Open one for their
// profile: groups or labels, the teacher's notes, what was logged lately and this month's attendance.
import { ref, computed, watch } from 'vue';
import { repo } from '../../data/repo.js';
import { useLive } from '../../data/live.js';
import { act } from '../../data/status.js';
import { today } from '../../kit/day.js';
import { niceDate } from '../../data/classroom.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ cls: Object, classId: String, list: Object, students: Array });
const day = today();
const monthStart = day.slice(0, 8) + '01';
const live = useLive(async () => ({
  balances: await repo.log.balances(props.classId),
  today: await repo.attendance.forDay(props.classId, day),
  month: await repo.attendance.between(props.classId, monthStart, day),
}), ['logEntries', 'attendance'], () => props.classId);
const data = computed(() => live.value.value || { balances: {}, today: null, month: [] });
const points = (s) => data.value.balances[s.id] || 0;
const todayMark = (s) => (data.value.today ? data.value.today.marks[s.id] : null);

const openId = ref('');
const open = computed(() => props.students.find((s) => s.id === openId.value) || null);
const recentLive = useLive(() => (openId.value ? repo.log.list(props.classId, { studentId: openId.value }) : []), ['logEntries'], () => openId.value);
const recent = computed(() => (recentLive.value.value || []).slice(0, 8));
const monthCounts = computed(() => {
  const c = { present: 0, late: 0, absent: 0, excused: 0 };
  for (const d of data.value.month) { const m = open.value && d.marks[open.value.id]; if (m) c[m]++; }
  return c;
});

// From the stored list (a compare-and-set), so two quick changes (a group, then a note) both stay.
const saveStudent = (id, change) => act(null, () => repo.classLists.updateStudent(props.list.id, id, change));
const newTag = ref('');
function addTag() {
  const tag = newTag.value.trim().slice(0, 40);
  if (!tag || !open.value) return;
  const tags = open.value.tags || [];
  if (!tags.some((x) => x.toLowerCase() === tag.toLowerCase())) saveStudent(open.value.id, { tags: [...tags, tag] });
  newTag.value = '';
}
const removeTag = (tag) => saveStudent(open.value.id, { tags: (open.value.tags || []).filter((x) => x !== tag) });
const saveNotes = (e) => { if (open.value && e.target.value !== (open.value.notes || '')) saveStudent(open.value.id, { notes: e.target.value.slice(0, 5000) }); };
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString(currentLocale(), { month: 'long' }));
// month and day are chosen one after the other: kept here until both are, then saved (or cleared)
const bday = ref({ m: '', d: '' });
watch(() => open.value && open.value.id, () => { const b = (open.value && open.value.birthday) || ''; bday.value = { m: b.slice(0, 2), d: b.slice(3) }; }, { immediate: true });
function setBirthday(part, v) {
  bday.value = { ...bday.value, [part]: v };
  const { m, d } = bday.value;
  if ((m && d) || (!m && !d)) saveStudent(open.value.id, { birthday: m && d ? `${m}-${d}` : '' });
}
const allTags = computed(() => [...new Set(props.students.flatMap((s) => s.tags || []))].sort());
const filterTag = ref('');
const shown = computed(() => props.students.filter((s) => !filterTag.value || (s.tags || []).includes(filterTag.value)));
</script>

<template>
  <section class="students">
    <div v-if="allTags.length" class="tag-filter">
      <button class="chip" :class="{ on: !filterTag }" :aria-pressed="!filterTag" @click="filterTag = ''">{{ t('classroom.behaviour.all') }}</button>
      <button v-for="tag in allTags" :key="tag" class="chip" :class="{ on: filterTag === tag }" :aria-pressed="filterTag === tag" @click="filterTag = tag">{{ tag }}</button>
    </div>
    <div class="layout" :class="{ split: open }">
      <div class="cards">
        <button v-for="s in shown" :key="s.id" class="card" :class="{ on: openId === s.id }" :aria-expanded="openId === s.id" :aria-label="t('classroom.students.open', { name: s.name })" @click="openId = openId === s.id ? '' : s.id">
          <span class="name">{{ s.name }}</span>
          <span class="pts">{{ t('classroom.students.points', { n: points(s) }) }}</span>
          <span v-if="todayMark(s)" class="mark" :class="todayMark(s)">{{ t('classroom.students.today.' + todayMark(s)) }}</span>
          <span v-if="(s.tags || []).length" class="tags">{{ s.tags.join(' · ') }}</span>
        </button>
      </div>
      <aside v-if="open" class="profile" :aria-label="open.name">
        <div class="p-head"><h3>{{ open.name }}</h3><button class="tc-modal-x" :aria-label="t('classroom.students.close')" @click="openId = ''">×</button></div>
        <div class="p-points">{{ t('classroom.students.points', { n: points(open) }) }}</div>
        <div class="p-block">
          <h4>{{ t('classroom.students.tags') }}</h4>
          <div class="p-tags">
            <span v-for="tag in open.tags || []" :key="tag" class="chip on">{{ tag }} <button class="x" :aria-label="t('classroom.students.removeTag', { tag })" @click="removeTag(tag)">×</button></span>
            <form class="add-tag" @submit.prevent="addTag"><input v-model="newTag" :placeholder="t('classroom.students.addTag')" :aria-label="t('classroom.students.addTag')" list="cs-tags" /><datalist id="cs-tags"><option v-for="tag in allTags" :key="tag" :value="tag" /></datalist></form>
          </div>
        </div>
        <div class="p-block">
          <h4>{{ t('classroom.students.birthday') }}</h4>
          <div class="bday">
            <select :value="bday.m" :aria-label="t('classroom.students.month')" @change="setBirthday('m', $event.target.value)">
              <option value="">—</option>
              <option v-for="(m, i) in MONTHS" :key="m" :value="String(i + 1).padStart(2, '0')">{{ m }}</option>
            </select>
            <select :value="bday.d" :aria-label="t('classroom.students.day')" @change="setBirthday('d', $event.target.value)">
              <option value="">—</option>
              <option v-for="d in 31" :key="d" :value="String(d).padStart(2, '0')">{{ d }}</option>
            </select>
          </div>
          <p class="help">{{ t('classroom.students.birthdayHelp') }}</p>
        </div>
        <div class="p-block">
          <h4>{{ t('classroom.students.notes') }}</h4>
          <p class="help">{{ t('classroom.students.notesHelp') }}</p>
          <textarea v-keep-typing :key="open.id" class="notes" :value="open.notes || ''" rows="4" :aria-label="t('classroom.students.notes')" @blur="saveNotes"></textarea>
        </div>
        <div class="p-block">
          <h4>{{ t('classroom.students.thisMonth') }}</h4>
          <p>{{ t('classroom.students.counts', monthCounts) }}</p>
        </div>
        <div class="p-block">
          <h4>{{ t('classroom.students.recent') }}</h4>
          <ul v-if="recent.length" class="recent">
            <li v-for="e in recent" :key="e.id" :class="e.kind"><span>{{ niceDate(e.date, { month: 'short', day: 'numeric' }) }}</span><span class="lbl">{{ e.label }}</span><span class="p">{{ e.points > 0 ? '+' + e.points : e.points || '' }}</span></li>
          </ul>
          <p v-else class="w-muted">{{ t('classroom.students.none') }}</p>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.students { display: flex; flex-direction: column; gap: 12px; }
.tag-filter { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex; align-items: center; gap: 4px; padding: 5px 11px; border-radius: 999px; border: 1px solid var(--line-strong); background: var(--surface); font-size: 13px; font-weight: 600; color: var(--ink); }
.chip.on { background: var(--ink); border-color: var(--ink); color: #fff; }
.chip .x { color: inherit; opacity: .8; font-size: 14px; }
.layout { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
.layout.split { grid-template-columns: 1fr 340px; }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; }
.card { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); text-align: left; }
.card:hover { border-color: var(--line-strong); box-shadow: var(--shadow-sm); }
.card.on { border-color: var(--signal); box-shadow: 0 0 0 2px var(--signal); }
.name { font: 700 15px/1.2 var(--font-head); color: var(--ink); }
.pts { font-size: 13px; font-weight: 700; color: var(--signal-ink); }
.mark { font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: var(--cloud); color: var(--ink); }
.mark.present { background: var(--green-soft); color: var(--green-ink); }
.mark.absent { background: #FDECEA; color: #B42318; }
.mark.late { background: #FFF4D6; color: #6B4E00; }
.tags { font-size: 12px; color: var(--muted); }
.profile { position: sticky; top: 12px; display: flex; flex-direction: column; gap: 14px; padding: 16px; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); box-shadow: var(--shadow-sm); }
.p-head { display: flex; align-items: center; justify-content: space-between; }
.p-head h3 { font: 700 19px/1.2 var(--font-head); }
.p-points { font: 800 22px/1 var(--font-head); color: var(--signal-ink); }
.p-block h4 { font: 700 13px/1.2 var(--font); color: var(--muted); margin-bottom: 6px; }
.p-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.add-tag input { border: 1px solid var(--line-strong); border-radius: 999px; padding: 5px 11px; font-size: 13px; width: 13em; }
.help { font-size: 12px; color: var(--muted); margin: -2px 0 6px; }
.bday { display: flex; gap: 8px; }
.bday select { border: 1px solid var(--line-strong); border-radius: 10px; padding: 7px 9px; font: inherit; font-size: 14px; }
.notes { width: 100%; border: 1px solid var(--line-strong); border-radius: 10px; padding: 8px 10px; font: inherit; font-size: 14px; resize: vertical; }
.recent { list-style: none; display: flex; flex-direction: column; gap: 4px; font-size: 13.5px; }
.recent li { display: grid; grid-template-columns: 4.5em 1fr auto; gap: 8px; }
.recent .p { font-weight: 800; }
.recent li.positive .p { color: var(--green-ink); }
.recent li.reward .p { color: #B42318; }
@media (max-width: 900px) { .layout.split { grid-template-columns: 1fr; } }
</style>
