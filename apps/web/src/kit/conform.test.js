// Saved widget data can be the wrong shape (an old version, a damaged import, a hand-edited backup).
// conform() keeps each saved value only when it has the same kind of value as the widget's default.
import { describe, it, expect } from 'vitest';
import { conform } from './conform.js';

describe('conform', () => {
  const defaults = { jobs: ['Lights'], rotation: 0, title: 'Jobs', on: false, colours: { a: 1 }, fileId: null };

  it('keeps values of the right kind', () => {
    const data = { jobs: ['Door', 'Plants'], rotation: 2, title: 'Helpers', on: true, colours: { b: 2 }, fileId: 'f1' };
    expect(conform(defaults, data)).toEqual(data);
  });

  it('drops values of the wrong kind, so the widget uses its default instead', () => {
    expect(conform(defaults, { jobs: 7, rotation: 'two', title: ['x'], on: 'yes', colours: [1, 2] })).toEqual({});
    expect(conform(defaults, { rotation: Number.NaN })).toEqual({});
    expect(conform(defaults, { rotation: Infinity })).toEqual({});
  });

  it('a default of null accepts anything except undefined', () => {
    expect(conform({ hour24: null }, { hour24: true })).toEqual({ hour24: true });
    expect(conform({ hour24: null }, { hour24: null })).toEqual({ hour24: null });
    expect(conform({ hour24: null }, {})).toEqual({});
  });

  it('keeps only the keys the widget knows', () => {
    expect(conform({ a: 1 }, { a: 2, b: 3 })).toEqual({ a: 2 });
  });

  it('copes with no data at all', () => {
    expect(conform(defaults, undefined)).toEqual({});
    expect(conform(defaults, null)).toEqual({});
  });
});
