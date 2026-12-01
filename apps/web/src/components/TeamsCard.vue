<script setup>
// Teams and shared stacks, in Settings (signed in to a Classroom Stack server). A team is a few
// teachers who share stacks with each other; each shared stack is a link that can be stopped.
import { ref, onMounted } from 'vue';
import { account, api, allows } from '../data/account.js';
import { myShares, stopSharing } from '../data/share.js';
import { toast } from '../data/status.js';
import { t } from '../kit/i18n.js';

const teams = ref([]);
const shares = ref([]);
const invite = ref({ team: null, email: '', link: '' });
const fail = (e) => toast((e && e.message) || t('account.offline'), { kind: 'error' });

async function load() {
  try {
    teams.value = (await api('GET', '/teams')).teams;
    shares.value = await myShares();
  } catch { /* offline: keep what's shown */ }
}
onMounted(load);

async function makeTeam() {
  const name = window.prompt(t('teams.namePrompt'));
  if (!name || !name.trim()) return;
  try { await api('POST', '/teams', { name: name.trim() }); await load(); } catch (e) { fail(e); }
}
async function sendInvite(team) {
  try { invite.value.link = (await api('POST', `/teams/${team.id}/invites`, { email: invite.value.email.trim() })).link; } catch (e) { fail(e); }
}
async function removeMember(team, member) {
  if (!window.confirm(t('teams.removeConfirm', { name: member.name || member.email, team: team.name }))) return;
  try { await api('DELETE', `/teams/${team.id}/members/${member.id}`); await load(); } catch (e) { fail(e); }
}
async function leave(team) {
  if (!window.confirm(t('teams.leaveConfirm', { team: team.name }))) return;
  const me = team.members.find((m) => m.email === (account.user && account.user.email));
  try { if (me) await api('DELETE', `/teams/${team.id}/members/${me.id}`); await load(); } catch (e) { fail(e); }
}
async function deleteTeam(team) {
  if (!window.confirm(t('teams.deleteConfirm', { team: team.name }))) return;
  try { await api('DELETE', `/teams/${team.id}`); await load(); } catch (e) { fail(e); }
}
async function copyLink(s) {
  try { await navigator.clipboard.writeText(`${location.origin}/?share=${s.id}`); toast(t('share.copied'), { kind: 'success' }); } catch (e) { fail(e); }
}
async function unshare(s) {
  if (!window.confirm(t('teams.stopConfirm', { title: s.title }))) return;
  try { await stopSharing(s.id); await load(); } catch (e) { fail(e); }
}
</script>

<template>
  <section class="settings-card">
    <h3>{{ t('teams.title') }}</h3>
    <p class="settings-desc">{{ t('teams.help') }}</p>
    <div v-for="tm in teams" :key="tm.id" class="team">
      <div class="team-head">
        <strong>{{ tm.name }}</strong>
        <span class="pill lavender">{{ tm.role === 'owner' ? t('teams.owner') : t('teams.member') }}</span>
      </div>
      <ul class="team-members">
        <li v-for="m in tm.members" :key="m.id">
          <span>{{ m.name || m.email }} <small v-if="m.name">{{ m.email }}</small></span>
          <button v-if="tm.role === 'owner' && m.role !== 'owner'" class="link-btn" @click="removeMember(tm, m)">{{ t('teams.remove') }}</button>
        </li>
      </ul>
      <div class="team-actions">
        <template v-if="tm.role === 'owner'">
          <form v-if="invite.team === tm.id" class="team-invite" @submit.prevent="sendInvite(tm)">
            <input v-model="invite.email" type="email" required :placeholder="t('teams.emailPlaceholder')" :aria-label="t('teams.inviteEmail')" />
            <button class="btn-ghost" type="submit">{{ t('teams.send') }}</button>
          </form>
          <button v-else class="btn-ghost" @click="invite = { team: tm.id, email: '', link: '' }">{{ t('teams.invite') }}</button>
          <button class="btn-ghost danger" @click="deleteTeam(tm)">{{ t('teams.delete') }}</button>
        </template>
        <button v-else class="btn-ghost" @click="leave(tm)">{{ t('teams.leave') }}</button>
      </div>
      <p v-if="invite.team === tm.id && invite.link" class="settings-desc team-link">{{ t('teams.linkHelp') }}
        <input :value="invite.link" readonly :aria-label="t('teams.link')" @focus="$event.target.select()" />
      </p>
    </div>
    <button class="btn-ghost" :disabled="!allows('sharing')" :title="allows('sharing') ? '' : t('share.needsPro')" @click="makeTeam">{{ t('teams.make') }}</button>
    <template v-if="shares.length">
      <h4 class="team-sub">{{ t('teams.shared') }}</h4>
      <ul class="team-shares">
        <li v-for="s in shares" :key="s.id">
          <span>{{ s.title }}</span>
          <span class="team-share-actions">
            <button class="link-btn" @click="copyLink(s)">{{ t('share.copy') }}</button>
            <button class="link-btn danger" @click="unshare(s)">{{ t('teams.stop') }}</button>
          </span>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.team { border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
.team-head { display: flex; align-items: center; gap: 8px; }
.team-members, .team-shares { list-style: none; display: flex; flex-direction: column; gap: 4px; font-size: 13.5px; }
.team-members li, .team-shares li { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
.team-members small { color: var(--muted); }
.team-actions, .team-invite, .team-share-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.team-invite input, .team-link input { font: 500 14px/1.3 var(--font); padding: 7px 10px; border: 1px solid var(--line-strong); border-radius: 9px; min-width: 0; width: 100%; max-width: 360px; }
.team-sub { font: 700 13.5px/1.2 var(--font-head); margin-top: 6px; }
.link-btn { font-size: 13px; color: var(--signal-ink); text-decoration: underline; text-underline-offset: 2px; }
.danger { color: #B42318; }
</style>
