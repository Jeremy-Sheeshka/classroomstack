// Where a map's names go: each at its region's roomiest point (worked out with the map's drawing), as
// big as the region's room allows, onto two lines at a space or hyphen when that fits better, or its
// two-letter code when the name doesn't fit. Bigger regions go first; a label that would sit on one
// already placed becomes the code, or is left off (tapping the region still names it).

const WIDTH = 0.56; // a bold letter's width, in font sizes (about)
const LINE = 1.05; // the line height, in font sizes

/** The lines and font size (in the map's units) for a name in a region with `room` (the distance from its roomiest point to its edge). */
export function fitLabel(room, text, { max = 21, spread = 3.1 } = {}) {
  const top = Math.min(max, Math.max(10, room * 0.85));
  // a label may spread a little past the region's edge, as on a printed map
  const size = (lines) => Math.min(top, (spread * room) / (WIDTH * Math.max(...lines.map((l) => l.length))));
  let lines = [text];
  if (size(lines) < 10 && /[\s-]/.test(text)) {
    const cuts = [...text.matchAll(/[\s-]/g)].map((m) => m.index);
    const cut = cuts.reduce((a, b) => (Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a));
    const two = [text.slice(0, cut + (text[cut] === '-' ? 1 : 0)), text.slice(cut + 1)];
    if (size(two) > size(lines)) lines = two;
  }
  return { lines, size: Math.round(size(lines) * 10) / 10 };
}

/** Labels for a map's regions ({ id, label: [x, y], room, dot? }): a Map of id → { lines, size }. */
export function placeLabels(regions, textOf, { min = 8.5, smallest = 7 } = {}) {
  const out = new Map(), boxes = [];
  const boxOf = (r, l) => {
    const w = (WIDTH * l.size * Math.max(...l.lines.map((x) => x.length))) / 2, h = (LINE * l.size * l.lines.length) / 2;
    return [r.label[0] - w, r.label[1] - h, r.label[0] + w, r.label[1] + h];
  };
  const clear = (b) => boxes.every((o) => b[2] <= o[0] || b[0] >= o[2] || b[3] <= o[1] || b[1] >= o[3]);
  const order = regions.filter((r) => !r.dot).sort((a, b) => b.room - a.room || a.id.localeCompare(b.id));
  for (const r of order) {
    const name = fitLabel(r.room, textOf(r)), code = fitLabel(r.room, r.id);
    const tries = [...(name.size >= min ? [name] : []), ...(code.size >= smallest ? [code] : [])];
    const l = tries.find((x) => clear(boxOf(r, x)));
    if (l) { out.set(r.id, l); boxes.push(boxOf(r, l)); }
  }
  return out;
}
