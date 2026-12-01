// Keep only the saved values that have the same kind of value as the widget's defaults, so data of
// the wrong shape (an old version, a damaged import) falls back to the default instead of breaking
// the widget. A default of null accepts anything.
const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'number' ? (Number.isFinite(v) ? 'number' : 'bad') : typeof v);

export function conform(defaults, data) {
  const out = {};
  if (!data || typeof data !== 'object') return out;
  for (const k of Object.keys(defaults)) {
    const v = data[k];
    if (v === undefined) continue;
    const want = kind(defaults[k]);
    if (want === 'null' || kind(v) === want) out[k] = v;
  }
  return out;
}
