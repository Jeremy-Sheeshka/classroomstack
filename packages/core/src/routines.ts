// Times teachers type, in minutes after midnight: a time input's value, and a class's period times
// (the Agenda tool lays out a day's periods with them).
import type { Period } from './schemas.ts';

/** "08:45" (a time input) or "8:45" → minutes after midnight; null if it isn't a time. */
export function parseClock(s: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((s || '').trim());
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

/**
 * The periods' start and end in minutes after midnight. Period times are typed by teachers, often in
 * 12-hour form without am or pm, so a time earlier than the one before it is read as afternoon
 * ("12:45", then "1:40").
 */
export function periodTimes(periods: Period[]): { start: number | null; end: number | null }[] {
  let last = -1;
  const later = (v: number | null) => {
    if (v == null) return null;
    while (v < last && v + 12 * 60 < 24 * 60) v += 12 * 60;
    last = v;
    return v;
  };
  return periods.map((p) => ({ start: later(parseClock(p.start)), end: later(parseClock(p.end)) }));
}
