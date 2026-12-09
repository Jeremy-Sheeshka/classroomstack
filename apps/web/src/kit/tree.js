// The trees for Grow a tree. A tree comes from a seed, so the same seed always grows the same tree, and
// `treeAt` shows it at a stage of growth (0 = a seedling, 1 = the whole class finished). Every step of
// growth adds something you can see: the young tree gets bigger and gains leaves, evenly round its crown,
// and a finished tree blossoms. Coordinates are in a 240 × 240 box with the ground at y = 224.

export const TREE_BOX = { w: 240, h: 240, ground: 224 };

// A small, fast, seeded random number generator (mulberry32).
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEAF_GREENS = ['#3f6b30', '#4f7f3a', '#5f8f40', '#6f9c47', '#86ad55'];
const DEPTH = 6;

/** The whole grown tree for a seed: its branches, and its leaves in the order they come out. */
export function growTree(seed) {
  const rnd = random(seed);
  const branches = [];
  const tips = [];
  function branch(x, y, angle, length, width, depth) {
    const x2 = x + Math.cos(angle) * length;
    const y2 = y - Math.sin(angle) * length;
    branches.push({ x1: x, y1: y, x2, y2, w: width, depth });
    if (depth >= DEPTH || length < 7) { tips.push({ x: x2, y: y2 }); return; }
    const forks = depth === 0 ? 3 : rnd() < 0.3 ? 3 : 2;
    const lean = (rnd() - 0.5) * 0.28;
    for (let i = 0; i < forks; i++) {
      const spread = 0.42 + rnd() * 0.3;
      const a = angle + (i - (forks - 1) / 2) * spread + lean + (rnd() - 0.5) * 0.2;
      // branches arch outwards a little more the higher they are, like a deciduous crown
      const next = length * (0.7 + rnd() * 0.12);
      rnd(); // a draw that once timed the growth: kept, so every seed still grows the tree it always did
      branch(x2, y2, a, next, Math.max(0.9, width * 0.64), depth + 1);
    }
  }
  branch(TREE_BOX.w / 2 + (rnd() - 0.5) * 6, TREE_BOX.ground, Math.PI / 2 + (rnd() - 0.5) * 0.07, 50 + rnd() * 8, 10 + rnd() * 2, 0);

  // Leaves cluster at the tips and along the outer twigs.
  const leaves = [];
  for (const tip of tips) {
    const n = 5 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const r = 3.2 + rnd() * 2.6;
      const d = rnd() * 9;
      const a = rnd() * Math.PI * 2;
      leaves.push({
        x: tip.x + Math.cos(a) * d, y: tip.y + Math.sin(a) * d * 0.8, r, rot: Math.round(rnd() * 180),
        fill: LEAF_GREENS[Math.floor(rnd() * LEAF_GREENS.length)], dist: Math.hypot(tip.x - TREE_BOX.w / 2, tip.y - TREE_BOX.ground),
      });
    }
  }
  // Round the crown in turn (eight slices, nearest the trunk first in each), so the tree fills in evenly
  // instead of one side at a time.
  const top = branches[0];
  const slices = Array.from({ length: 8 }, () => []);
  for (const leaf of leaves) {
    const a = Math.atan2(top.y2 - leaf.y, leaf.x - top.x2) + Math.PI;
    slices[Math.min(7, Math.floor((a / (Math.PI * 2)) * 8))].push(leaf);
  }
  for (const slice of slices) slice.sort((p, q) => p.dist - q.dist);
  // Blossoms on one leaf in six, counted round each slice, so they open all over the crown.
  const blooming = new Set(slices.flatMap((slice, k) => slice.filter((_, j) => (j + k) % 6 === 2)));
  const order = [];
  for (let i = 0; order.length < leaves.length; i++) for (const slice of slices) if (slice[i]) order.push(slice[i]);
  for (const leaf of order) delete leaf.dist;
  leaves.splice(0, leaves.length, ...order);
  // The blossoms, for a tree the whole class finished.
  const blossoms = leaves.filter((leaf) => blooming.has(leaf)).map((leaf) => ({ x: leaf.x + 1.5, y: leaf.y - 1.5, r: 2.2 + (leaf.r % 1) }));
  return { seed, branches, leaves, blossoms };
}

/** The tree at a stage of growth from 0 to 1. Before anyone has finished it's a seedling; after that it's a
 *  young tree, a smaller copy of the grown one that reaches full size when 70% of the class has finished, and
 *  its leaves fill in evenly all the way, a few for each pupil. A tree the whole class finished blossoms. */
export function treeAt(tree, stage) {
  const p = Math.max(0, Math.min(1, Number(stage) || 0));
  const trunk = tree.branches[0];
  const base = { x: trunk.x1, y: trunk.y1 };
  if (p === 0) {
    // a seedling: a short stem and its two seed leaves
    const top = { x: base.x + (trunk.x2 - base.x) * 0.3, y: base.y + (trunk.y2 - base.y) * 0.3 };
    return {
      branches: [{ ...trunk, x2: top.x, y2: top.y, w: 2.6 }],
      leaves: [{ x: top.x - 4.5, y: top.y - 1, r: 4.6, rot: 155, fill: '#6f9c47' }, { x: top.x + 4.5, y: top.y - 1, r: 4.6, rot: 25, fill: '#86ad55' }],
      blossoms: [],
    };
  }
  const k = 0.34 + 0.66 * Math.min(1, p / 0.7);
  const at = (x, y) => ({ x: base.x + (x - base.x) * k, y: base.y + (y - base.y) * k });
  const branches = tree.branches.map((b) => {
    const a = at(b.x1, b.y1), z = at(b.x2, b.y2);
    return { ...b, x1: a.x, y1: a.y, x2: z.x, y2: z.y, w: b.w * (0.45 + 0.55 * k) };
  });
  const out = Math.max(2, Math.round(p * tree.leaves.length));
  const leaves = tree.leaves.slice(0, out).map((l) => ({ ...l, ...at(l.x, l.y), r: l.r * (0.75 + 0.25 * k) }));
  return { branches, leaves, blossoms: p >= 1 ? tree.blossoms : [] };
}

/** A new seed for a tree (any 32-bit number). */
export function newSeed() {
  return Math.floor(Math.random() * 4294967296);
}
