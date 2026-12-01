<script setup>
// This server (Settings), for whoever runs it: the teachers, and what an admin can do for one of them.
// Only admins see it (single mode's owner, or ADMIN_EMAILS); the server checks every request too.
import { ref, computed, onMounted } from 'vue';
import { api } from '../data/account.js';
import { toast } from '../data/status.js';
import { t, currentLocale } from '../kit/i18n.js';

const overview = ref(null);
const teachers = ref([]);
const grants = ref([]);
const query = ref('');
const open = ref(null); // the teacher whose actions are showing
const shown = ref(null); // { email, password }: a temporary password, shown once
const grant = ref({ plan: 'school', until: '', emails: '', note: '' });
const adding = ref({ email: '', name: '' });
const fail = (e) => toast((e && e.message) || t('account.offline'), { kind: 'error' });

async function load() {
  try {
    overview.value = await api('GET', '/manage/overview');
    teachers.value = (await api('GET', '/manage/teachers?q=' + encodeURIComponent(query.value.trim()))).teachers;
    if (overview.value.server.billing) grants.value = (await api('GET', '/manage/grants')).grants;
  } catch (e) { fail(e); }
}
onMounted(load);
let searchTimer = null;
function search() { clearTimeout(searchTimer); searchTimer = setTimeout(load, 250); }

const size = (b) => {
  const gb = b >= 1073741824;
  const n = (b / (gb ? 1073741824 : 1048576)).toLocaleString(currentLocale(), { maximumFractionDigits: 1 });
  return t(gb ? 'admin.size.gb' : 'admin.size.mb', { n });
};
const paid = computed(() => !!(overview.value && overview.value.server.billing));
// a long list gets a search box; a school's handful doesn't need one
const many = computed(() => !!(overview.value && overview.value.stats.accounts > 8));
const day = (iso) => (iso ? new Date(iso).toLocaleDateString(currentLocale(), { month: 'short', day: 'numeric' }) : t('admin.never'));
const summary = computed(() => overview.value && t('admin.summary', { n: overview.value.stats.accounts, active: overview.value.stats.activeIn30Days, files: size(overview.value.stats.fileBytes) }));

async function act(tch, what, body) {
  try {
    const r = await api('POST', `/manage/teachers/${tch.id}/${what}`, body);
    if (what === 'reset') shown.value = { email: tch.email, password: r.password };
    else toast(t('admin.done.' + what.replace('-', ''), { email: tch.email }), { kind: 'success' });
    if (what === 'delete' && shown.value && shown.value.email === tch.email) shown.value = null;
    await load();
  } catch (e) { fail(e); }
}
function turn(tch) {
  if (!tch.off && !window.confirm(t('admin.turnOffConfirm', { email: tch.email }))) return;
  act(tch, 'turn-off', { off: !tch.off });
}
function reset(tch) { if (window.confirm(t('admin.resetConfirm', { email: tch.email }))) act(tch, 'reset'); }
function remove(tch) {
  const typed = window.prompt(t('admin.deletePrompt', { email: tch.email }));
  if (typed !== null) act(tch, 'delete', { confirm: typed });
}
async function add() {
  const email = adding.value.email.trim();
  if (!email) return;
  try {
    const r = await api('POST', '/manage/teachers', { email, name: adding.value.name.trim() });
    shown.value = { email: email.toLowerCase(), password: r.password };
    adding.value = { email: '', name: '' };
    await load();
  } catch (e) { fail(e); }
}
async function give() {
  const emails = grant.value.emails.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
  if (!emails.length || !grant.value.until) return;
  try {
    const r = await api('POST', '/manage/grants', { plan: grant.value.plan, until: grant.value.until, emails, note: grant.value.note.trim() });
    toast(t('admin.granted', { n: r.granted }), { kind: 'success' });
    grant.value.emails = '';
    await load();
  } catch (e) { fail(e); }
}
async function revoke(g) {
  try { await api('POST', '/manage/grants/revoke', { emails: [g.email] }); await load(); } catch (e) { fail(e); }
}
</script>

<template>
  <section class="settings-card admin">
    <h3>{{ t('admin.title') }}</h3>
    <p class="settings-desc">{{ summary || t('admin.help') }}</p>
    <form class="admin-add" @submit.prevent="add">
      <input v-model="adding.email" class="admin-email" type="email" required maxlength="254" :placeholder="t('admin.addEmail')" :aria-label="t('admin.addEmail')" />
      <input v-model="adding.name" class="admin-name" maxlength="80" :placeholder="t('admin.addName')" :aria-label="t('admin.addName')" />
      <button type="submit" class="btn-ghost" :disabled="!adding.email.trim()">{{ t('admin.add') }}</button>
    </form>
    <input v-if="many || query" v-model="query" class="admin-search" type="search" :placeholder="t('admin.search')" :aria-label="t('admin.search')" @input="search" />
    <p v-if="shown" class="admin-shown" role="status">
      {{ t('admin.tempPassword', { email: shown.email }) }} <code>{{ shown.password }}</code>
      <button class="link-btn" @click="shown = null">{{ t('common.dismiss') }}</button>
    </p>
    <ul class="admin-list">
      <li v-for="tch in teachers" :key="tch.id" :class="{ off: tch.off }">
        <div class="admin-row">
          <span class="admin-who">
            <strong>{{ tch.email }}</strong><span v-if="tch.you" class="admin-tag">{{ t('admin.you') }}</span><span v-if="tch.off" class="admin-tag off">{{ t('admin.isOff') }}</span>
            <small>{{ tch.name ? tch.name + ' · ' : '' }}{{ t('admin.meta', { files: size(tch.fileBytes), seen: day(tch.lastSeen) }) }}<template v-if="tch.plan"> · {{ t('account.planNames.' + tch.plan) }}</template></small>
          </span>
          <!-- your own account is in the Account card -->
          <button v-if="!tch.you" class="icon-btn admin-more" :aria-expanded="open === tch.id" :aria-label="t('admin.actionsFor', { email: tch.email })" @click="open = open === tch.id ? null : tch.id">⋯</button>
        </div>
        <div v-if="open === tch.id" class="admin-actions">
          <button class="btn-ghost" @click="reset(tch)">{{ t('admin.reset') }}</button>
          <button class="btn-ghost" @click="act(tch, 'sign-out')">{{ t('admin.signOut') }}</button>
          <a v-if="!paid" class="btn-ghost" :href="`/api/v1/manage/teachers/${tch.id}/export`" download>{{ t('admin.download') }}</a>
          <button class="btn-ghost" @click="turn(tch)">{{ tch.off ? t('admin.turnOn') : t('admin.turnOff') }}</button>
          <button class="btn-ghost danger" @click="remove(tch)">{{ t('admin.delete') }}</button>
        </div>
      </li>
    </ul>
    <template v-if="paid">
      <h4 class="admin-sub">{{ t('admin.grantsTitle') }}</h4>
      <p class="settings-desc">{{ t('admin.grantsHelp') }}</p>
      <div class="admin-grant">
        <select v-model="grant.plan" :aria-label="t('admin.plan')"><option value="school">{{ t('account.planNames.school') }}</option><option value="pro">{{ t('account.planNames.pro') }}</option></select>
        <label class="admin-until">{{ t('admin.until') }} <input v-model="grant.until" type="date" /></label>
        <input v-model="grant.note" :placeholder="t('admin.note')" :aria-label="t('admin.note')" maxlength="200" />
        <textarea v-model="grant.emails" rows="2" :placeholder="t('admin.emails')" :aria-label="t('admin.emails')"></textarea>
        <button class="btn-primary" :disabled="!grant.emails.trim() || !grant.until" @click="give">{{ t('admin.give') }}</button>
      </div>
      <ul v-if="grants.length" class="admin-list small">
        <li v-for="g in grants" :key="g.email" class="admin-row">
          <span class="admin-who">{{ g.email }}<small>{{ t('account.planNames.' + g.plan) }} · {{ t('admin.untilDate', { date: day(g.until) }) }}<template v-if="g.note"> · {{ g.note }}</template></small></span>
          <button class="icon-btn" :aria-label="t('admin.revokeFor', { email: g.email })" @click="revoke(g)">×</button>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.admin input, .admin select, .admin textarea { font: 500 14px/1.3 var(--font); padding: 7px 10px; border: 1px solid var(--line-strong); border-radius: 9px; min-width: 0; background: var(--surface); color: var(--ink); }
.admin-add { display: flex; flex-wrap: wrap; gap: 8px; }
.admin-email { flex: 2 1 190px; }
.admin-name { flex: 1 1 120px; }
.admin-search { width: 100%; }
.admin-list { list-style: none; display: flex; flex-direction: column; max-height: 420px; overflow: auto; }
.admin-list > li { border-top: 1px solid var(--line); padding: 8px 0; }
.admin-list > li.off strong { color: var(--muted); text-decoration: line-through; }
.admin-row { display: flex; align-items: center; gap: 8px; }
.admin-who { flex: 1; min-width: 0; font-size: 13.5px; overflow-wrap: anywhere; }
.admin-who small { display: block; font-size: 12.5px; color: var(--muted); margin-top: 1px; }
.admin-more { flex: none; font-size: 18px; letter-spacing: .08em; }
.admin-tag { margin-left: 6px; font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 99px; background: var(--signal-soft); color: var(--signal-ink); white-space: nowrap; }
.admin-tag.off { background: var(--cloud); color: var(--muted); }
.admin-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.admin-actions a { text-decoration: none; }
.admin-shown { font-size: 13px; background: var(--cloud); border-radius: 10px; padding: 8px 10px; overflow-wrap: anywhere; }
.admin-shown code { font-weight: 700; user-select: all; }
.admin-sub { margin-top: 6px; font: 700 13.5px/1.2 var(--font-head); }
.admin-grant { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.admin-grant > input { flex: 1 1 160px; }
.admin-until { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--muted); }
.admin-grant textarea { flex: 1 1 100%; resize: vertical; }
</style>
