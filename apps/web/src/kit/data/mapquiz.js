// The map tools' quizzes: what to find next (each once a round), and which ocean a tap on the water means.

/** The next thing to find: one not asked yet this round, at random; null when every one has been asked. */
export function nextTarget(ids, asked, rng = Math.random) {
  const left = ids.filter((id) => !asked.includes(id));
  return left.length ? left[Math.floor(rng() * left.length)] : null;
}

/** A tap on the water means the ocean whose label is nearest. */
export function nearestOcean(oceans, [x, y]) {
  let best = null, dist = Infinity;
  for (const o of oceans) { const d = Math.hypot(o.at[0] - x, o.at[1] - y); if (d < dist) { dist = d; best = o.id; } }
  return best;
}

/** The eight (or four) points of the compass, clockwise from north, with their angles. */
export const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((id, i) => ({ id, angle: i * 45, main: i % 2 === 0 }));
