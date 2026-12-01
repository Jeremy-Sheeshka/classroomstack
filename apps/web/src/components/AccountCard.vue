<script setup>
// "Where your work is saved" in Settings: this browser, and on a Classroom Stack server, the
// teacher's account with how its sync is going.
import { ref, computed } from 'vue';
import { account, sync, openAccount, signOut, startCheckout, openPortal } from '../data/account.js';
import { PLAN_BY_ID } from '@classroomstack/catalog';
import { t, currentLocale } from '../kit/i18n.js';
import { reportError } from '../data/status.js';

const PRO = PLAN_BY_ID.pro;
const price = (n) => new Intl.NumberFormat(currentLocale(), { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(n);
async function pay(interval) { busy.value = true; try { await startCheckout(interval); } catch (e) { reportError(e); busy.value = false; } }
async function manage() { busy.value = true; try { await openPortal(); } catch (e) { reportError(e); busy.value = false; } }

const removeHere = ref(false);
const busy = ref(false);
const when = computed(() => (sync.lastSyncedAt ? new Date(sync.lastSyncedAt).toLocaleTimeString(currentLocale(), { hour: 'numeric', minute: '2-digit' }) : ''));
const statusText = computed(() => {
  if (sync.status === 'syncing') return t('account.status.syncing');
  if (sync.status === 'synced') return t('account.status.synced', { time: when.value });
  if (sync.status === 'offline') return t('account.status.offline', { n: sync.pending });
  if (sync.status === 'error') return t('account.status.error');
  return t('account.status.notYet');
});
const pill = computed(() => (sync.status === 'offline' || sync.status === 'error' ? 'coral' : 'mint'));

async function syncNow() { (await import('../data/sync.js')).runSync(); }
async function out() {
  if (sync.pending && !window.confirm(t('account.unsent', { n: sync.pending }))) return;
  busy.value = true;
  try {
    await signOut();
    if (removeHere.value) {
      await (await import('../data/sync.js')).clearThisBrowser();
      location.reload();
    }
  } finally { busy.value = false; }
}
</script>

<template>
  <section class="settings-card">
    <h3>{{ t('settings.where') }}</h3>
    <div class="settings-row">
      <div>
        <div class="settings-title">{{ t('settings.thisBrowser') }}</div>
        <div class="settings-desc">{{ account.status === 'signed-in' ? t('account.thisBrowserSynced') : t('settings.thisBrowserHelp') }}</div>
      </div>
      <span class="pill mint">{{ t('settings.free') }}</span>
    </div>

    <div v-if="account.status === 'setup'" class="settings-row">
      <div>
        <div class="settings-title">{{ t('account.setupTitle') }}</div>
        <div class="settings-desc">{{ t('account.setupHelp') }}</div>
      </div>
      <button class="btn-primary" @click="openAccount('setup')">{{ t('account.setUp') }}</button>
    </div>

    <div v-else-if="account.status === 'signed-out'" class="settings-row">
      <div>
        <div class="settings-title">{{ t('account.yours') }}</div>
        <div class="settings-desc">{{ t('account.signInHelp') }}</div>
      </div>
      <div class="acct-buttons">
        <button v-if="account.mode === 'multi'" class="btn-ghost" @click="openAccount('signup')">{{ t('account.makeOne') }}</button>
        <button class="btn-primary" @click="openAccount('signin')">{{ t('account.signIn') }}</button>
      </div>
    </div>

    <template v-else-if="account.status === 'signed-in'">
      <div class="settings-row">
        <div>
          <div class="settings-title">{{ t('account.signedInAs', { email: account.user ? account.user.email : '' }) }}</div>
          <div class="settings-desc" aria-live="polite">{{ statusText }}</div>
        </div>
        <span class="pill" :class="pill">{{ t('account.pill.' + (sync.status === 'syncing' ? 'synced' : sync.status === 'off' ? 'synced' : sync.status)) }}</span>
      </div>
      <div v-if="account.billing && account.plan" class="settings-row">
        <div>
          <div class="settings-title">{{ t('account.planTitle', { plan: t('account.planNames.' + account.plan.plan) }) }}</div>
          <div class="settings-desc">{{ account.plan.plan === 'free' ? t('account.planFree') : account.plan.plan === 'school' ? t('account.planSchool') : t('account.planPro') }}</div>
        </div>
        <div class="acct-buttons">
          <template v-if="account.plan.plan === 'free'">
            <button class="btn-ghost" :disabled="busy" @click="pay('month')">{{ t('account.monthly', { price: price(PRO.monthly) }) }}</button>
            <button class="btn-primary" :disabled="busy" @click="pay('year')">{{ t('account.yearly', { price: price(PRO.yearly) }) }}</button>
          </template>
          <button v-else-if="account.plan.plan === 'pro'" class="btn-ghost" :disabled="busy" @click="manage">{{ t('account.manage') }}</button>
        </div>
      </div>
      <div class="settings-row">
        <label class="acct-remove"><input v-model="removeHere" type="checkbox" /> {{ t('account.removeHere') }}</label>
        <div class="acct-buttons">
          <button class="btn-ghost" :disabled="sync.status === 'syncing'" @click="syncNow">{{ t('account.syncNow') }}</button>
          <button class="btn-ghost" :disabled="busy" @click="out">{{ t('account.signOut') }}</button>
        </div>
      </div>
      <div class="settings-row">
        <div>
          <div class="settings-title">{{ t('account.yourData') }}</div>
          <div class="settings-desc">{{ t('account.yourDataHelp') }}</div>
        </div>
        <div class="acct-buttons">
          <button v-if="!account.user || account.user.hasPassword !== false" class="btn-ghost" @click="openAccount('change')">{{ t('account.changePassword') }}</button>
          <a class="btn-ghost" href="/api/v1/account/export" download>{{ t('account.export') }}</a>
          <button class="btn-ghost danger" @click="openAccount('delete')">{{ t('account.deleteAccount') }}</button>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.acct-buttons { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.danger { color: #B42318; }
.acct-remove { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: var(--muted); }
</style>
