// Offline support: once loaded, Classroom Stack keeps working without a network connection.
import { registerSW } from 'virtual:pwa-register';
import { toast } from './data/status.js';
import { t } from './kit/i18n.js';

export function setupOffline() {
  if (!('serviceWorker' in navigator)) return;
  const update = registerSW({
    onNeedRefresh() {
      toast(t('pwa.ready'), { actionLabel: t('pwa.update'), action: () => update(true), timeout: 0 });
    },
    onOfflineReady() {
      toast(t('pwa.offline'), { kind: 'success' });
    },
  });
}
