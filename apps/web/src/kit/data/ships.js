// Hidden ships on a coordinate grid: the class calls points like (3, 4) to find them. Ships lie along
// grid points, across or up, never touching each other's points. x runs 0…size along the bottom and
// y 0…size up the side, like a first-quadrant graph.
export const FLEET = [4, 3, 3, 2];

export function placeShips(size, rng = Math.random, fleet = FLEET) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const taken = new Set(), ships = [];
    let ok = true;
    for (const len of fleet) {
      let placed = false;
      for (let tries = 0; tries < 200 && !placed; tries++) {
        const across = rng() < 0.5;
        const x = Math.floor(rng() * (size + 1 - (across ? len - 1 : 0)));
        const y = Math.floor(rng() * (size + 1 - (across ? 0 : len - 1)));
        const pts = Array.from({ length: len }, (_, k) => (across ? [x + k, y] : [x, y + k]));
        // no overlap, and a gap of one point around every ship
        const near = pts.some(([px, py]) => [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => taken.has(`${px + dx},${py + dy}`))));
        if (near) continue;
        pts.forEach(([px, py]) => taken.add(`${px},${py}`));
        ships.push(pts.map(([px, py]) => `${px},${py}`));
        placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return ships;
  }
  throw new Error('no room for the fleet');
}

/** What a call finds: 'miss', 'hit', or 'sunk' when it finishes a ship. */
export function callPoint(ships, called, point) {
  const ship = ships.find((s) => s.includes(point));
  if (!ship) return 'miss';
  const hits = new Set([...called, point]);
  return ship.every((p) => hits.has(p)) ? 'sunk' : 'hit';
}
