// A teacher-paced discussion or a timed competition. Room state lives in memory.
import { z } from 'zod';

export const QuizQuestion = z.object({
  q: z.string().trim().min(1, 'Each question needs words.').max(200),
  options: z.array(z.string().trim().min(1).max(80)).min(2, 'Each question needs at least two answers.').max(4),
  answer: z.number().int().min(0).max(3),
  seconds: z.number().int().min(5).max(120).default(20),
}).refine((x) => x.answer < x.options.length, 'The right answer must be one of the answers.');
export type Question = z.infer<typeof QuizQuestion>;
export const QuizQuestions = z.array(QuizQuestion).min(1, 'Add at least one question.').max(50);

export const QuizMode = z.enum(['discussion', 'competition']);
type Mode = z.infer<typeof QuizMode>;
export interface Player { name?: string; score?: number; answers: Map<number, { option: number; ms?: number; points?: number }> }
export interface Quiz { mode: Mode; questions: Question[]; index: number; phase: 'lobby' | 'question' | 'reveal' | 'end'; startedAt: number; players: Map<string, Player> }

export const MAX_PLAYERS = 60;
const GRACE_MS = 1500; // a tap just as time runs out still counts

export const newQuiz = (questions: Question[], mode: Mode = 'competition'): Quiz => ({ mode, questions, index: -1, phase: 'lobby', startedAt: 0, players: new Map() });

/** A right answer scores 500, plus up to 500 more for answering quickly; a wrong one scores nothing. */
export function points(correct: boolean, ms: number, seconds: number) {
  if (!correct) return 0;
  return 500 + Math.round(500 * Math.max(0, 1 - ms / (seconds * 1000)));
}

/** A nickname a class can see: letters, numbers, spaces and a few marks, 1 to 20 characters. */
export function cleanName(name: string) {
  const s = (name || '').normalize('NFC').replace(/[^\p{L}\p{N} '._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  return s;
}

export type JoinResult = { ok: true } | { ok: false; code: 'bad_name' | 'name_taken' | 'full' | 'over' };
export function join(quiz: Quiz, voter: string, name: string): JoinResult {
  if (quiz.phase === 'end') return { ok: false, code: 'over' };
  const me = quiz.players.get(voter);
  if (!me && quiz.players.size >= MAX_PLAYERS) return { ok: false, code: 'full' };
  const player: Player = me ?? { answers: new Map() };
  if (quiz.mode === 'competition') {
    const clean = cleanName(name);
    if (!clean) return { ok: false, code: 'bad_name' };
    const taken = [...quiz.players.entries()].some(([v, p]) => v !== voter && p.name?.toLocaleLowerCase() === clean.toLocaleLowerCase());
    if (taken) return { ok: false, code: 'name_taken' };
    player.name = clean;
    player.score ??= 0;
  }
  quiz.players.set(voter, player);
  return { ok: true };
}

export type AnswerResult = { ok: true } | { ok: false; code: 'not_playing' | 'not_now' | 'too_late' | 'answered' | 'invalid' };
export function answer(quiz: Quiz, voter: string, option: number, now: number): AnswerResult {
  const me = quiz.players.get(voter);
  if (!me) return { ok: false, code: 'not_playing' };
  if (quiz.phase !== 'question') return { ok: false, code: 'not_now' };
  const q = quiz.questions[quiz.index]!;
  if (option < 0 || option >= q.options.length) return { ok: false, code: 'invalid' };
  if (me.answers.has(quiz.index)) return { ok: false, code: 'answered' };
  if (quiz.mode === 'competition') {
    const ms = now - quiz.startedAt;
    if (ms > q.seconds * 1000 + GRACE_MS) return { ok: false, code: 'too_late' };
    const p = points(option === q.answer, Math.min(ms, q.seconds * 1000), q.seconds);
    me.answers.set(quiz.index, { option, ms, points: p });
    me.score = (me.score ?? 0) + p;
  } else {
    me.answers.set(quiz.index, { option });
  }
  return { ok: true };
}

/** The teacher moves the game on: start (the first question), reveal, next (question or the end), end, restart. */
export function step(quiz: Quiz, to: 'start' | 'reveal' | 'next' | 'end' | 'restart', now: number): boolean {
  if (to === 'start' && quiz.phase === 'lobby') { quiz.index = 0; quiz.phase = 'question'; quiz.startedAt = now; return true; }
  if (to === 'reveal' && quiz.phase === 'question') { quiz.phase = 'reveal'; return true; }
  if (to === 'next' && quiz.phase === 'reveal') {
    if (quiz.index + 1 < quiz.questions.length) { quiz.index++; quiz.phase = 'question'; quiz.startedAt = now; } else quiz.phase = 'end';
    return true;
  }
  if (to === 'end' && quiz.phase !== 'end') { quiz.phase = 'end'; return true; }
  if (to === 'restart') {
    quiz.index = -1; quiz.phase = 'lobby'; quiz.startedAt = 0;
    for (const p of quiz.players.values()) { if (quiz.mode === 'competition') p.score = 0; p.answers.clear(); }
    return true;
  }
  return false;
}

export function leaderboard(quiz: Quiz) {
  const rows = [];
  for (const player of quiz.players.values()) {
    if (player.name !== undefined && player.score !== undefined) rows.push({ name: player.name, score: player.score });
  }
  return rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

function current(quiz: Quiz) {
  const q = quiz.questions[quiz.index];
  if (!q || (quiz.phase !== 'question' && quiz.phase !== 'reveal')) return null;
  const counts = q.options.map(() => 0);
  let answered = 0;
  for (const p of quiz.players.values()) { const a = p.answers.get(quiz.index); if (a) { counts[a.option]!++; answered++; } }
  return { q, counts, answered };
}

/** Response totals appear on the discussion board once the teacher opens the discussion. */
export function forBoard(quiz: Quiz, now: number) {
  const c = current(quiz);
  const timed = quiz.mode === 'competition';
  return {
    mode: quiz.mode, phase: quiz.phase, index: quiz.index, total: quiz.questions.length, playerCount: quiz.players.size,
    ...(timed ? { startedAt: quiz.startedAt, now, players: leaderboard(quiz) } : {}),
    question: c ? { q: c.q.q, options: c.q.options, ...(timed ? { seconds: c.q.seconds } : {}), answer: quiz.phase === 'reveal' ? c.q.answer : null } : null,
    counts: c && (timed || quiz.phase === 'reveal') ? c.counts : null,
    answered: c ? c.answered : 0,
  };
}

/** What a student's device shows: the question while it's on (never the answer), then how they did. */
export function forDevice(quiz: Quiz, voter: string | null, now: number) {
  const q = quiz.questions[quiz.index];
  const me = voter ? quiz.players.get(voter) : undefined;
  const mine = me && me.answers.get(quiz.index);
  const common = { mode: quiz.mode, phase: quiz.phase, index: quiz.index, total: quiz.questions.length, players: quiz.players.size };
  if (quiz.mode === 'discussion') {
    const showing = q && quiz.phase === 'reveal';
    return {
      ...common,
      question: q && quiz.phase === 'question' ? { q: q.q, options: q.options } : null,
      reveal: showing ? { q: q.q, options: q.options, answer: q.answer, counts: current(quiz)!.counts } : null,
      you: me ? { answered: !!mine, choice: mine?.option ?? null } : null,
    };
  }
  const board = leaderboard(quiz);
  return {
    ...common,
    question: q && quiz.phase === 'question' ? { q: q.q, options: q.options, seconds: q.seconds, left: Math.max(0, q.seconds * 1000 - (now - quiz.startedAt)) } : null,
    reveal: q && quiz.phase === 'reveal' ? { q: q.q, options: q.options, answer: q.answer } : null,
    you: me ? {
      name: me.name, score: me.score, rank: board.findIndex((p) => p.name === me.name) + 1, answered: !!mine,
      last: quiz.phase === 'reveal' || quiz.phase === 'end' ? (mine ? { correct: mine.option === q?.answer, points: mine.points } : null) : null,
    } : null,
    podium: quiz.phase === 'end' ? board.slice(0, 3) : null,
  };
}
