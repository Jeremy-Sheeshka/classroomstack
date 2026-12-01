import { describe, it, expect } from 'vitest';
import { plan, sharpness, PAPERS, MARGIN, LABEL } from './poster.js';

const area = (paper, landscape) => {
  const p = PAPERS[paper];
  const w = (landscape ? p.h : p.w) - 2 * MARGIN;
  const h = (landscape ? p.w : p.h) - 2 * MARGIN - LABEL;
  return { w, h };
};

describe('plan', () => {
  it('fits a picture the shape of one sheet on that one sheet', () => {
    const a = area('letter', false);
    const p = plan({ ratio: a.w / a.h, across: 1 });
    expect([p.across, p.down]).toEqual([1, 1]);
    expect(p.tiles).toEqual([{ row: 0, col: 0, name: 'A1', x: 0, y: 0 }]);
    expect(p.poster.w).toBeCloseTo(a.w);
    expect(p.poster.h).toBeCloseTo(a.h);
  });
  it('overlaps the sheets, so each one repeats a strip of its neighbour', () => {
    const a = area('letter', false);
    const p = plan({ ratio: 1, across: 3, overlap: 10 });
    expect(p.poster.w).toBeCloseTo(3 * a.w - 2 * 10);
    expect(p.down).toBe(Math.ceil((p.poster.h - 10) / (a.h - 10)));
    const b2 = p.tiles.find((x) => x.name === 'B2');
    expect(b2.x).toBeCloseTo(a.w - 10);
    expect(b2.y).toBeCloseTo(a.h - 10);
    expect(p.tiles).toHaveLength(p.across * p.down);
  });
  it('turns the sheets sideways, and knows A4', () => {
    const a = area('a4', true);
    const p = plan({ ratio: 2, across: 2, paper: 'a4', landscape: true, overlap: 0 });
    expect(p.area.w).toBeCloseTo(a.w);
    expect(p.area.h).toBeCloseTo(a.h);
    expect(p.poster.w).toBeCloseTo(2 * a.w);
    expect(p.tiles.map((x) => x.name)).toEqual(['A1', 'B1', 'A2', 'B2'].slice(0, p.across * p.down));
  });
  it('keeps the number of sheets across between 1 and 8', () => {
    expect(plan({ ratio: 1, across: 0 }).across).toBe(1);
    expect(plan({ ratio: 1, across: 40 }).across).toBe(8);
  });
});

describe('sharpness', () => {
  it('says when a picture is too small for the poster', () => {
    expect(sharpness(400, 800)).toBe('blurry'); // 400 px over 80 cm
    expect(sharpness(3000, 800)).toBe('ok');
  });
});
