// The French review sheet (W5-03): every French phrase beside its English, as rows a French-speaking
// teacher can correct in a spreadsheet (CSV), and the way back: corrections applied to the French.
//   rows(en, fr)              → [{ key, english, french }] for every piece of text
//   toCsv(rows) / fromCsv(t)  → the sheet (key, English, French, Correction, Notes) and back
//   applyCorrections(fr, rs)  → the French with corrections in, refusing any that change its shape
// Keys: "home.title", plurals "home.screens.one", list items "tips.list.3", data phrases "phrases:<English>".

/** Every piece of text in a catalogue, by key (plural forms and list items each a row of their own). */
export function flatten(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out[key] = v;
    else if (Array.isArray(v)) v.forEach((x, i) => { if (typeof x === 'string') out[`${key}.${i}`] = x; });
    else if (v && typeof v === 'object') Object.assign(out, flatten(v, key));
  }
  return out;
}

const PLURAL = /\.(zero|one|two|few|many|other)$/;

/**
 * The rows of the sheet: English and French side by side, in the English order, then the phrases.
 * French sometimes needs plural forms where English doesn't ("{n} of {total} here"), or the other way
 * round: each French form gets its row, beside the English it translates.
 */
export function rows(en, fr) {
  const e = flatten({ ...en, phrases: undefined });
  const f = flatten({ ...fr, phrases: undefined });
  const fKeys = Object.keys(f);
  const out = [], seen = new Set();
  const add = (key, english) => { if (!seen.has(key)) { seen.add(key); out.push({ key, english, french: f[key] ?? '' }); } };
  for (const [key, english] of Object.entries(e)) {
    const plural = PLURAL.exec(key);
    const base = plural ? key.slice(0, -plural[0].length) : key;
    if (key in f) add(key, english);
    else if (plural && base in f) add(base, e[base + '.other'] ?? english); // French says it in one form
    else {
      const forms = plural ? [] : fKeys.filter((k) => k.startsWith(key + '.') && PLURAL.test(k) && k.slice(key.length + 1).indexOf('.') < 0);
      if (forms.length) forms.forEach((k) => add(k, english)); else add(key, english); // or not translated yet
    }
  }
  for (const [english, french] of Object.entries(fr.phrases || {})) out.push({ key: 'phrases:' + english, english, french });
  return out;
}

const cell = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const HEADER = ['Key', 'English', 'French', 'Correction', 'Notes'];
export function toCsv(rs) {
  return '\ufeff' + [HEADER, ...rs.map((r) => [r.key, r.english, r.french, r.correction || '', r.notes || ''])].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Read a CSV (as saved by LibreOffice, Excel or Google Sheets): rows of cells, quotes and newlines handled. */
export function parseCsv(text) {
  const out = [];
  let row = [], field = '', quoted = false;
  const s = text.replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { field += '"'; i++; } else if (ch === '"') quoted = false; else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',' || ch === ';') { row.push(field); field = ''; } // some French spreadsheets save with ;
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(field); out.push(row); row = []; field = ''; }
    else field += ch;
  }
  if (field || row.length) { row.push(field); out.push(row); }
  return out.filter((r) => r.some((c) => c.trim()));
}

/** The corrections in a sheet: [{ key, correction }] for rows whose Correction cell has something. */
export function fromCsv(text) {
  const [head, ...body] = parseCsv(text);
  const col = (name) => head.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
  const k = col('Key'), c = col('Correction');
  if (k < 0 || c < 0) throw new Error('This sheet has no Key and Correction columns.');
  return body.map((r) => ({ key: (r[k] || '').trim(), correction: (r[c] || '').trim() })).filter((r) => r.key && r.correction);
}

/** Apply corrections to the French catalogue (app and widgets) and phrases. Returns { fr, applied, refused }. */
export function applyCorrections(fr, corrections) {
  const next = structuredClone(fr);
  const applied = [], refused = [];
  for (const { key, correction } of corrections) {
    if (key.startsWith('phrases:')) {
      const english = key.slice(8);
      if (!next.phrases || !(english in next.phrases)) { refused.push({ key, why: 'no such phrase' }); continue; }
      next.phrases[english] = correction;
      applied.push(key);
      continue;
    }
    const parts = key.split('.');
    let o = next;
    for (const p of parts.slice(0, -1)) o = o && typeof o === 'object' ? o[p] : undefined;
    const last = parts[parts.length - 1];
    const holder = Array.isArray(o) ? o : o && typeof o === 'object' ? o : null;
    if (!holder || typeof holder[last] !== 'string') { refused.push({ key, why: 'no such text' }); continue; }
    // placeholders like {n} must stay, or the app would show a gap
    const need = (holder[last].match(/\{\w+\}/g) || []).sort().join();
    const have = (correction.match(/\{\w+\}/g) || []).sort().join();
    if (need !== have) { refused.push({ key, why: `keep the placeholders ${need || '(none)'}` }); continue; }
    holder[last] = correction;
    applied.push(key);
  }
  return { fr: next, applied, refused };
}
