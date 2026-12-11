import { createApp, defineAsyncComponent, watchEffect } from 'vue';
import ToolboxHome from './components/ToolboxHome.vue';
import './styles/global.css';
import { loadPalette, applyPalette } from './palette.js';
import { setupOffline } from './pwa.js';
import { reportUnexpected, status } from './data/status.js';
import { loadFonts } from './fonts.js';
import './data/autoBackup.js'; // daily backups into the chosen folder, when one is set (never for a tool on its own: its database has no folder)
import { account, checkAccount } from './data/account.js';
import { isClassroomTool } from '@classroomstack/catalog';
import { solo } from './data/repo.js';
import { vKeepTyping } from './kit/keepTyping.js';
import { reducedMotion } from './data/prefs.js';

loadFonts();
applyPalette(loadPalette());
const params = new URLSearchParams(location.search);
// a link to a tool this saved copy of the app doesn't have yet (one added since): see setupOffline
const asked = params.get('solo') || params.get('add');
const newToolAt = asked && !isClassroomTool(asked) ? location.href : null;
const workspace = ['workspace', 'add', 'projector', 'share', 'team', 'reset', 'signin', 'google'].some(key => params.has(key));
const root = solo ? defineAsyncComponent(() => import('./SoloApp.vue'))
  : workspace ? defineAsyncComponent(() => import('./App.vue')) : ToolboxHome;
const app = createApp(root);
// Anything a widget's own safety net (WidgetBoundary) or a save (act) didn't catch ends up here.
app.config.errorHandler = (err, _instance, info) => {
  console.error('[classroomstack] unexpected error', err, info);
  reportUnexpected(err);
};
app.directive('keep-typing', vKeepTyping); // one-way text fields keep what's being typed through a redraw
app.mount('#app');
// <html data-save-state="idle|busy">: whether every change has reached storage (tests wait on it).
watchEffect(() => { document.documentElement.dataset.saveState = status.saving || status.pending ? 'busy' : 'idle'; });
// <html class="calm">: reduced motion, from the computer's setting or Settings → Motion (global.css)
watchEffect(() => { document.documentElement.classList.toggle('calm', reducedMotion()); });
window.addEventListener('unhandledrejection', (e) => {
  const name = e.reason && e.reason.name;
  if (name === 'AbortError' || name === 'NotAllowedError') return; // a blocked sound or fullscreen request: nothing to fix
  console.error('[classroomstack] unhandled', e.reason);
  reportUnexpected(e.reason);
});
window.addEventListener('error', (e) => {
  if (!e.error) return; // resource load errors (a missing picture) aren't bugs
  console.error('[classroomstack] uncaught', e.error);
  reportUnexpected(e.error);
});
// After a new version goes live, a page opened before it can ask for a part of the app that the new
// version replaced. Load the page once more so it picks up the new version (once per tab).
// Offline, a reload can't fetch anything (it would end on the browser's offline page): the tool that couldn't
// load says so instead, and everything already open keeps working.
window.addEventListener('vite:preloadError', (event) => {
  if (navigator.onLine === false) return;
  const key = 'classroomstack.reloadedForNewVersion';
  try {
    if (sessionStorage.getItem(key)) return; // already tried in this tab: let the error show
    sessionStorage.setItem(key, '1');
  } catch { return; } // no session storage: don't risk reloading over and over
  event.preventDefault();
  location.reload();
});
setupOffline({ newToolAt });
// Older saved live activities and the optional workspace can use a school server.
if (solo && !isClassroomTool(solo)) checkAccount();
else if (workspace && !solo) checkAccount().then(() => {
  let linked = null;
  try { linked = localStorage.getItem('classroomstack.linked'); } catch { /* private window */ }
  if (account.status !== 'none' || linked) import('./data/sync.js').then((m) => m.startSync().then(() => m.connect()));
});
