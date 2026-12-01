// The teacher's account, when Classroom Stack runs on a server (Pro, or self-hosted). On the free
// site there is no server: the status is 'none' and nothing about accounts shows.
//   status: checking | none | setup (single mode, no owner yet) | signed-out | signed-in
// The last account is remembered on this computer, so a teacher who opens the app offline keeps
// working (and syncs when the connection comes back).
import { reactive } from 'vue';

const REMEMBER = 'classroomstack.account';
export const account = reactive({ status: 'checking', user: null, workspaceId: null, mode: null, billing: false, google: false, plan: null, offline: false, joinUrl: null });
/** Sync's state, for the interface (data/sync.js does the work; it loads only on a server).
 *  status: off | syncing | synced | offline | error;  decision: null | 'merge' | 'other-account' */
export const sync = reactive({ status: 'off', pending: 0, queued: false, lastSyncedAt: null, decision: null, localCount: 0 });
/** The word for the sub-nav: synced only when nothing is waiting. */
export const syncWord = () => (account.offline || sync.status === 'offline' ? 'offline' : sync.pending > 0 || sync.queued || sync.status === 'syncing' ? 'syncing' : sync.status);
/** Which account dialog is open: null | signin | signup | setup | forgot | reset (with the emailed token). */
export const accountUi = reactive({ open: null, token: null, forced: false });
export function openAccount(mode, token = null, forced = false) { accountUi.open = mode; accountUi.token = token; accountUi.forced = forced; }

export class ApiError extends Error {
  constructor(status, code, message, data = null) { super(message); this.name = 'ApiError'; this.status = status; this.code = code; this.data = data; }
}

/** Call the server's API. Throws ApiError for an answer with an error, TypeError when offline. */
export async function api(method, path, body) {
  const res = await fetch('/api/v1' + path, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'content-type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = (res.headers.get('content-type') || '').includes('application/json') ? await res.json().catch(() => null) : null;
  if (!json) throw new ApiError(res.status, 'no_server', 'There is no Classroom Stack server here.');
  if (!res.ok) throw new ApiError(res.status, json.error && json.error.code, (json.error && json.error.message) || 'Something went wrong.', json);
  return json;
}

const remembered = () => { try { return JSON.parse(localStorage.getItem(REMEMBER) || 'null'); } catch { return null; } };
const remember = (v) => { try { if (v) localStorage.setItem(REMEMBER, JSON.stringify(v)); else localStorage.removeItem(REMEMBER); } catch { /* private window */ } };

function signedIn(me) {
  Object.assign(account, { status: 'signed-in', user: me.user, workspaceId: me.workspace.id, mode: me.mode, billing: !!me.billing, plan: me.plan || null, offline: false, joinUrl: me.joinUrl || null });
  if (me.mustChangePassword) openAccount('change', null, true); // a password the server's admin made: choose your own
  remember({ user: me.user, workspaceId: me.workspace.id, mode: me.mode, billing: !!me.billing, plan: me.plan || null });
}

/** Can this account use something that comes with Pro (live polls, sharing)? Self-hosting: always. */
export const allows = (what) => !account.plan || !!account.plan[what];

/** Off to Stripe's page to pay for Pro (the hosted service); Stripe brings the teacher back. */
export async function startCheckout(interval) {
  const { url } = await api('POST', '/billing/checkout', { interval });
  location.href = url;
}
/** Stripe's page to change the card, switch monthly/yearly, or cancel. */
export async function openPortal() {
  const { url } = await api('POST', '/billing/portal');
  location.href = url;
}

/** Find out whether there's a server, and who is signed in. A server marks the page it serves; the
 *  free static site has no mark, so nothing is asked of a server that isn't there. */
export async function checkAccount() {
  const mark = typeof document !== 'undefined' && document.querySelector('meta[name="classroomstack-server"]');
  // The classroom launcher (npm run classroom) switches http://localhost:4173 between the app alone and
  // the full server, and a page from this browser's offline copy has no mark: on localhost, ask anyway.
  const local = location.hostname === 'localhost';
  if (!mark && !local) { account.status = 'none'; return; }
  account.mode = mark ? mark.getAttribute('content') || null : null;
  try {
    signedIn(await api('GET', '/auth/me'));
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.code === 'no_server') { account.status = 'none'; remember(null); }
      else {
        account.status = e.code === 'setup_needed' ? 'setup' : 'signed-out';
        account.mode = (e.data && e.data.mode) || account.mode;
        account.billing = !!(e.data && e.data.billing); // the paid service: sign-up agrees to its terms
        account.google = !!(e.data && e.data.google); // this server offers sign-in with Google
        account.joinUrl = (e.data && e.data.joinUrl) || null; // a classroom network: where students join
      }
      return;
    }
    // offline: carry on as the remembered account, if there is one
    const last = remembered();
    if (last) Object.assign(account, { status: 'signed-in', ...last, offline: true });
    else account.status = 'none';
  }
}

export async function signIn(email, password) { signedIn(await api('POST', '/auth/signin', { email, password })); }
export async function signUp(email, password, name) { signedIn(await api('POST', '/auth/signup', { email, password, name })); }
export async function setUp(email, password, name) { signedIn(await api('POST', '/auth/setup', { email, password, name })); }
export async function requestReset(email) { await api('POST', '/auth/reset/request', { email }); }
export async function requestSignInLink(email) { await api('POST', '/auth/link/request', { email }); }
export async function signInWithLink(token) { signedIn(await api('POST', '/auth/link', { token })); }
export async function resetPassword(token, password) { signedIn(await api('POST', '/auth/reset', { token, password })); }

export async function changePassword(current, password) { signedIn(await api('POST', '/auth/password', { current, password })); }

/** Delete the account on the server. This browser keeps its copy of the work, no longer linked. */
export async function deleteAccount(password, confirm) {
  await api('POST', '/account/delete', { password, confirm });
  Object.assign(account, { status: account.mode === 'single' ? 'setup' : 'signed-out', user: null, plan: null });
  remember(null);
  try { localStorage.removeItem('classroomstack.linked'); } catch { /* private window */ }
  await (await import('./sync.js')).unlink();
}

export async function signOut() {
  try { await api('POST', '/auth/signout'); } catch { /* offline: the cookie is cleared next time */ }
  Object.assign(account, { status: 'signed-out', user: null });
  remember(null);
}

/** The session ended on the server (expired, or signed out elsewhere). */
export function sessionEnded() {
  if (account.status === 'signed-in') Object.assign(account, { status: 'signed-out', user: null });
  remember(null);
}
