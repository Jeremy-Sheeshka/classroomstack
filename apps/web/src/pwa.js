// Offline support: once loaded, Classroom Stack keeps working without a network connection.
import { registerSW } from 'virtual:pwa-register';
import { toast } from './data/status.js';
import { t } from './kit/i18n.js';

// A new version waits for the teacher's go (a toast), so a lesson is never reloaded under them. One exception:
// newToolAt is the address the page just opened at when it asked for a tool this saved copy doesn't have (the
// website links to tools added since). The tool is in the new version, so that opens at once, at that address
// (?add= links rewrite it). Only in the first half minute: later, the teacher may be working, so it's the toast.
export function setupOffline({ newToolAt = null } = {}) {
  if (!('serviceWorker' in navigator)) return;
  const until = Date.now() + 30000;
  const update = registerSW({
    onNeedRefresh() {
      if (newToolAt && Date.now() < until) {
        window.history.replaceState(window.history.state, '', newToolAt);
        update(true);
        return;
      }
      toast(t('pwa.ready'), { actionLabel: t('pwa.update'), action: () => update(true), timeout: 0 });
    },
    onOfflineReady() {
      toast(t('pwa.offline'), { kind: 'success' });
    },
    onRegisteredSW(_url, registration) {
      if (newToolAt && registration) registration.update(); // look for the new version now, not at the next visit
    },
  });
}
