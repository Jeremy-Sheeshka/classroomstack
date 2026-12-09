// Grow a tree's trees in three dimensions, for the forest. The same seed always grows the same tree, and a
// stage from 0 (a seedling) to 1 (the whole class finished) shows it partway, the way `treeAt` does for the
// drawing: a young tree is a smaller copy of the grown one, its leaves fill in evenly round the crown, a few
// for each pupil, and a finished tree blossoms. Plain numbers only (no three.js), so it can be tested anywhere.
// Units are about a metre: a grown tree stands about 7 tall, its trunk at the origin, y up.
import { random } from './tree.js';

const DEPTH = 6;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const LEAF_GREENS = ['#3f6b30', '#4f7f3a', '#5f8f40', '#6f9c47', '#86ad55'];

/** Two directions at right angles to the direction `d` and to each other. */
export function across(d) {
  const ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = unit(cross(d, ref));
  return [u, cross(d, u)];
}

/** The whole grown tree for a seed: its branches, its leaves in the order they come out, and its blossoms. */
export function growTree3d(seed) {
  const rnd = random((seed ^ 0x9e3779b9) >>> 0);
  const branches = [];
  const tips = [];
  function branch(from, dir, length, radius, depth) {
    const to = add(from, mul(dir, length));
    const end = radius * (depth >= DEPTH ? 0.5 : 0.7);
    branches.push({ a: from, b: to, r1: radius, r2: end, depth });
    if (depth >= DEPTH) { tips.push({ at: to, dir }); return; }
    const forks = depth === 0 ? 3 : rnd() < 0.35 ? 3 : 2;
    const turn = rnd() * Math.PI * 2;
    const [u, v] = across(dir);
    for (let i = 0; i < forks; i++) {
      const around = turn + (i / forks) * Math.PI * 2 + (rnd() - 0.5) * 0.7;
      const tilt = (depth === 0 ? 0.62 : 0.4) + rnd() * 0.34;
      const side = add(mul(u, Math.cos(around)), mul(v, Math.sin(around)));
      // each limb leans out from its parent, and the low ones reach up for the light a little more
      const next = unit(add(add(mul(dir, Math.cos(tilt)), mul(side, Math.sin(tilt))), [0, depth < 3 ? 0.18 : 0.06, 0]));
      branch(to, next, length * (0.7 + rnd() * 0.14), end, depth + 1);
    }
  }
  branch([0, 0, 0], unit([(rnd() - 0.5) * 0.12, 1, (rnd() - 0.5) * 0.12]), 2.2 + rnd() * 0.4, 0.27 + rnd() * 0.04, 0);

  // Leaves cluster round each twig's tip, a little beyond it.
  const top = branches[0].b;
  const leaves = [];
  for (const tip of tips) {
    const n = 7 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const r = 0.42 * Math.cbrt(rnd());
      const a = rnd() * Math.PI * 2, b = Math.acos(2 * rnd() - 1);
      const at = add(add(tip.at, mul(tip.dir, 0.12)), [r * Math.sin(b) * Math.cos(a), r * Math.cos(b) * 0.8, r * Math.sin(b) * Math.sin(a)]);
      leaves.push({
        at, size: 0.85 + rnd() * 0.4,
        turn: [rnd() * 1.4 - 0.5, rnd() * Math.PI * 2, rnd() * Math.PI * 2],
        colour: LEAF_GREENS[Math.floor(rnd() * LEAF_GREENS.length)], shade: 0.92 + rnd() * 0.16,
        dist: Math.hypot(at[0] - top[0], at[1] - top[1], at[2] - top[2]),
      });
    }
  }
  // Round the crown in turn (eight slices round the trunk, the inside of each first), so the tree fills in
  // evenly instead of one side at a time; blossoms on one leaf in six, counted round each slice.
  const slices = Array.from({ length: 8 }, () => []);
  for (const leaf of leaves) {
    const a = Math.atan2(leaf.at[2] - top[2], leaf.at[0] - top[0]) + Math.PI;
    slices[Math.min(7, Math.floor((a / (Math.PI * 2)) * 8))].push(leaf);
  }
  for (const slice of slices) slice.sort((p, q) => p.dist - q.dist);
  const blooming = new Set(slices.flatMap((slice, k) => slice.filter((_, j) => (j + k) % 6 === 2)));
  const order = [];
  for (let i = 0; order.length < leaves.length; i++) for (const slice of slices) if (slice[i]) order.push(slice[i]);
  for (const leaf of order) delete leaf.dist;
  const blossoms = order.filter((leaf) => blooming.has(leaf)).map((leaf) => ({ at: add(leaf.at, [0, 0.07, 0]), size: 0.8 + leaf.shade * 0.3 }));
  return { seed, branches, leaves: order, blossoms, height: Math.max(...order.map((l) => l.at[1])) };
}

/** The tree at a stage of growth from 0 to 1, as the parts to draw. Before anyone has finished it's a
 *  seedling; after that it's a young tree that reaches full size when 70% of the class has finished, and
 *  blossoms when everyone has. `thin` keeps one leaf in three, larger, for a tree far off in the forest. */
export function treeAt3d(tree, stage, { thin = false } = {}) {
  const p = Math.max(0, Math.min(1, Number(stage) || 0));
  if (p === 0) {
    const stem = [0.03, 0.55, 0];
    return {
      branches: [{ a: [0, 0, 0], b: stem, r1: 0.045, r2: 0.03, depth: 0 }],
      leaves: [
        { at: [stem[0] - 0.12, stem[1] + 0.02, 0], size: 1.25, turn: [0.2, 0, 1.15], colour: '#6f9c47', shade: 1 },
        { at: [stem[0] + 0.12, stem[1] + 0.02, 0], size: 1.25, turn: [0.2, Math.PI, 1.15], colour: '#86ad55', shade: 1 },
      ],
      blossoms: [],
    };
  }
  const k = 0.34 + 0.66 * Math.min(1, p / 0.7);
  const grow = (at) => mul(at, k);
  const branches = tree.branches.map((b) => ({ ...b, a: grow(b.a), b: grow(b.b), r1: b.r1 * (0.45 + 0.55 * k), r2: b.r2 * (0.45 + 0.55 * k) }));
  const out = Math.max(2, Math.round(p * tree.leaves.length));
  let leaves = tree.leaves.slice(0, out).map((l) => ({ ...l, at: grow(l.at), size: l.size * (0.75 + 0.25 * k) }));
  let blossoms = p >= 1 ? tree.blossoms : [];
  if (thin) {
    leaves = leaves.filter((_, i) => i % 3 === 0).map((l) => ({ ...l, size: l.size * 1.5 }));
    blossoms = blossoms.filter((_, i) => i % 2 === 0).map((b) => ({ ...b, size: b.size * 1.3 }));
  }
  return { branches, leaves, blossoms };
}

/** Where each tree stands. The first is at the front, at the origin; the rest stand behind it in widening,
 *  staggered rows (two, then four, then six…), the first of them nearest the middle, each a little off its
 *  mark so the rows read as a wood rather than an orchard. */
export function forestPlaces(n, seed = 7) {
  const rnd = random(seed);
  const places = [{ x: 0, z: 0 }];
  const gap = 8.4;
  for (let row = 1, made = 1; made < n; row++) {
    const spots = [];
    for (let m = 0; m < row; m++) spots.push(gap / 2 + m * gap, -(gap / 2 + m * gap));
    spots.sort((p, q) => Math.abs(p) - Math.abs(q));
    for (const x of spots) {
      if (made >= n) break;
      places.push({ x: x + (rnd() - 0.5) * 2, z: -row * 7.6 + (rnd() - 0.5) * 2.4 });
      made++;
    }
  }
  return places;
}
