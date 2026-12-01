// Runs the teacher's routines while the app is open (loaded on demand, once there are routines).
// The clock decides everything (core's routines.ts): every window shows the same timers and messages,
// and one window (the leader, chosen with a Web Lock; never a projector window) does the events once:
// opening a stack, a sound, the next screen, starting and stopping music. Done and dismissed steps are
// kept per day in this browser, so a reload doesn't repeat them.
import { reactive } from 'vue';
import { stepsOn, dueEvents, showingNow, nextSteps, parseClock } from '@classroomstack/core';
import { repo, store } from './repo.js';
import { isProjector } from './presenter.js';
import { music, playMusic, stopMusic } from './music.js';
import { playSound } from '../kit/audio.js';
import { today } from '../kit/day.js';
import { periodsOf } from './classroom.js';

export const routines = reactive({
  steps: [], // today's steps, in time order
  showing: { timers: [], messages: [], music: null, musicUntil: null },
  next: [], // the next few steps
  leader: false, // this window does the events
  pausedUntil: null,
  trial: null, // { routineId, start }: a routine tried out now
  count: 0, // routines that exist, in any class
});

const handlers = { open: null, nextScreen: null, opened: null };
/** The app tells the runner how to open a stack and move to the next screen. */
export function setRoutineHandlers(h) { Object.assign(handlers, h); }

// ---- done and dismissed, per day (this browser)
const KEY = (what) => `cs.routines.${what}`;
function readSet(what, day) {
  try { const v = JSON.parse(localStorage.getItem(KEY(what)) || 'null'); return new Set(v && v.day === day ? v.keys : []); } catch { return new Set(); }
}
function writeSet(what, day, set) {
  try { localStorage.setItem(KEY(what), JSON.stringify({ day, keys: [...set].slice(-400) })); } catch { /* private window */ }
}
let day = today();
let done = readSet('done', day);
let dismissed = readSet('dismissed', day);

/** Hide a timer or a message (or stop a routine's music) for the rest of the day, in every window. */
export function dismiss(key) {
  dismissed.add(key);
  writeSet('dismissed', day, dismissed);
  if (music.key === key) stopMusic();
  tick();
}
/** Skip the next step (it won't run today). */
export function skipNext() {
  const next = routines.next[0];
  if (!next) return;
  done.add(next.key);
  dismissed.add(next.key);
  if (next.step.action === 'timer') done.add(next.key + ':end');
  writeSet('done', day, done);
  writeSet('dismissed', day, dismissed);
  tick();
}
/** Pause routines through a day (YYYY-MM-DD), or resume with null. */
export async function pauseUntil(date) {
  await repo.settings.update({ routinesPausedUntil: date });
  routines.pausedUntil = date;
  if (date && music.owner === 'routine') stopMusic();
  recompute();
}
/** Try a routine now: its steps run from this moment, today only, even if it's off or paused. */
export function tryNow(routineId) {
  routines.trial = { routineId, start: Date.now() };
  recompute();
}
export function stopTrial() {
  routines.trial = null;
  if (music.owner === 'routine') stopMusic();
  recompute();
}

// ---- the data, read again whenever routines, classes or settings change
let list = [];
let classes = {};
async function reload() {
  const [all, cls, settings] = await Promise.all([repo.routines.list(), repo.classes.list(), repo.settings.get()]);
  list = all;
  classes = Object.fromEntries(cls.map((c) => [c.id, { id: c.id, periods: periodsOf(c) }])); // the starter periods until the teacher sets their own
  routines.pausedUntil = settings.routinesPausedUntil || null;
  routines.count = all.length;
  recompute();
}

function trialSteps(now) {
  const tr = routines.trial;
  const r = tr && list.find((x) => x.id === tr.routineId);
  if (!r) return [];
  const d = new Date(tr.start);
  const minute = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()).getTime();
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const placed = stepsOn([{ ...r, on: true, days: [0, 1, 2, 3, 4, 5, 6], start: { ...r.start, kind: 'time', time: hhmm } }], classes, now);
  const shift = tr.start - minute; // to the second the teacher pressed Try it
  const steps = placed.map((p) => ({ ...p, key: 'trial:' + tr.start + ':' + p.key, at: p.at + shift, end: p.end == null ? null : p.end + shift }));
  const last = Math.max(...steps.map((p) => p.end ?? p.at));
  if (now > last + 15_000) { routines.trial = null; return []; }
  return steps;
}

function recompute() {
  const now = Date.now();
  const trial = trialSteps(now);
  routines.steps = [...stepsOn(list, classes, now, { pausedUntil: routines.pausedUntil }), ...trial].sort((a, b) => a.at - b.at || a.index - b.index);
  tick();
}

// ---- every second: what shows, and (the leader) what to do
const startedMusic = new Set();
function tick() {
  const now = Date.now();
  const d = today();
  if (d !== day) { day = d; done = readSet('done', day); dismissed = readSet('dismissed', day); startedMusic.clear(); recompute(); return; }
  if (routines.trial && !trialSteps(now).length) { recompute(); return; }
  routines.showing = showingNow(routines.steps, now, dismissed);
  routines.next = nextSteps(routines.steps, now, 3);
  if (!routines.leader) return;
  const due = dueEvents(routines.steps, now, done);
  for (const e of due) {
    done.add(e.key);
    run(e);
  }
  if (due.length) writeSet('done', day, done);
  const want = routines.showing.music;
  if (want && music.key !== want.key && !startedMusic.has(want.key)) {
    startedMusic.add(want.key);
    playMusic(want.step.music, { key: want.key, owner: 'routine', until: routines.showing.musicUntil });
  } else if (!want && music.owner === 'routine') stopMusic();
}

function run(e) {
  const s = e.step;
  try {
    if (e.kind === 'timer-end') playSound(s.sound || 'chime');
    else if (s.action === 'sound') playSound(s.sound || 'chime');
    else if (s.action === 'stop-music') { if (music.owner === 'routine') stopMusic(); }
    else if (s.action === 'next-screen') { if (handlers.nextScreen) handlers.nextScreen(); }
    else if (s.action === 'open' && s.stackId && handlers.open) handlers.open(s.stackId, s.screenId, e.planned.title);
  } catch (err) { console.error('[classroomstack] routine step', err); }
}

/** "8:40" in the teacher's clock format, for a step's time. */
export function clockOf(ms, format = '12h') {
  const d = new Date(ms);
  const h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
  return format === '24h' ? `${h}:${m}` : `${((h + 11) % 12) + 1}:${m}`;
}
export { parseClock };

let started = false;
/** Start the runner (once). */
export function startRoutines() {
  if (started) return;
  started = true;
  reload();
  store.subscribe((e) => { if (e.coll === 'routines' || e.coll === 'classes' || e.coll === 'settings') reload(); });
  window.addEventListener('storage', (e) => {
    if (e.key === KEY('dismissed')) { dismissed = readSet('dismissed', day); tick(); }
    if (e.key === KEY('done')) done = readSet('done', day);
  });
  // tick on each second's edge, so a countdown changes in step with the clock
  setTimeout(() => { tick(); setInterval(tick, 1000); }, 1000 - (Date.now() % 1000));
  if (isProjector) return; // a projector window only shows
  if (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request) {
    navigator.locks.request('classroomstack-routines', () => { routines.leader = true; tick(); return new Promise(() => {}); }).catch(() => { routines.leader = true; });
  } else routines.leader = true;
}
