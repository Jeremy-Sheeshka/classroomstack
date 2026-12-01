// The Metric converter's arithmetic: units ten times apart (kilo to milli), so a conversion only moves
// the decimal point. It's done on the digits, so it's exact: 2.5 m is 250 cm, never 249.99999.

export const UNITS = {
  length: ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'],
  mass: ['kg', 'hg', 'dag', 'g', 'dg', 'cg', 'mg'],
  capacity: ['kL', 'hL', 'daL', 'L', 'dL', 'cL', 'mL'],
};

/** A number typed by a teacher, tidied ("2,50" → "2.5"), or null if it isn't one. */
export function tidy(text) {
  const t = String(text ?? '').trim().replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return null;
  let [int, frac = ''] = t.split('.');
  int = int.replace(/^0+(?=\d)/, '') || '0';
  frac = frac.replace(/0+$/, '');
  return frac ? `${int}.${frac}` : int;
}

/** The number with its decimal point moved: by 2 is × 100, by −3 is ÷ 1000. */
export function shift(text, by) {
  const n = tidy(text);
  if (n === null) return null;
  const [int, frac = ''] = n.split('.');
  let digits = int + frac;
  let point = int.length + by;
  if (point < 0) { digits = '0'.repeat(-point) + digits; point = 0; }
  if (point > digits.length) digits += '0'.repeat(point - digits.length);
  return tidy(`${digits.slice(0, point) || '0'}.${digits.slice(point)}`.replace(/\.$/, ''));
}

/** The value in another unit of the same kind. */
export function convert(value, kind, from, to) {
  const u = UNITS[kind];
  return shift(value, u.indexOf(to) - u.indexOf(from)); // each step to a smaller unit is × 10
}

/** The digits in the place-value chart, one column per unit: { cells: [{ unit, digits }], point } where
 *  the value's ones digit sits under `unit`; digits past the largest unit stay in its column, and the
 *  smallest unit's decimals stay in its column after the separator. */
export function chart(value, kind, unit) {
  const u = UNITS[kind];
  const inSmallest = convert(value, kind, unit, u[u.length - 1]);
  if (inSmallest === null) return null;
  const [int, frac = ''] = inSmallest.split('.');
  const cells = u.map((name) => ({ unit: name, digits: '' }));
  const ds = int.split('');
  for (let col = u.length - 1; col >= 0 && ds.length; col--) cells[col].digits = col === 0 ? ds.splice(0).join('') : ds.pop();
  if (frac) cells[u.length - 1].frac = frac;
  // no digits in front of the first one that matters
  const firstLead = cells.findIndex((c) => c.digits !== '' && c.digits !== '0');
  const ones = u.indexOf(unit);
  for (let i = 0; i < Math.min(firstLead < 0 ? ones : firstLead, ones); i++) cells[i].digits = '';
  return { cells, ones };
}
