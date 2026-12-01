// Linking cubes on a mat of squares: cubes side by side in a row are a train. Grabbing a cube takes it
// and the rest of its train to the right (the first cube moves the whole train; one in the middle
// splits it). A move lands only on free squares of the mat.

/** The trains, top to bottom and left to right: { y, x0, x1, ids } (ids from left to right). */
export function trains(cubes) {
  const sorted = [...cubes].sort((a, b) => a.y - b.y || a.x - b.x);
  const out = [];
  for (const q of sorted) {
    const last = out[out.length - 1];
    if (last && last.y === q.y && last.x1 === q.x - 1) { last.x1 = q.x; last.ids.push(q.id); } else out.push({ y: q.y, x0: q.x, x1: q.x, ids: [q.id] });
  }
  return out;
}

/** The cubes a grab of `id` takes: it and the rest of its train to its right. */
export function grab(cubes, id) {
  const q = cubes.find((x) => x.id === id);
  if (!q) return [];
  const tr = trains(cubes).find((x) => x.ids.includes(id));
  return tr.ids.slice(tr.ids.indexOf(id));
}

/** The cubes after moving `ids` by (dx, dy) squares, or null when a cube would leave the mat or land on another. */
export function move(cubes, ids, dx, dy, cols, rows) {
  const moving = new Set(ids);
  const taken = new Set(cubes.filter((q) => !moving.has(q.id)).map((q) => q.x + ',' + q.y));
  const next = cubes.map((q) => (moving.has(q.id) ? { ...q, x: q.x + dx, y: q.y + dy } : q));
  const ok = next.every((q) => !moving.has(q.id) || (q.x >= 0 && q.x < cols && q.y >= 0 && q.y < rows && !taken.has(q.x + ',' + q.y)));
  return ok ? next : null;
}

/** Where a tapped colour's cube goes: just after the last one added, or else the first free square (null when the mat is full). */
export function nextSpot(cubes, cols, rows) {
  const taken = new Set(cubes.map((q) => q.x + ',' + q.y));
  const last = cubes[cubes.length - 1];
  if (last && last.x + 1 < cols && !taken.has(last.x + 1 + ',' + last.y)) return { x: last.x + 1, y: last.y };
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!taken.has(x + ',' + y)) return { x, y };
  return null;
}
