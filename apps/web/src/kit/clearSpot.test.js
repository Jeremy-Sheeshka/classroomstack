import { describe, it, expect } from 'vitest';
import { clearestSpot } from './clearSpot.js';

const box = (left, top, right, bottom) => ({ left, top, right, bottom });
// presenting's buttons on a 1366x768 screen: top right, top left, bottom right, bottom left
const SPOTS = [[1086, 16], [20, 16], [1030, 705], [76, 705]];
const BAR = { width: 260, height: 33 };

describe('clearestSpot', () => {
  it('keeps the first spot when nothing is there', () => {
    expect(clearestSpot(SPOTS, BAR, [box(400, 300, 900, 600)])).toBe(0);
  });
  it('moves to the next free spot when something is under the first', () => {
    expect(clearestSpot(SPOTS, BAR, [box(1059, 14, 1331, 290)])).toBe(1);
    expect(clearestSpot(SPOTS, BAR, [box(1059, 14, 1331, 290), box(35, 14, 683, 290)])).toBe(2);
  });
  it('keeps a little room around it', () => {
    expect(clearestSpot(SPOTS, BAR, [box(1349, 16, 1366, 49)])).toBe(1);
  });
  it('takes the least covered spot when none is free', () => {
    expect(clearestSpot(SPOTS, BAR, [box(0, 0, 1366, 60), box(0, 725, 1366, 768), box(1000, 690, 1366, 768)])).toBe(3);
  });
});
