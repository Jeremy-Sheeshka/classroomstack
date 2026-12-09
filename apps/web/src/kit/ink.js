// Ink from the board pen. A stroke is { id, tool: 'pen' | 'marker', color, width, points: [[x, y], ...] }.
// On the board its numbers are board pixels; on a PDF page they are shares of the page's width (both x
// and y), so the ink stays on the words it was drawn over when the page is moved, resized or zoomed.

export const INK_COLOURS = ['#131722', '#DF2F4A', '#2B5CE6', '#12A05A', '#E0A106'];
export const PEN_WIDTH = 4; // board pixels
export const MARKER_WIDTH = 24;
export const MARKER_ALPHA = 0.34;
export const ERASER_RADIUS = 14;
/** The most strokes kept on one PDF page (older ones go first). */
export const MOST_STROKES = 400;

let made = 0;
export const inkId = () => Date.now().toString(36) + (made++).toString(36);

/** Drop points that are closer than `min` to the last one kept (a slow hand makes hundreds). */
export function thin(points, min) {
  if (points.length < 3) return points.slice();
  const kept = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = kept[kept.length - 1];
    if (Math.hypot(points[i][0] - x, points[i][1] - y) >= min) kept.push(points[i]);
  }
  kept.push(points[points.length - 1]);
  return kept;
}

/** A smooth SVG path through the points (quadratic curves between the midpoints). */
export function strokePath(points) {
  const f = (n) => Math.round(n * 10000) / 10000;
  if (!points.length) return '';
  const [x0, y0] = points[0];
  if (points.length === 1) return `M${f(x0)} ${f(y0)}l0.0001 0`;
  let d = `M${f(x0)} ${f(y0)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i], [nx, ny] = points[i + 1];
    d += `Q${f(x)} ${f(y)} ${f((x + nx) / 2)} ${f((y + ny) / 2)}`;
  }
  const [xl, yl] = points[points.length - 1];
  return d + `L${f(xl)} ${f(yl)}`;
}

/** Draw one stroke on a 2D canvas context, in the stroke's own units. */
export function drawStroke(ctx, s) {
  const pts = s.points;
  if (!pts.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.width;
  ctx.globalAlpha = s.tool === 'marker' ? MARKER_ALPHA : 1;
  ctx.stroke(new Path2D(strokePath(pts)));
  ctx.restore();
}

function segmentDistance(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** True when a circle at (x, y) with radius r touches the stroke. */
export function touches(stroke, x, y, r) {
  const pts = stroke.points, reach = r + stroke.width / 2;
  if (pts.length === 1) return Math.hypot(x - pts[0][0], y - pts[0][1]) <= reach;
  for (let i = 0; i < pts.length - 1; i++) if (segmentDistance(x, y, pts[i], pts[i + 1]) <= reach) return true;
  return false;
}

/** A stroke moved into another space: (x - left) / unit, (y - top) / unit, rounded for saving. */
export function toSpace(stroke, left, top, unit) {
  const r = (n) => Math.round(n * 10000) / 10000;
  return {
    ...stroke,
    width: r(stroke.width / unit),
    points: stroke.points.map(([x, y]) => [r((x - left) / unit), r((y - top) / unit)]),
  };
}

/** A well-formed stroke from saved data, or null (saved data may come from an older or another copy). */
export function cleanStroke(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.points)) return null;
  const points = s.points.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (!points.length) return null;
  return {
    id: String(s.id || inkId()),
    tool: s.tool === 'marker' ? 'marker' : 'pen',
    color: /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : INK_COLOURS[0],
    width: Number.isFinite(s.width) && s.width > 0 ? s.width : 0.004,
    points,
  };
}

// Ink on a widget (a PDF page) travels to it as a window event: the board's pen doesn't reach into a
// widget's state, and the widget keeps its own ink with the rest of its data.
const EVENT = 'classroomstack-ink';
/** Ask a widget to change its ink: { op: 'add', page, stroke } | { op: 'erase', page, x, y, r } | { op: 'remove', page, id } | { op: 'clear' }. */
export function sendInk(widgetId, message) { window.dispatchEvent(new CustomEvent(EVENT, { detail: { widgetId, ...message } })); }
/** Listen for ink sent to one widget; returns the function that stops listening. */
export function onInk(widgetId, fn) {
  const h = (e) => { if (e.detail?.widgetId === widgetId) fn(e.detail); };
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}
