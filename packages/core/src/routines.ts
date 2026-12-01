// Routines by the clock: which steps run today and when, which events are due now, and which timers,
// messages and music are showing at a moment. Pure functions of the routines, their classes' periods
// and the time, so the window that runs routines and a projector window agree, and a reload part-way
// through a routine shows the same thing as before it.
import type { Period, RoutineDoc, RoutineStep } from './schemas.ts';

const MIN = 60_000;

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

/** Which of the periods a routine means: its own index if the name still matches, else by name. */
function periodIndex(r: RoutineDoc, periods: Period[]): number {
  const { period, periodLabel } = r.start;
  const same = periods[period];
  if (same && (!periodLabel || same.label === periodLabel)) return period;
  const byName = periodLabel ? periods.findIndex((p) => p.label === periodLabel) : -1;
  if (byName >= 0) return byName;
  return same ? period : -1; // renamed in place
}

/** When a routine starts, in minutes after midnight; null if its time or period is missing. */
export function routineStart(r: RoutineDoc, periods: Period[]): number | null {
  if (r.start.kind === 'time') return parseClock(r.start.time);
  const i = periodIndex(r, periods);
  if (i < 0) return null;
  const t = periodTimes(periods)[i]!;
  const base = r.start.kind === 'period-start' ? t.start : t.end;
  return base == null ? null : base + r.start.offset;
}

/** One step of one routine, placed on today's clock (epoch milliseconds). */
export interface PlannedStep {
  key: string; // the same all day for the same routine, step and time
  routineId: string;
  classId: string;
  title: string; // the routine's name
  index: number;
  step: RoutineStep;
  at: number;
  /** When a timer, message or music step stops showing (null for the others). */
  end: number | null;
}

const LASTING = new Set(['timer', 'message', 'music']);
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Every step of the day's routines, in time order. Nothing on a day off, while paused, or for a class that's gone. */
export function stepsOn(
  routines: RoutineDoc[],
  classes: Record<string, { id: string; periods: Period[] } | undefined>,
  now: number,
  opts: { pausedUntil?: string | null } = {},
): PlannedStep[] {
  const day = new Date(now);
  const date = ymd(day);
  if (opts.pausedUntil && opts.pausedUntil >= date) return [];
  const weekday = (day.getDay() + 6) % 7; // Monday is 0
  const midnight = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const out: PlannedStep[] = [];
  for (const r of routines) {
    if (r.trashedAt || !r.on || !r.days.includes(weekday)) continue;
    const cls = classes[r.classId];
    if (!cls) continue;
    const start = routineStart(r, cls.periods);
    if (start == null) continue;
    r.steps.forEach((step, index) => {
      const atMs = midnight + Math.round((start + step.at) * MIN);
      out.push({
        key: `${date}:${r.id}:${index}:${Math.round(atMs / 1000)}`,
        routineId: r.id, classId: r.classId, title: r.title, index, step, at: atMs,
        end: LASTING.has(step.action) ? atMs + Math.round(Math.max(step.minutes, 0.25) * MIN) : null,
      });
    });
  }
  return out.sort((a, b) => a.at - b.at || a.routineId.localeCompare(b.routineId) || a.index - b.index);
}

/** How late an event may still happen: a stack can open a few minutes late; a sound only right away. */
const GRACE: Record<string, number> = { open: 10 * MIN, 'stop-music': 10 * MIN, 'next-screen': MIN, sound: 30_000, 'timer-end': 30_000 };

/** Something to do once: a step's event, or a timer's sound when it ends. */
export interface DueEvent { key: string; kind: 'step' | 'timer-end'; step: RoutineStep; planned: PlannedStep; at: number }

/** The events due now that haven't been done: opening a stack, a sound, the music stopping, the next screen, a timer's end. */
export function dueEvents(steps: PlannedStep[], now: number, done: Set<string>): DueEvent[] {
  const due: DueEvent[] = [];
  for (const p of steps) {
    if (p.step.action === 'timer' && p.end != null) {
      const key = p.key + ':end';
      if (p.end <= now && now - p.end < GRACE['timer-end']! && !done.has(key)) due.push({ key, kind: 'timer-end', step: p.step, planned: p, at: p.end });
      continue;
    }
    const grace = GRACE[p.step.action];
    if (grace == null) continue; // music and messages last; they aren't events
    if (p.at <= now && now - p.at < grace && !done.has(p.key)) due.push({ key: p.key, kind: 'step', step: p.step, planned: p, at: p.at });
  }
  // Several stacks due at once (a late start): only the latest one opens.
  const opens = due.filter((e) => e.step.action === 'open');
  const last = opens[opens.length - 1];
  return due.filter((e) => e.step.action !== 'open' || e === last).sort((a, b) => a.at - b.at);
}

export interface ShowingTimer { key: string; title: string; text: string; startedAt: number; endsAt: number; sound: string }
export interface ShowingMessage { key: string; title: string; text: string; until: number }

/** A timer stays up for a moment after it ends, so the room sees it reach zero. */
const TIMES_UP = 8_000;

/**
 * What shows at a moment: timers counting down, messages, and the music that should be playing (with
 * when it should stop: its minutes, or a stop step, whichever comes first).
 */
export function showingNow(steps: PlannedStep[], now: number, dismissed: Set<string>): { timers: ShowingTimer[]; messages: ShowingMessage[]; music: PlannedStep | null; musicUntil: number | null } {
  const timers: ShowingTimer[] = [];
  const messages: ShowingMessage[] = [];
  let music: PlannedStep | null = null;
  let musicUntil: number | null = null;
  const stops = steps.filter((p) => p.step.action === 'stop-music').map((p) => p.at);
  for (const p of steps) {
    if (p.end == null || p.at > now || dismissed.has(p.key)) continue;
    if (p.step.action === 'timer' && now < p.end + TIMES_UP) {
      timers.push({ key: p.key, title: p.title, text: p.step.text, startedAt: p.at, endsAt: p.end, sound: p.step.sound });
    } else if (p.step.action === 'message' && now < p.end) {
      messages.push({ key: p.key, title: p.title, text: p.step.text, until: p.end });
    } else if (p.step.action === 'music') {
      const stop = stops.find((t) => t > p.at);
      const until = Math.min(p.end, stop ?? Infinity);
      if (now < until && (!music || p.at >= music.at)) { music = p; musicUntil = until; } // the latest music wins
    }
  }
  return { timers, messages, music, musicUntil };
}

/** The next steps after a moment, soonest first. */
export function nextSteps(steps: PlannedStep[], now: number, count: number): PlannedStep[] {
  return steps.filter((p) => p.at > now).slice(0, count);
}
