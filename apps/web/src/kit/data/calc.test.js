import { describe, it, expect } from 'vitest';
import { evaluate } from './calc.js';

describe('the Calculator', () => {
  it('works out sums in the right order, with brackets', () => {
    expect(evaluate('12 × 4 + 3')).toBe(51);
    expect(evaluate('12 × (4 + 3)')).toBe(84);
    expect(evaluate('100 ÷ 8')).toBe(12.5);
    expect(evaluate('20 − 5 − 3')).toBe(12);
    expect(evaluate('48 ÷ 4 ÷ 2')).toBe(6);
  });
  it('rounds away floating-point noise', () => {
    expect(evaluate('0.1 + 0.2')).toBe(0.3);
    expect(evaluate('1.1 × 3')).toBe(3.3);
    expect(evaluate('1 ÷ 3')).toBe(0.3333333333);
  });
  it('takes a minus sign in front, percent, decimal commas and keyboard signs', () => {
    expect(evaluate('−5 + 8')).toBe(3);
    expect(evaluate('3 × −2')).toBe(-6);
    expect(evaluate('50%')).toBe(0.5);
    expect(evaluate('200 × 15%')).toBe(30);
    expect(evaluate('2,5 × 2')).toBe(5);
    expect(evaluate('6*7-2/2')).toBe(41);
  });
  it('says nothing for an unfinished sum or ÷ 0', () => {
    expect(evaluate('12 +')).toBe(null);
    expect(evaluate('(3 + 4')).toBe(null);
    expect(evaluate('5 ÷ 0')).toBe(null);
    expect(evaluate('')).toBe(null);
    expect(evaluate('2 $ 3')).toBe(null);
  });
});
