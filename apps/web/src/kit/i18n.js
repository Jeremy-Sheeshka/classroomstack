// Interface text by key, in the teacher's language: English (en-CA) now, French (fr-CA) in W3-23.
//   t('home.title')  ·  t('home.screens', { n: 3 })  ·  t('find.nothing', { q })
// Plural entries are { one, other } (chosen with Intl.PluralRules). Missing words fall back to
// English, then to the key itself, so a gap shows on screen rather than breaking anything.
import { reactive } from 'vue';
import enCA from '../locales/en-CA.js';

let catalogs = { 'en-CA': enCA };
const loaders = { 'fr-CA': () => import('../locales/fr-CA.js') };
const state = reactive({ locale: 'en-CA', rev: 0 });

const lookup = (cat, key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), cat);

export function t(key, params = {}) {
  void state.rev; // text that arrives later (the widgets' own) shows without a reload
  let msg = lookup(catalogs[state.locale], key);
  if (msg === undefined) msg = lookup(catalogs['en-CA'], key);
  if (msg === undefined) return key;
  if (msg && typeof msg === 'object' && 'other' in msg) msg = msg[new Intl.PluralRules(state.locale).select(Number(params.n) || 0)] ?? msg.other;
  return String(msg).replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m));
}

/**
 * Text that lives with its data (tool names and descriptions, settings labels, undo labels for tools):
 * the English is the key, and other languages translate it in their `phrases` table.
 */
export function tx(english) {
  if (!english || state.locale === 'en-CA') return english;
  const p = catalogs[state.locale] && catalogs[state.locale].phrases;
  return (p && p[english]) || english;
}

/** A list from the catalogue (preset steps, sample prompts), in the current language or English. */
export function tl(key) {
  void state.rev;
  const v = lookup(catalogs[state.locale], key) ?? lookup(catalogs['en-CA'], key);
  return Array.isArray(v) ? [...v] : [];
}

let widgetText = null;
/**
 * The widgets' own English text (locales/en-CA/widgets.js) loads with the first widget, so the first
 * screen doesn't carry it; widgets.js waits for it before showing any widget. (French arrives whole.)
 */
export function loadWidgetText() {
  widgetText ||= import('../locales/en-CA/widgets.js').then((m) => {
    const en = catalogs['en-CA'];
    catalogs = { ...catalogs, 'en-CA': { ...en, widgets: { ...en.widgets, ...m.default } } };
    state.rev++;
  }).catch((e) => { widgetText = null; throw e; });
  return widgetText;
}

export async function setLocale(locale) {
  if (!catalogs[locale] && loaders[locale]) catalogs = { ...catalogs, [locale]: (await loaders[locale]()).default };
  state.locale = catalogs[locale] ? locale : 'en-CA';
  if (typeof document !== 'undefined') document.documentElement.lang = state.locale;
}
export const currentLocale = () => state.locale;

const marks = {};
/** The decimal mark in the current language: '.' in English, ',' in French (00:12.3 or 00:12,3). */
export function decimalMark() {
  const loc = state.locale;
  return marks[loc] || (marks[loc] = (1.5).toLocaleString(loc).charAt(1));
}

/** Tests only: swap in small catalogues. */
export function useCatalogs(c) { catalogs = c; }
