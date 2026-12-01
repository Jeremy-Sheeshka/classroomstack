// Where a box covers the least: of some spots for its top-left corner ([x, y], best first), the one where
// it overlaps the other boxes ({ left, top, right, bottom }, like a DOMRect) least, keeping a little room
// around it. Of the least covered, the first wins.
export function clearestSpot(spots, { width, height }, boxes, room = 6) {
  const covered = ([x, y]) => boxes.reduce((sum, b) => sum
    + Math.max(0, Math.min(x + width + room, b.right) - Math.max(x - room, b.left))
    * Math.max(0, Math.min(y + height + room, b.bottom) - Math.max(y - room, b.top)), 0);
  const cover = spots.map(covered);
  return cover.indexOf(Math.min(...cover));
}
