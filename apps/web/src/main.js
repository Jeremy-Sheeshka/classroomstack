import { createApp, defineAsyncComponent, watchEffect } from 'vue';
import App from './App.vue';
import './styles/global.css';
import { loadPalette, applyPalette } from './palette.js';
import { setupOffline } from './pwa.js';
import { reportUnexpected, status } from './data/status.js';
import { loadFonts } from './fonts.js';
import './data/autoBackup.js'; // daily backups into the chosen folder, when one is set (never for a tool on its own: its database has no folder)
import { account, checkAccount } from './data/account.js';
import { solo } from './data/repo.js';
import { vKeepTyping } from './kit/keepTyping.js';
import { reducedMotion } from './data/prefs.js';

loadFonts();
applyPalette(loadPalette());
// ?solo=<tool>: just that tool, full screen, with its own storage (SoloApp.vue)
const app = createApp(solo ? defineAsyncComponent(() => import('./SoloApp.vue')) : App);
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
setupOffline();
// On a Classroom Stack server (Pro or self-hosted), sign-in and sync. The free site has no server,
// so this stays asleep there (and doesn't even load the sync code). A tool on its own keeps to itself
// (no sync), but asks who's signed in, so its live parts work there too (voting on a poll from
// students' devices, exit tickets, the Class quiz).
if (solo) checkAccount();
else checkAccount().then(() => {
  let linked = null;
  try { linked = localStorage.getItem('classroomstack.linked'); } catch { /* private window */ }
  if (account.status !== 'none' || linked) import('./data/sync.js').then((m) => m.startSync().then(() => m.connect()));
});
