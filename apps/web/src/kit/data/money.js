// Canadian money for the money activity: the coins and bills in use (no penny since 2013), cash
// rounding to the nearest 5 cents, and making change with the fewest pieces.
export const DENOMINATIONS = [
  { cents: 5, kind: 'coin', name: 'Nickel', label: '5¢' },
  { cents: 10, kind: 'coin', name: 'Dime', label: '10¢' },
  { cents: 25, kind: 'coin', name: 'Quarter', label: '25¢' },
  { cents: 100, kind: 'coin', name: 'Loonie', label: '$1' },
  { cents: 200, kind: 'coin', name: 'Toonie', label: '$2' },
  { cents: 500, kind: 'bill', name: 'Five', label: '$5' },
  { cents: 1000, kind: 'bill', name: 'Ten', label: '$10' },
  { cents: 2000, kind: 'bill', name: 'Twenty', label: '$20' },
  { cents: 5000, kind: 'bill', name: 'Fifty', label: '$50' },
  { cents: 10000, kind: 'bill', name: 'Hundred', label: '$100' },
];

/** Drawing sizes in design units: coin diameters true to scale (3 units per mm), and bills. */
export const COIN_SIZE = { 5: 64, 10: 54, 25: 72, 100: 80, 200: 84 };
export const BILL = { w: 168, h: 77 };
export const sizeOf = (cents) => (cents >= 500 ? BILL : { w: COIN_SIZE[cents], h: COIN_SIZE[cents] });

/** Trading a piece for smaller change (double-tap on the mat): the fewest smaller pieces. */
export function smallerChange(cents) {
  const out = [];
  let left = cents;
  for (const d of [...DENOMINATIONS].reverse()) {
    if (d.cents >= cents) continue;
    while (left >= d.cents) { out.push(d.cents); left -= d.cents; }
  }
  return left === 0 ? out : [];
}

/** Cash totals round to the nearest 5¢: ending in 1 or 2 goes down, 3 or 4 up, 6 or 7 down, 8 or 9 up. */
export const roundCash = (cents) => Math.round(cents / 5) * 5;

export const formatMoney = (cents, locale = 'en-CA') =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD' }).format(cents / 100);

/** Pieces on the mat are { kind: cents }. */
export const totalOf = (pieces) => pieces.reduce((sum, p) => sum + p.kind, 0);

/** Change for a cash payment: the price is rounded first; then the fewest coins and bills. */
export function makeChange({ paid, price }) {
  const rounded = roundCash(price);
  const change = paid - rounded;
  const pieces = [];
  let left = change;
  for (const d of [...DENOMINATIONS].reverse()) while (left >= d.cents) { pieces.push(d.cents); left -= d.cents; }
  return { price: rounded, change, pieces };
}
