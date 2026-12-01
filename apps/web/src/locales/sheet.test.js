// W5-03: the French review sheet round trip: export, a reviewer's corrections, import; the result still
// passes the checks the locale tests make (same keys, same shapes, placeholders kept).
import { describe, it, expect } from 'vitest';
import enBase from './en-CA.js';
import enWidgets from './en-CA/widgets.js';
import frApp from './fr-CA/app.js';
import frWidgets from './fr-CA/widgets.js';
import phrases from './fr-CA/phrases.js';
import { rows, toCsv, fromCsv, parseCsv, applyCorrections, flatten } from './sheet.js';

const en = { ...enBase, widgets: { ...enBase.widgets, ...enWidgets } };
const fr = { ...frApp, widgets: frWidgets, phrases };

describe('the French review sheet', () => {
  it('has a row for every English text, with its French, and every phrase', () => {
    const rs = rows(en, fr);
    const keys = new Set(rs.map((r) => r.key));
    const covered = (k) => keys.has(k) || keys.has(k.replace(/\.(one|other)$/, '')) || keys.has(k + '.one') || keys.has(k + '.other');
    expect(Object.keys(flatten(en)).filter((k) => !covered(k))).toEqual([]);
    expect(rs.filter((r) => r.key.startsWith('phrases:'))).toHaveLength(Object.keys(phrases).length);
    expect(rs.find((r) => r.key === 'routines.ideas.home.title')).toEqual({ key: 'routines.ideas.home.title', english: 'Home time', french: 'Fin de la journée' });
    expect(rs.find((r) => r.key === 'phrases:Clock')).toMatchObject({ english: 'Clock', french: 'Horloge' });
    expect(rs.every((r) => r.french)).toBe(true); // nothing untranslated
  });
  it('round-trips through CSV with commas, quotes and line breaks, and applies corrections', () => {
    const rs = rows(en, fr);
    const sheet = parseCsv(toCsv(rs));
    expect(sheet[0]).toEqual(['Key', 'English', 'French', 'Correction', 'Notes']);
    expect(sheet.length).toBe(rs.length + 1);
    // a reviewer fills in three corrections (one breaks a placeholder) and saves the sheet
    const edited = sheet.map((r, i) => (i === 0 ? r : [...r.slice(0, 3), r[0] === 'routines.ideas.home.title' ? 'Fin de journée, "on range"' : r[0] === 'phrases:Clock' ? "L'horloge" : r[0] === 'routines.nextChip' ? 'Ensuite : {title}' : '', '']));
    const csv = edited.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');
    const corrections = fromCsv(csv);
    expect(corrections).toHaveLength(3);
    const { fr: next, applied, refused } = applyCorrections(fr, corrections);
    expect(applied.sort()).toEqual(['phrases:Clock', 'routines.ideas.home.title']);
    expect(refused).toEqual([{ key: 'routines.nextChip', why: 'keep the placeholders {time},{title}' }]);
    expect(next.routines.ideas.home.title).toBe('Fin de journée, "on range"');
    expect(next.phrases.Clock).toBe("L'horloge");
    expect(fr.phrases.Clock).toBe('Horloge'); // the original is untouched
    // what the locale tests check: the same keys, nothing new
    expect(Object.keys(flatten({ ...next, phrases: undefined })).sort()).toEqual(Object.keys(flatten({ ...fr, phrases: undefined })).sort());
  });
  it('reads a sheet saved with semicolons, and refuses one without the columns', () => {
    expect(fromCsv('Key;English;French;Correction\nhome.title;My Stacks;Mes piles;Mes piles à moi\n')).toEqual([{ key: 'home.title', correction: 'Mes piles à moi' }]);
    expect(() => fromCsv('a,b\n1,2')).toThrow(/Key and Correction/);
  });
});
