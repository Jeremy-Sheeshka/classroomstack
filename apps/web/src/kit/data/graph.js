// Scales for the graph maker: a "nice" step for the value axis so the gridlines land on round
// numbers (1, 2, 5, 10, 20, 25, 50 …) with about six lines. Steps under 10 are whole numbers only:
// these are counts, and 2.5 people is not a thing.
export function niceStep(max, lines = 6) {
  if (max <= 0) return 1;
  const raw = max / lines;
  const pow = 10 ** Math.floor(Math.log10(raw));
  for (const m of pow >= 10 ? [1, 2, 2.5, 5, 10] : [1, 2, 5, 10]) if (m * pow >= raw) return Math.max(1, m * pow);
  return 10 * pow;
}
export function axisTop(max, step) { return Math.max(step, Math.ceil(max / step) * step); }
