// Activity data: Dolch sight words, math fact decks, Canadian money.
import { describe, it, expect } from 'vitest';
import { DOLCH } from './dolch.js';
import { factsDeck } from './facts.js';
import { DENOMINATIONS, roundCash, formatMoney, makeChange, totalOf, smallerChange } from './money.js';

describe('Dolch sight words (public domain, 1936/1948)', () => {
  it('has the usual list sizes, with no repeats inside a list', () => {
    const sizes = Object.fromEntries(Object.entries(DOLCH).map(([k, v]) => [k, v.words.length]));
    expect(sizes).toEqual({ preprimer: 40, primer: 52, first: 41, second: 46, third: 41, nouns: 95 });
    for (const l of Object.values(DOLCH)) expect(new Set(l.words).size).toBe(l.words.length);
  });
  it('has 220 service words with no word in two levels', () => {
    const service = ['preprimer', 'primer', 'first', 'second', 'third'].flatMap((k) => DOLCH[k].words);
    expect(service.length).toBe(220);
    expect(new Set(service).size).toBe(220);
  });
});

describe('math fact decks', () => {
  it('addition 0-10 has every pair, each answer right', () => {
    const d = factsDeck({ op: 'add', min: 0, max: 10 });
    expect(d.length).toBe(121);
    for (const c of d) { const [a, b] = c.front.split(' + ').map(Number); expect(Number(c.back)).toBe(a + b); }
  });
  it('subtraction undoes addition, never below zero', () => {
    const d = factsDeck({ op: 'sub', min: 0, max: 10 });
    expect(d.length).toBe(121);
    for (const c of d) { const [a, b] = c.front.split(' − ').map(Number); expect(Number(c.back)).toBe(a - b); expect(a - b).toBeGreaterThanOrEqual(0); }
  });
  it('multiplication and division 1-12', () => {
    expect(factsDeck({ op: 'mul', min: 1, max: 12 }).length).toBe(144);
    const div = factsDeck({ op: 'div', min: 1, max: 12 });
    expect(div.length).toBe(144);
    for (const c of div) { const [a, b] = c.front.split(' ÷ ').map(Number); expect(a / b).toBe(Number(c.back)); }
  });
  it('division never divides by zero', () => {
    expect(factsDeck({ op: 'div', min: 0, max: 3 }).every((c) => !c.front.endsWith('÷ 0'))).toBe(true);
  });
});

describe('Canadian money', () => {
  it('coins from 5¢ to $2 and bills from $5 to $100, no penny', () => {
    expect(DENOMINATIONS.map((d) => d.cents)).toEqual([5, 10, 25, 100, 200, 500, 1000, 2000, 5000, 10000]);
  });
  it('cash totals round to the nearest 5 cents', () => {
    const cases = { 100: 100, 101: 100, 102: 100, 103: 105, 104: 105, 105: 105, 106: 105, 107: 105, 108: 110, 109: 110 };
    for (const [c, r] of Object.entries(cases)) expect(roundCash(Number(c))).toBe(r);
  });
  it('formats in Canadian English', () => {
    expect(formatMoney(0)).toBe('$0.00');
    expect(formatMoney(345)).toBe('$3.45');
    expect(formatMoney(123456)).toBe('$1,234.56');
  });
  it('adds up what is on the mat', () => {
    expect(totalOf([{ kind: 200 }, { kind: 25 }, { kind: 25 }, { kind: 10 }])).toBe(260);
  });
  it('makes change for cash with the fewest pieces, after rounding the price', () => {
    expect(makeChange({ paid: 2000, price: 1373 })).toEqual({ price: 1375, change: 625, pieces: [500, 100, 25] });
    expect(makeChange({ paid: 500, price: 500 })).toEqual({ price: 500, change: 0, pieces: [] });
    expect(makeChange({ paid: 100, price: 450 })).toEqual({ price: 450, change: -350, pieces: [] });
  });
  it('trades a piece for the fewest smaller pieces (and a nickel cannot be traded)', () => {
    expect(smallerChange(100)).toEqual([25, 25, 25, 25]);
    expect(smallerChange(25)).toEqual([10, 10, 5]);
    expect(smallerChange(500)).toEqual([200, 200, 100]);
    expect(smallerChange(10000)).toEqual([5000, 5000]);
    expect(smallerChange(5)).toEqual([]);
  });
});
