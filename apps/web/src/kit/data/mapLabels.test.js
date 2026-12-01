import { describe, it, expect } from 'vitest';
import { fitLabel, placeLabels } from './mapLabels.js';

describe('fitLabel', () => {
  it('a short name in a big country: one line, as big as labels go', () => {
    expect(fitLabel(60, 'France')).toEqual({ lines: ['France'], size: 21 });
  });
  it('a long name breaks onto two lines at the space nearest its middle', () => {
    expect(fitLabel(23, 'United Kingdom').lines).toEqual(['United', 'Kingdom']);
    expect(fitLabel(21, 'Bosnia and Herzegovina').lines).toEqual(['Bosnia and', 'Herzegovina']);
  });
  it('a hyphen stays on the first line', () => {
    expect(fitLabel(14, 'Bosnie-Herzégovine').lines).toEqual(['Bosnie-', 'Herzégovine']);
  });
  it('a name that fits stays on one line, smaller in a smaller country', () => {
    const big = fitLabel(40, 'Belarus'), small = fitLabel(14, 'Belgium');
    expect(big.lines).toEqual(['Belarus']);
    expect(small.lines).toEqual(['Belgium']);
    expect(small.size).toBeLessThan(big.size);
  });
});

describe('placeLabels', () => {
  const region = (id, x, y, room, extra = {}) => ({ id, label: [x, y], room, ...extra });
  const names = { FR: 'France', LU: 'Luxembourg', MC: 'Monaco', DE: 'Germany', BE: 'Belgium' };
  const textOf = (r) => names[r.id];

  it('names where they fit, the code where they do not, nothing for a dot', () => {
    const got = placeLabels([region('FR', 300, 500, 60), region('LU', 700, 100, 4), region('MC', 900, 900, 0.4, { dot: [900, 900] })], textOf);
    expect(got.get('FR').lines).toEqual(['France']);
    expect(got.get('LU').lines).toEqual(['LU']);
    expect(got.has('MC')).toBe(false);
  });
  it('a label that would sit on a bigger country\'s becomes its code, or is left off', () => {
    const got = placeLabels([region('DE', 400, 400, 44), region('BE', 400, 404, 14)], textOf);
    expect(got.get('DE').lines).toEqual(['Germany']);
    expect(got.has('BE') ? got.get('BE').lines : []).not.toContain('Belgium');
  });
  it('labels apart from one another all keep their names', () => {
    const got = placeLabels([region('DE', 400, 400, 44), region('BE', 200, 600, 14)], textOf);
    expect(got.get('BE').lines).toEqual(['Belgium']);
  });
  it('codes only, when asked', () => {
    const got = placeLabels([region('FR', 300, 500, 60)], (r) => r.id);
    expect(got.get('FR').lines).toEqual(['FR']);
  });
});
