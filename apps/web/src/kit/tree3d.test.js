import { describe, expect, it } from 'vitest';
import { forestPlaces, growTree3d, treeAt3d } from './tree3d.js';

describe('the forest’s trees', () => {
  it('grows the same tree from the same seed', () => {
    expect(growTree3d(42)).toEqual(growTree3d(42));
    expect(growTree3d(43)).not.toEqual(growTree3d(42));
  });
  it('grows a tree about seven tall, with its leaves round the crown', () => {
    const tree = growTree3d(1234567);
    expect(tree.height).toBeGreaterThan(5);
    expect(tree.height).toBeLessThan(10);
    expect(tree.leaves.length).toBeGreaterThan(800);
    expect(tree.blossoms.length).toBeGreaterThan(tree.leaves.length / 8);
  });
  it('shows a seedling before anyone finishes, then more leaves for each pupil, and blossoms when all have', () => {
    const tree = growTree3d(99);
    const seedling = treeAt3d(tree, 0);
    expect(seedling.branches).toHaveLength(1);
    expect(seedling.leaves).toHaveLength(2);
    const counts = [1, 5, 11, 21].map((n) => treeAt3d(tree, n / 22).leaves.length);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(new Set(counts).size).toBe(4);
    expect(treeAt3d(tree, 21 / 22).blossoms).toHaveLength(0);
    expect(treeAt3d(tree, 1).blossoms.length).toBeGreaterThan(0);
  });
  it('keeps a young tree smaller than the grown one, and full size from 70% of the class', () => {
    const tree = growTree3d(7);
    const top = (d) => Math.max(...d.branches.map((b) => b.b[1]));
    expect(top(treeAt3d(tree, 0.2))).toBeLessThan(top(treeAt3d(tree, 0.7)));
    expect(top(treeAt3d(tree, 0.7))).toBeCloseTo(top(treeAt3d(tree, 1)));
  });
  it('draws a third of the leaves for a tree far off', () => {
    const tree = growTree3d(5);
    expect(treeAt3d(tree, 1, { thin: true }).leaves.length).toBe(Math.ceil(tree.leaves.length / 3));
  });
  it('puts the first tree at the front and the rest behind it, none on top of another', () => {
    const places = forestPlaces(30);
    expect(places[0]).toEqual({ x: 0, z: 0 });
    for (const p of places.slice(1)) expect(p.z).toBeLessThan(-3);
    for (let i = 0; i < places.length; i++) {
      for (let j = i + 1; j < places.length; j++) {
        expect(Math.hypot(places[i].x - places[j].x, places[i].z - places[j].z)).toBeGreaterThan(4);
      }
    }
    expect(forestPlaces(30)).toEqual(places);
  });
});
