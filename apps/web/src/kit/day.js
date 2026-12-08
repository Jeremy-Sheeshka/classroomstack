// Today's date on this computer as YYYY-MM-DD (for things that reset each day), and a day as people read it.
import { currentLocale } from './i18n.js';

const pad = (n) => String(n).padStart(2, '0');
export function today(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

/** A stored date or time as people read it, in the interface's language: "October 28, 2026", or with
 *  short, "Oct 28" (the year only when it isn't this one). */
export function readableDay(value, { short = false } = {}) {
  // A plain day (2026-12-08) is that day here; new Date() would read it as midnight in Greenwich, the day before in Canada.
  const plainDay = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = !value ? null : plainDay ? new Date(+value.slice(0, 4), +value.slice(5, 7) - 1, +value.slice(8, 10)) : new Date(value);
  if (!d || Number.isNaN(d.getTime())) return '';
  const thisYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(currentLocale(), short ? { month: 'short', day: 'numeric', ...(thisYear ? {} : { year: 'numeric' }) } : { year: 'numeric', month: 'long', day: 'numeric' });
}
