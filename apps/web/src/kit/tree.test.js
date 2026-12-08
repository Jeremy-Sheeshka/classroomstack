import { describe, it, expect } from 'vitest';
import { growTree, treeAt, TREE_BOX } from './tree.js';

describe('Grow a tree', () => {
  it('grows the same tree from the same seed, and a different one from another', () => {
    expect(growTree(42)).toEqual(growTree(42));
    expect(growTree(42).leaves).not.toEqual(growTree(43).leaves);
  });

  it('shows a seedling before anyone finishes and the whole tree, in blossom, when everyone has', () => {
    const tree = growTree(7);
    const none = treeAt(tree, 0);
    expect(none.branches.length).toBeGreaterThan(0); // the seedling
    expect(none.leaves).toHaveLength(2); // the sprout's two seed leaves
    const all = treeAt(tree, 1);
    expect(all.branches).toHaveLength(tree.branches.length);
    expect(all.leaves).toHaveLength(tree.leaves.length);
    expect(all.blossoms.length).toBeGreaterThan(0);
    expect(treeAt(tree, 0.99).blossoms).toHaveLength(0);
  });

  it('never shrinks, and every pupil who finishes adds something you can see', () => {
    for (const seed of [1, 99, 2026, 31415]) {
      const tree = growTree(seed);
      for (const classSize of [6, 24, 32]) {
        let before = treeAt(tree, 0);
        for (let done = 1; done <= classSize; done++) {
          const now = treeAt(tree, done / classSize);
          const grewLonger = now.branches.reduce((n, b) => n + Math.hypot(b.x2 - b.x1, b.y2 - b.y1), 0)
            > before.branches.reduce((n, b) => n + Math.hypot(b.x2 - b.x1, b.y2 - b.y1), 0) + 0.5;
          expect(now.leaves.length).toBeGreaterThanOrEqual(before.leaves.length);
          expect(grewLonger || now.leaves.length > before.leaves.length || now.blossoms.length > 0).toBe(true);
          before = now;
        }
      }
    }
  });

  it('stays inside its box and stands on the ground', () => {
    for (const seed of [3, 5, 8, 13, 21, 34]) {
      const { branches, leaves } = growTree(seed);
      expect(branches[0].y1).toBe(TREE_BOX.ground);
      for (const b of branches) {
        expect(b.x2).toBeGreaterThan(0); expect(b.x2).toBeLessThan(TREE_BOX.w);
        expect(b.y2).toBeGreaterThan(0); expect(b.y2).toBeLessThanOrEqual(TREE_BOX.ground);
      }
      for (const l of leaves) { expect(l.x).toBeGreaterThan(-4); expect(l.x).toBeLessThan(TREE_BOX.w + 4); expect(l.y).toBeGreaterThan(-4); }
    }
  });
});
