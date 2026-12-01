<script setup>
// Sign in, make an account, set up a new server, or reset a password (on a Classroom Stack server).
import { ref, computed, watch, nextTick } from 'vue';
import { account, accountUi, signIn, signUp, setUp, requestReset, requestSignInLink, signInWithLink, resetPassword, changePassword, deleteAccount } from '../data/account.js';
import { toast } from '../data/status.js';
import { t } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';

const name = ref(''), email = ref(''), password = ref(''), current = ref(''), confirmWord = ref('');
const showPassword = ref(false);
const busy = ref(false), error = ref(''), sent = ref(false);
const form = ref(null);
const mode = computed(() => accountUi.open);
const canClose = computed(() => mode.value !== 'setup' && !accountUi.forced);
const needsName = computed(() => mode.value === 'signup' || mode.value === 'setup');
// The paid service's terms (a school's own server has its own rules, so this shows only with billing).
const TERMS = 'https://classroomstack.com/terms/';
const PRIVACY = 'https://classroomstack.com/privacy/';
const agreeParts = computed(() => t('account.agree').split(/(\{terms\}|\{privacy\})/).filter(Boolean));
const needsEmail = computed(() => !['reset', 'change', 'delete', 'useLink'].includes(mode.value));
const needsCurrent = computed(() => mode.value === 'change');
// An account made with Google has no password: deleting it needs only the typed confirmation.
const noPassword = computed(() => account.user && account.user.hasPassword === false);
const needsPassword = computed(() => !['forgot', 'link', 'useLink'].includes(mode.value) && !(mode.value === 'delete' && noPassword.value));
// Sign in with Google, on a server that offers it (the server does the rest and sends the browser back)
const withGoogle = computed(() => account.google && (mode.value === 'signin' || mode.value === 'signup'));
const newPassword = computed(() => !['signin', 'delete'].includes(mode.value));
// The server answers in English; the common sign-in problems are shown in the app's own language.
const SERVER_ERRORS = { account_off: 'accountOff', too_many: 'tooMany', email_taken: 'emailTaken', bad_token: 'badToken', already_set_up: 'alreadySetUp', signups_closed: 'signupsClosed' };
function serverError(e) {
  if (e.code === 'wrong_password') return t('account.errors.' + ({ signin: 'wrongSignIn', change: 'wrongCurrent' }[mode.value] || 'wrongPassword'));
  return SERVER_ERRORS[e.code] ? t('account.errors.' + SERVER_ERRORS[e.code]) : e.message;
}
// Length is what makes a password strong; this only says how it's going.
const strength = computed(() => (password.value.length < 12 ? 'short' : password.value.length < 16 && !/\s/.test(password.value) ? 'ok' : 'strong'));
const intro = computed(() => (mode.value === 'change' && account.status === 'signed-in' && accountUi.forced ? t('account.intros.mustChange') : t('account.intros.' + mode.value)));

function close() { if (canClose.value) accountUi.open = null; }
function go(m) { accountUi.open = m; error.value = ''; sent.value = false; }
function focusFirst() { nextTick(() => { const el = form.value && form.value.querySelector('input'); if (el) el.focus(); }); }
useDialogFocus(form);
watch(mode, focusFirst);

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    if (mode.value === 'signin') await signIn(email.value, password.value);
    else if (mode.value === 'signup') await signUp(email.value, password.value, name.value);
    else if (mode.value === 'setup') await setUp(email.value, password.value, name.value);
    else if (mode.value === 'forgot') { await requestReset(email.value); sent.value = true; return; }
    else if (mode.value === 'link') { await requestSignInLink(email.value); sent.value = true; return; }
    else if (mode.value === 'useLink') {
      await signInWithLink(accountUi.token);
      history.replaceState(null, '', location.pathname); // the link works once
    }
    else if (mode.value === 'reset') {
      await resetPassword(accountUi.token, password.value);
      history.replaceState(null, '', location.pathname); // the link's token is used up
    }
    else if (mode.value === 'change') await changePassword(current.value, password.value);
    else if (mode.value === 'delete') { await deleteAccount(password.value, confirmWord.value.trim().toUpperCase()); toast(t('account.deleted'), { kind: 'success' }); }
    accountUi.open = null;
  } catch (e) {
    error.value = e && e.name === 'ApiError' ? serverError(e) : t('account.offline');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="tc-modal" @click.self="close" @keydown.esc="close">
    <form ref="form" class="tc-modal-card" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="acct-title" @submit.prevent="submit">
      <div class="tc-modal-head">
        <h3 id="acct-title">{{ t('account.titles.' + mode) }}</h3>
        <button v-if="canClose" type="button" class="tc-modal-x" :aria-label="t('common.close')" @click="close">×</button>
      </div>
      <div class="tc-modal-body">
        <p class="acct-intro">{{ intro }}</p>
        <template v-if="withGoogle">
          <a class="btn-ghost acct-google" href="/api/v1/auth/google">{{ t('account.google.button') }}</a>
          <p class="acct-or" aria-hidden="true"><span>{{ t('account.google.or') }}</span></p>
        </template>
        <p v-if="(mode === 'forgot' || mode === 'link') && sent" class="acct-sent" role="status">{{ mode === 'link' ? t('account.signInLinkSent') : t('account.linkSent') }}</p>
        <template v-else>
          <label v-if="needsName" class="acct-field">{{ t('account.name') }} <small>{{ t('account.optional') }}</small>
            <input v-model="name" autocomplete="name" maxlength="80" />
          </label>
          <label v-if="needsEmail" class="acct-field">{{ t('account.email') }}
            <input v-model="email" type="email" autocomplete="email" required maxlength="254" />
          </label>
          <label v-if="needsCurrent" class="acct-field">{{ t('account.currentPassword') }}
            <input v-model="current" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" required maxlength="400" />
          </label>
          <label v-if="needsPassword" class="acct-field">{{ ['reset', 'change'].includes(mode) ? t('account.newPassword') : t('account.password') }}
            <span class="acct-pw">
              <input v-model="password" :type="showPassword ? 'text' : 'password'" :autocomplete="newPassword ? 'new-password' : 'current-password'" required :minlength="newPassword ? 12 : 1" maxlength="200" />
              <button type="button" class="acct-show" :aria-pressed="showPassword" @click="showPassword = !showPassword">{{ showPassword ? t('account.hide') : t('account.show') }}</button>
            </span>
          </label>
          <p v-if="needsPassword && newPassword" class="acct-hint">{{ t('account.passwordHint') }} <span v-if="password" aria-live="polite">{{ t('account.strength', { s: t('account.strengths.' + strength) }) }}</span></p>
          <p v-if="mode === 'signup' && account.billing" class="acct-hint acct-terms">
            <template v-for="(part, i) in agreeParts" :key="i"><a v-if="part === '{terms}'" :href="TERMS" target="_blank" rel="noopener">{{ t('account.terms') }}</a><a v-else-if="part === '{privacy}'" :href="PRIVACY" target="_blank" rel="noopener">{{ t('account.privacy') }}</a><template v-else>{{ part }}</template></template>
          </p>
          <label v-if="mode === 'delete'" class="acct-field">{{ t('account.typeDelete') }}
            <input v-model="confirmWord" autocomplete="off" required maxlength="20" />
          </label>
        </template>
        <p v-if="error" class="acct-error" role="alert">{{ error }}</p>
        <div class="acct-links">
          <button v-if="mode === 'signin'" type="button" class="link-btn" @click="go('forgot')">{{ t('account.forgot') }}</button>
          <button v-if="mode === 'signin'" type="button" class="link-btn" @click="go('link')">{{ t('account.useLink') }}</button>
          <button v-if="mode === 'signin' && account.mode === 'multi'" type="button" class="link-btn" @click="go('signup')">{{ t('account.makeOne') }}</button>
          <button v-if="mode === 'signup' || mode === 'forgot' || mode === 'link'" type="button" class="link-btn" @click="go('signin')">{{ t('account.haveOne') }}</button>
        </div>
      </div>
      <div v-if="!((mode === 'forgot' || mode === 'link') && sent)" class="tc-modal-actions">
        <button v-if="canClose" type="button" class="btn-ghost" @click="close">{{ t('common.cancel') }}</button>
        <button type="submit" class="btn-primary" :class="{ danger: mode === 'delete' }" :disabled="busy">{{ t('account.submit.' + mode) }}</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.acct-intro { font-size: 14px; color: var(--muted); line-height: 1.45; }
.acct-field { display: flex; flex-direction: column; gap: 5px; font: 600 13.5px/1.2 var(--font); color: var(--ink); }
.acct-field small { font-weight: 500; color: var(--muted); }
.acct-field input { font: 500 15px/1.3 var(--font); padding: 9px 11px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--surface); color: var(--ink); }
.acct-field input:focus { outline: 2px solid var(--signal); outline-offset: 1px; border-color: var(--signal); }
.acct-hint { font-size: 12.5px; color: var(--muted); margin-top: -4px; }
.acct-terms { margin-top: 2px; }
.acct-terms a { color: inherit; text-decoration: underline; }
.acct-error { font-size: 13.5px; color: #B42318; background: #FEF3F2; border: 1px solid #FECDCA; border-radius: 10px; padding: 8px 10px; }
.acct-sent { font-size: 14px; color: var(--green-ink); background: var(--green-soft); border-radius: 10px; padding: 10px 12px; }
.acct-links { display: flex; flex-wrap: wrap; gap: 6px 16px; }
.acct-pw { display: flex; gap: 6px; }
.acct-pw input { flex: 1; min-width: 0; }
.acct-show { font: 600 12.5px/1 var(--font); padding: 0 10px; border-radius: 9px; border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink); }
.btn-primary.danger { background: #B42318; }
.link-btn { font-size: 13.5px; color: var(--signal-ink); text-decoration: underline; text-underline-offset: 2px; }
.acct-google { justify-content: center; width: 100%; text-decoration: none; font-weight: 600; }
.acct-or { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 12.5px; margin: 2px 0; }
.acct-or::before, .acct-or::after { content: ''; flex: 1; height: 1px; background: var(--line); }
</style>
