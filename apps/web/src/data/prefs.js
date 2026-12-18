// The teacher's preferences, kept in sync with the settings document (sounds, time format, motion).
import { reactive, ref } from 'vue';
import { repo, store } from './repo.js';
import { setLocale } from '../kit/i18n.js';

export const prefs = reactive({ locale: 'en-CA', sounds: true, reducedMotion: 'system', timeFormat: '12h', weekStart: 1, tips: true, compactTools: false, dock: null });
/** True once the saved preferences have loaded (so nothing flashes with the defaults first). */
export const prefsReady = ref(false);

async function load() {
  try { Object.assign(prefs, (await repo.settings.get()).prefs); } catch (e) { console.error('[classroomstack] settings', e); }
  // The French home page (classroomstack.com/fr/) links here with ?lang=fr-CA: open in French and keep it,
  // as a tool opened on its own already does (SoloApp). The teacher can change it back in Settings.
  const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('lang');
  if ((asked === 'fr-CA' || asked === 'en-CA') && asked !== prefs.locale) {
    prefs.locale = asked;
    try { await repo.settings.update({ prefs: { locale: asked } }); } catch (e) { console.error('[classroomstack] settings', e); }
  }
  await setLocale(prefs.locale);
  prefsReady.value = true;
}
load();
store.subscribe((e) => {
  if (e.coll !== 'settings' || !e.doc) return;
  Object.assign(prefs, e.doc.prefs);
  setLocale(prefs.locale);
});

// the computer's own reduced-motion setting, kept up to date if it changes while the app is open
const systemCalm = ref(false);
if (typeof matchMedia === 'function') {
  const query = matchMedia('(prefers-reduced-motion: reduce)');
  systemCalm.value = query.matches;
  query.addEventListener?.('change', (e) => { systemCalm.value = e.matches; });
}

export function reducedMotion() {
  if (prefs.reducedMotion === 'on') return true;
  if (prefs.reducedMotion === 'off') return false;
  return systemCalm.value;
}
