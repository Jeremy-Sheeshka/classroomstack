import { describe, it, expect } from 'vitest';
import { niceStep, axisTop } from './graph.js';

describe('graph scales', () => {
  it('picks round steps', () => {
    expect([3, 9, 12, 27, 48, 130].map((m) => niceStep(m))).toEqual([1, 2, 2, 5, 10, 25]);
    expect(niceStep(0)).toBe(1);
  });
  it('tops the axis at the next step', () => { expect(axisTop(9, 2)).toBe(10); expect(axisTop(0, 1)).toBe(1); });
});
