// Interface text by key: English (en-CA) now, French (fr-CA) later. Missing words fall back to
// English, then to the key, so a gap shows on screen instead of breaking anything.
import { describe, it, expect, beforeEach } from 'vitest';
import { t, tl, tx, setLocale, currentLocale, useCatalogs, decimalMark } from './i18n.js';

beforeEach(async () => {
  useCatalogs({
    'en-CA': { nav: { stacks: 'My stacks' }, greet: 'Hello, {name}!', students: { one: '{n} student', other: '{n} students' }, steps: ['One', 'Two'] },
    'fr-CA': { nav: { stacks: 'Mes piles' }, students: { one: '{n} élève', other: '{n} élèves' }, phrases: { 'Timer': 'Minuterie' } },
  });
  await setLocale('en-CA');
});

describe('t', () => {
  it('finds text by key and fills in values', () => {
    expect(t('nav.stacks')).toBe('My stacks');
    expect(t('greet', { name: 'Div 9' })).toBe('Hello, Div 9!');
    expect(t('greet')).toBe('Hello, {name}!');
  });
  it('picks the plural form for a count', () => {
    expect(t('students', { n: 1 })).toBe('1 student');
    expect(t('students', { n: 24 })).toBe('24 students');
    expect(t('students', { n: 0 })).toBe('0 students');
  });
  it('uses the chosen language, falling back to English for missing words', async () => {
    await setLocale('fr-CA');
    expect(currentLocale()).toBe('fr-CA');
    expect(t('nav.stacks')).toBe('Mes piles');
    expect(t('students', { n: 1 })).toBe('1 élève');
    expect(t('students', { n: 0 })).toBe('0 élève'); // French counts zero as singular
    expect(t('greet', { name: 'Div 9' })).toBe('Hello, Div 9!');
  });
  it('a missing key shows the key, and an unknown language means English', async () => {
    expect(t('nope.missing')).toBe('nope.missing');
    await setLocale('xx-XX');
    expect(currentLocale()).toBe('en-CA');
  });
  it('lists come back as copies, in English when missing', async () => {
    const a = tl('steps');
    expect(a).toEqual(['One', 'Two']);
    a.push('Three');
    expect(tl('steps')).toEqual(['One', 'Two']);
    await setLocale('fr-CA');
    expect(tl('steps')).toEqual(['One', 'Two']);
    expect(tl('nope')).toEqual([]);
  });
  it('translates text that lives with its data by its English', async () => {
    expect(tx('Timer')).toBe('Timer');
    await setLocale('fr-CA');
    expect(tx('Timer')).toBe('Minuterie');
    expect(tx('Stopwatch')).toBe('Stopwatch'); // not translated yet: stays English
    expect(tx('')).toBe('');
  });
});

describe('decimalMark', () => {
  it('is a point in English and a comma in French', async () => {
    expect(decimalMark()).toBe('.');
    await setLocale('fr-CA');
    expect(decimalMark()).toBe(',');
  });
});
