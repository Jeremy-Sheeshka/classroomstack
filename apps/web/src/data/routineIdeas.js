// Starting ideas for routines (our own, written for this app). Each fits itself to the class's
// periods when it can: morning arrival five minutes before the first period, a tidy-up two minutes
// before the period that ends at recess or lunch... and falls back to a clock time when the periods
// have no times.
import { periodTimes } from '@classroomstack/core';
import { t } from '../kit/i18n.js';

export const IDEAS = ['morning', 'tidy', 'brain', 'donow', 'home'];

const step = (at, action, more = {}) => ({ at, action, stackId: null, screenId: null, minutes: 5, text: '', sound: 'chime', music: '', ...more });
const BREAK = /recess|lunch|break|nutrition|récré|dîner|diner|pause|collation/i;

/** Where in the day an idea starts: a period's start or end if the class has timed periods, else a clock time. */
function anchor(periods, idea) {
  const times = periodTimes(periods);
  const timed = periods.map((p, i) => ({ p, i, ...times[i] })).filter((x) => x.start != null);
  const at = (x, kind, offset) => ({ kind, period: x.i, periodLabel: x.p.label, offset, time: '' });
  if (idea === 'morning' && timed[0]) return at(timed[0], 'period-start', -5);
  if (idea === 'donow' && timed[0]) return at(timed[0], 'period-start', 0);
  if (idea === 'home' && timed.length && timed[timed.length - 1].end != null) return at(timed[timed.length - 1], 'period-end', -5);
  if (idea === 'tidy') {
    // the period before recess or lunch: one named like a break, or else the first gap between periods
    const brk = timed.find((x) => BREAK.test(x.p.label));
    const before = brk ? timed.find((x) => x.i === brk.i - 1 && x.end != null)
      : timed.find((x, k) => x.end != null && timed[k + 1] && timed[k + 1].start > x.end);
    if (before) return at(before, 'period-end', -2);
  }
  return { kind: 'time', period: 0, periodLabel: '', offset: 0, time: { morning: '08:40', donow: '08:45', tidy: '10:13', brain: '11:00', home: '14:55' }[idea] };
}

/** A new routine from an idea, for a class with these periods. */
export function routineFromIdea(idea, periods = []) {
  const m = (k) => t(`routines.ideas.${idea}.${k}`);
  const steps = {
    morning: [step(0, 'music', { music: 'builtin:calm', minutes: 10 }), step(0, 'message', { text: m('message'), minutes: 10 }), step(10, 'sound', { sound: 'chime' })],
    tidy: [step(0, 'timer', { text: m('timer'), minutes: 2, sound: 'bell' }), step(0, 'music', { music: 'builtin:upbeat', minutes: 2 }), step(0, 'message', { text: m('message'), minutes: 2 })],
    brain: [step(0, 'music', { music: 'builtin:upbeat', minutes: 3 }), step(0, 'timer', { text: m('timer'), minutes: 3, sound: 'chime' }), step(0, 'message', { text: m('message'), minutes: 3 })],
    donow: [step(0, 'timer', { text: m('timer'), minutes: 5, sound: 'chime' }), step(0, 'message', { text: m('message'), minutes: 5 }), step(0, 'music', { music: 'builtin:focus', minutes: 5 })],
    home: [step(0, 'message', { text: m('message'), minutes: 5 }), step(0, 'timer', { text: m('timer'), minutes: 5, sound: 'bell' }), step(0, 'music', { music: 'builtin:upbeat', minutes: 5 })],
  }[idea];
  return { title: m('title'), on: true, days: [0, 1, 2, 3, 4], start: anchor(periods, idea), steps };
}
