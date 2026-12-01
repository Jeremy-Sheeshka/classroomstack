// Every t('key') in the app has English text, and French never has a key English lacks.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import enBase from './en-CA.js';
import enWidgets from './en-CA/widgets.js';
import frCA from './fr-CA.js';
import { TOOLS, TOOL_CATEGORIES } from '@classroomstack/catalog';
import { STARTER_TEMPLATES } from '@classroomstack/templates';
import { SETTINGS_BY_TYPE, COMMON_FIELDS } from '../widgetSettings.js';
import { TEMPLATE_CATEGORIES } from '../templates.js';
import { PALETTE_FIELDS } from '../palette.js';
import { LEFT_OUT } from '@classroomstack/core/legacy';

const SRC = fileURLToPath(new URL('..', import.meta.url));
// English comes in two parts: the app's text, and the widgets' own (loaded with the widgets)
const enCA = { ...enBase, widgets: { ...enBase.widgets, ...enWidgets } };
const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.(vue|js)$/.test(f) && !f.endsWith('.test.js') ? [p] : [];
});
const has = (cat, key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), cat) !== undefined;
const keysOf = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) && !('other' in v) ? keysOf(v, pre + k + '.') : [pre + k]));

describe('locales', () => {
  it('every key used with t() exists in English', () => {
    const missing = [];
    for (const f of files(SRC)) {
      for (const m of readFileSync(f, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z][\w.]*)'/g)) {
        const key = m[1].endsWith('.') ? m[1].slice(0, -1) : m[1]; // 'tips.list.' + i: the list must exist
        if (!has(enCA, key)) missing.push(`${m[1]} (${f.replace(SRC, '')})`);
      }
    }
    expect(missing).toEqual([]);
  });
  it('French has no keys that English lacks', () => {
    expect(keysOf(frCA).filter((k) => !k.startsWith('phrases.') && !has(enCA, k))).toEqual([]);
  });
  it('French covers every English key', () => {
    expect(keysOf(enCA).filter((k) => !has(frCA, k))).toEqual([]);
  });
  it('lists have the same length in both languages (days, solfège, pictures for letters)', () => {
    const lists = [];
    const walk = (e, f, path) => {
      if (Array.isArray(e)) { if (!Array.isArray(f) || (e.length !== f.length && !/sample|starter|prompts|List|defaults|choices|stationsDefault|steps/.test(path))) lists.push(`${path}: ${e.length} vs ${f ? f.length : 'none'}`); return; }
      if (e && typeof e === 'object') for (const k of Object.keys(e)) walk(e[k], f ? f[k] : undefined, path ? path + '.' + k : k);
    };
    walk(enCA, frCA, '');
    expect(lists).toEqual([]);
  });
  it('French entries keep the shape of the English: text, a count with plural forms, or a list', () => {
    const plural = (v) => v && typeof v === 'object' && !Array.isArray(v) && typeof v.other === 'string';
    const odd = [];
    const walk = (e, f, path) => {
      if (f === undefined) return;
      if (typeof e === 'string') {
        // French may need plural forms where English doesn't (the teaching clock's hours), but only
        // for text that takes a value; a plain label must stay plain
        if (!(typeof f === 'string' || (plural(f) && /\{\w+\}/.test(e)))) odd.push(`${path}: text in English`);
      } else if (plural(e)) {
        if (!plural(f)) odd.push(`${path}: a count in English, so French needs { one, other } (0 and 1 are singular)`);
      } else if (Array.isArray(e)) {
        if (!Array.isArray(f)) odd.push(`${path}: a list in English`);
      } else if (e && typeof e === 'object') {
        if (!f || typeof f !== 'object' || Array.isArray(f)) odd.push(`${path}: a section in English`);
        else for (const k of Object.keys(e)) walk(e[k], f[k], path ? path + '.' + k : k);
      }
    };
    walk(enCA, frCA, '');
    expect(odd).toEqual([]);
  });
  it('every bit of data text (tool names, settings labels, template names) has a French phrase, and none is stale', () => {
    const english = dataPhrases();
    expect(english.filter((x) => !(x in frCA.phrases))).toEqual([]);
    expect(Object.keys(frCA.phrases).filter((x) => !english.includes(x))).toEqual([]);
  });
  it('no component has English typed straight into aria-label, placeholder or title', () => {
    const found = [];
    for (const f of files(SRC).filter((x) => x.endsWith('.vue'))) {
      for (const m of readFileSync(f, 'utf8').matchAll(/ (aria-label|placeholder|title)="([A-Z][a-z]+(?: [A-Za-z]+)*)"/g)) found.push(`${f.replace(SRC, '')}: ${m[1]}="${m[2]}"`);
    }
    expect(found).toEqual([]);
  });
});

/** The English that tx() translates: everything shown from the catalog, settings and templates. */
function dataPhrases() {
  const out = new Set();
  for (const t of TOOLS) if (t.status !== 'planned') { out.add(t.name); out.add(t.description); }
  for (const c of TOOL_CATEGORIES) out.add(c.label);
  for (const f of [...Object.values(SETTINGS_BY_TYPE).flat(), ...COMMON_FIELDS]) {
    out.add(f.label);
    for (const o of f.options || []) out.add(typeof o === 'object' ? o.label : o);
  }
  for (const c of TEMPLATE_CATEGORIES) out.add(c.label);
  for (const t of STARTER_TEMPLATES) { out.add(t.name); out.add(t.description); templateText(t.payload, out); }
  for (const f of PALETTE_FIELDS) out.add(f.label);
  // what the old-app import leaves out, by kind
  for (const reason of Object.values(LEFT_OUT)) out.add(reason);
  for (const name of ['Signal blue', 'Indigo', 'Sky blue', 'Ocean']) out.add(name); // the old Theme widget's colours
  return [...out].filter(Boolean);
}

/** The words inside a starter template (titles, text, labels, questions), which localPayload() translates. */
function templateText(v, out) {
  if (typeof v === 'string') { if ((/^[A-Z0-9"'(]/.test(v) || /\s/.test(v)) && !/^#[0-9a-f]{3,8}$/i.test(v)) out.add(v); return; }
  if (Array.isArray(v)) { v.forEach((x) => templateText(x, out)); return; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'type' && k !== 'format') templateText(x, out);
}
