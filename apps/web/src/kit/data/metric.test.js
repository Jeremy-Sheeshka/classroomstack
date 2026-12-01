import { describe, it, expect } from 'vitest';
import { tidy, shift, convert, chart } from './metric.js';

describe('the Metric converter', () => {
  it('reads numbers as teachers type them', () => {
    expect(tidy('2,50')).toBe('2.5');
    expect(tidy('007')).toBe('7');
    expect(tidy('.5')).toBe('0.5');
    expect(tidy('3.')).toBe('3');
    expect(tidy('abc')).toBe(null);
    expect(tidy('-2')).toBe(null);
  });
  it('moves the decimal point exactly', () => {
    expect(shift('2.5', 2)).toBe('250');
    expect(shift('2.5', -3)).toBe('0.0025');
    expect(shift('1250', -3)).toBe('1.25');
    expect(shift('0.1', 1)).toBe('1');
    expect(shift('0.07', 3)).toBe('70');
  });
  it('converts between units of a kind', () => {
    expect(convert('2.5', 'length', 'm', 'cm')).toBe('250');
    expect(convert('2.5', 'length', 'm', 'km')).toBe('0.0025');
    expect(convert('1500', 'mass', 'g', 'kg')).toBe('1.5');
    expect(convert('750', 'capacity', 'mL', 'L')).toBe('0.75');
    expect(convert('3', 'capacity', 'L', 'mL')).toBe('3000');
  });
  it('places the digits in the chart, the ones under the unit', () => {
    const c = chart('2.5', 'length', 'm');
    expect(c.ones).toBe(3);
    expect(c.cells.map((x) => x.digits)).toEqual(['', '', '', '2', '5', '0', '0']);
    const big = chart('12345', 'length', 'm');
    expect(big.cells.map((x) => x.digits)).toEqual(['12', '3', '4', '5', '0', '0', '0']);
    const tiny = chart('0.5', 'length', 'mm');
    expect(tiny.cells.at(-1)).toMatchObject({ digits: '0', frac: '5' });
  });
});
