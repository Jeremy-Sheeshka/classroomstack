// Live polls, exit tickets, word clouds, quiz games and buzzers: a teacher opens a room with a 6-digit
// code, and students answer from their own devices: a choice (kind 'poll'), a few words (kind 'ticket',
// an exit ticket), up to three short words for a cloud (kind 'cloud'), quiz questions in discussion or
// competition mode (kind 'quiz', rules in quiz.ts), or a buzzer with a name (kind 'buzz': who buzzed first).
//   Teacher (signed in):  POST   /api/v1/rooms               { widgetId, kind, question, options } → { code }
//                         GET    /api/v1/rooms/:code         the question and the counts so far
//                         PATCH  /api/v1/rooms/:code         { question?, options?, open? }
//                         DELETE /api/v1/rooms/:code         end it
//                         PATCH  /api/v1/rooms/:code         { quiz: start|reveal|next|end|restart } (a quiz game)
//   Students (no account): GET   /api/v1/join/:code[?voter=] the question (and choices); a quiz: where the game is, and how you're doing
//                          POST  /api/v1/join/:code/vote     { voter, option } or { voter, text }
//                          POST  /api/v1/join/:code/name     { voter, name } (a quiz game's nickname, a buzzer's name)
//                          POST  /api/v1/join/:code/buzz     { voter } → { place } (once a round; PATCH { clear } starts the next)
// Students are anonymous: a vote is a random device id and a choice, nothing else. Rooms live in this
// server's memory only and end two hours after their last use (or when the teacher ends them).
// Devices ask every few seconds over plain HTTP, which works through school firewalls that block
// WebSockets. Wrong codes are limited per address, so codes can't be guessed.
import { randomInt } from 'node:crypto';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import type { Config } from '../config.ts';
import type { Db } from '../db.ts';
import { createLimiter } from '../limit.ts';
import { apiError, clientIp, readJson } from '../http.ts';
import { requireUser, type AuthVars } from '../auth/routes.ts';
import { QuizMode, QuizQuestions, newQuiz, join as joinQuiz, answer as answerQuiz, step as stepQuiz, forBoard, forDevice, cleanName, MAX_PLAYERS, type Quiz } from './quiz.ts';

const IDLE_MS = 2 * 60 * 60 * 1000;
const MAX_ROOMS_PER_TEACHER = 10;
const MAX_DEVICES = 1000; // a poll, ticket or cloud: room for a school assembly, but not for a script making up devices

interface Room {
  code: string;
  owner: string;
  widgetId: string;
  kind: 'poll' | 'ticket' | 'quiz' | 'cloud' | 'buzz';
  words?: Map<string, string[]>; // word clouds: each device's words, up to three
  buzz?: Buzz;
  quiz?: Quiz;
  answers: Map<string, string>; // exit tickets: one answer per device, the latest
  question: string;
  options: string[];
  open: boolean;
  votes: Map<string, number>;
  version: number; // goes up when the question, choices or open state change (devices refresh then)
  usedAt: number;
}

// Buzzers: each device's name, and this round's buzzes in the order they reached the server.
interface Buzz { names: Map<string, string>; order: { voter: string; at: number }[] }

const Text = z.string().trim().max(300);
const Options = z.array(z.string().trim().max(120)).min(2, 'A poll needs at least two choices.').max(12);
// a room without a kind is a poll (as the first version of the Poll widget sends)
const NewRoom = z.preprocess((v) => (v && typeof v === 'object' && !('kind' in v) ? { ...v, kind: 'poll' } : v), z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('poll'), widgetId: z.string().min(1).max(100), question: Text, options: Options }),
  z.object({ kind: z.literal('ticket'), widgetId: z.string().min(1).max(100), question: Text.min(1, 'Write the question first.') }),
  z.object({ kind: z.literal('quiz'), widgetId: z.string().min(1).max(100), questions: QuizQuestions, mode: QuizMode.default('competition') }),
  z.object({ kind: z.literal('cloud'), widgetId: z.string().min(1).max(100), question: Text.min(1, 'Write the question first.') }),
  z.object({ kind: z.literal('buzz'), widgetId: z.string().min(1).max(100) }),
]));
const Change = z.object({ question: Text.optional(), options: Options.optional(), open: z.boolean().optional(), clear: z.boolean().optional(), quiz: z.enum(['start', 'reveal', 'next', 'end', 'restart']).optional() });
const Name = z.object({ voter: z.string().min(8).max(100), name: z.string().max(60) });
const BuzzIn = z.object({ voter: z.string().min(8).max(100) });
const Vote = z.union([
  z.object({ voter: z.string().min(8).max(100), option: z.number().int().min(0).max(11), version: z.number().int().positive().optional() }),
  z.object({ voter: z.string().min(8).max(100), text: z.string().trim().min(1, 'Write an answer first.').max(280, 'Keep it to 280 characters.') }),
]);

export function createRooms() {
  const rooms = new Map<string, Room>();
  const sweep = () => { const now = Date.now(); for (const [code, r] of rooms) if (now - r.usedAt > IDLE_MS) rooms.delete(code); };
  return {
    rooms,
    sweep,
    newCode() {
      for (;;) { const code = String(randomInt(100000, 1000000)); if (!rooms.has(code)) return code; }
    },
    get(code: string) {
      sweep();
      const r = rooms.get(code);
      if (r) r.usedAt = Date.now();
      return r;
    },
  };
}
export type Rooms = ReturnType<typeof createRooms>;

const counts = (r: Room) => { const c = r.options.map(() => 0); for (const v of r.votes.values()) if (v < c.length) c[v]!++; return c; };
const place = (b: Buzz, voter: string | null) => (voter ? b.order.findIndex((x) => x.voter === voter) + 1 || null : null);
const forStudents = (r: Room, voter: string | null = null) => (r.quiz
  ? { kind: r.kind, version: r.version, quiz: forDevice(r.quiz, voter, Date.now()) }
  : r.buzz
    ? { kind: r.kind, open: r.open, version: r.version, name: (voter && r.buzz.names.get(voter)) || null, place: place(r.buzz, voter) }
  : r.words
    ? { kind: r.kind, question: r.question, open: r.open, version: r.version, sent: voter ? (r.words.get(voter) || []).length : 0, max: CLOUD_MAX }
    : { kind: r.kind, question: r.question, options: r.options, open: r.open, version: r.version });
const CLOUD_MAX = 3;
/** A cloud's words, most sent first: the same word in any case counts together, shown as first sent. */
function cloudWords(r: Room) {
  const seen = new Map<string, { text: string; count: number }>();
  for (const list of r.words!.values()) for (const w of list) {
    const k = w.toLocaleLowerCase();
    const e = seen.get(k);
    if (e) e.count++; else seen.set(k, { text: w, count: 1 });
  }
  return [...seen.values()].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text)).slice(0, 150);
}
const forTeacher = (r: Room) => (r.quiz
  ? { code: r.code, widgetId: r.widgetId, kind: r.kind, version: r.version, quiz: forBoard(r.quiz, Date.now()) }
  : r.buzz
    ? { code: r.code, widgetId: r.widgetId, kind: r.kind, open: r.open, version: r.version, players: r.buzz.names.size,
      buzzes: r.buzz.order.map((b) => ({ name: r.buzz!.names.get(b.voter) || '?', ms: b.at - r.buzz!.order[0]!.at })) }
  : r.words
    ? { code: r.code, widgetId: r.widgetId, kind: r.kind, question: r.question, open: r.open, version: r.version, words: cloudWords(r), voters: r.words.size }
    : {
    code: r.code, widgetId: r.widgetId, ...forStudents(r),
    ...(r.kind === 'poll' ? { counts: counts(r), voters: r.votes.size } : { answers: [...r.answers.values()], voters: r.answers.size }),
  });

export function roomRoutes({ db, config, rooms }: { db: Db; config: Config; rooms: Rooms }) {
  const r = new Hono<AuthVars>();
  r.use('*', requireUser(db));
  const mine = (code: string, user: string) => { const room = rooms.get(code); return room && room.owner === user ? room : undefined; };

  r.post('/', async (c) => {
    const body = await readJson(c, NewRoom);
    if (body instanceof Response) return body;
    const user = c.var.user.id;
    rooms.sweep();
    const options = body.kind === 'poll' ? body.options : [];
    const question = body.kind === 'quiz' || body.kind === 'buzz' ? '' : body.question;
    // one room per widget: opening it again gives the same room back (a quiz starts over with its players)
    for (const room of rooms.rooms.values()) if (room.owner === user && room.widgetId === body.widgetId) {
      const quiz = body.kind === 'quiz' ? newQuiz(body.questions, body.mode) : undefined;
      if (quiz && room.quiz?.mode === quiz.mode) {
        quiz.players = room.quiz.players;
        stepQuiz(quiz, 'restart', Date.now());
      }
      // buzzers keep their names (a new round, not a new class)
      const buzz = body.kind === 'buzz' ? { names: room.buzz ? room.buzz.names : new Map(), order: [] } : undefined;
      Object.assign(room, { kind: body.kind, question, options, quiz, buzz, words: body.kind === 'cloud' ? new Map() : undefined, open: true, version: room.version + 1, usedAt: Date.now() });
      return c.json(forTeacher(room));
    }
    if ([...rooms.rooms.values()].filter((x) => x.owner === user).length >= MAX_ROOMS_PER_TEACHER) {
      return apiError(c, 429, 'too_many_rooms', 'End a live poll you no longer need, then start this one.');
    }
    const room: Room = { code: rooms.newCode(), owner: user, widgetId: body.widgetId, kind: body.kind, question, options, open: true, votes: new Map(), answers: new Map(), version: 1, usedAt: Date.now(), ...(body.kind === 'quiz' ? { quiz: newQuiz(body.questions, body.mode) } : {}), ...(body.kind === 'cloud' ? { words: new Map() } : {}), ...(body.kind === 'buzz' ? { buzz: { names: new Map(), order: [] } } : {}) };
    rooms.rooms.set(room.code, room);
    return c.json(forTeacher(room), 201);
  });

  r.get('/:code', (c) => {
    const room = mine(c.req.param('code'), c.var.user.id);
    return room ? c.json(forTeacher(room)) : apiError(c, 404, 'room_ended', 'This live poll has ended.');
  });

  r.patch('/:code', async (c) => {
    const room = mine(c.req.param('code'), c.var.user.id);
    if (!room) return apiError(c, 404, 'room_ended', 'This live poll has ended.');
    const body = await readJson(c, Change);
    if (body instanceof Response) return body;
    if (body.quiz) {
      if (!room.quiz || !stepQuiz(room.quiz, body.quiz, Date.now())) return apiError(c, 409, 'not_now', 'The game isn\'t at that point.');
      room.version++;
      return c.json(forTeacher(room));
    }
    if (body.options && body.options.length !== room.options.length) room.votes.clear(); // new choices: votes start over
    if (body.clear) { room.votes.clear(); room.answers.clear(); room.words?.clear(); if (room.buzz) room.buzz.order = []; }
    if (body.question !== undefined) room.question = body.question;
    if (body.options) room.options = body.options;
    if (body.open !== undefined) room.open = body.open;
    room.version++;
    return c.json(forTeacher(room));
  });

  r.delete('/:code', (c) => {
    const room = mine(c.req.param('code'), c.var.user.id);
    if (room) rooms.rooms.delete(room.code);
    return c.json({ ok: true });
  });

  return r;
}

export function joinRoutes({ config, rooms }: { config: Config; rooms: Rooms }) {
  const r = new Hono();
  // A whole school shares one address, so tries are generous (12,000 a minute is five classes of 30
  // playing a quiz game at once, each device asking every second); wrong codes are not.
  const wrongCodes = createLimiter({ max: 20, windowMs: 10 * 60 * 1000 });
  const perAddress = createLimiter({ max: 12_000, windowMs: 60 * 1000 });

  r.use('*', async (c, next) => {
    if (!perAddress.take(clientIp(c, config))) return apiError(c, 429, 'too_many', 'Too many tries. Wait a minute, then try again.');
    return next();
  });
  const find = (c: Context) => {
    const code = c.req.param('code') ?? '';
    const room = /^\d{6}$/.test(code) ? rooms.get(code) : undefined;
    if (!room && !wrongCodes.take(clientIp(c, config))) return { error: apiError(c, 429, 'too_many', 'Too many wrong codes. Wait a few minutes, then try again.') };
    if (!room) return { error: apiError(c, 404, 'unknown_code', 'That code doesn\'t match a live poll. Check the code on your teacher\'s screen.') };
    return { room };
  };

  r.get('/:code', (c) => {
    const { room, error } = find(c);
    const voter = c.req.query('voter');
    return error ?? c.json(forStudents(room!, voter && voter.length <= 100 ? voter : null));
  });

  // Register this device. Only a competition or buzzer uses the submitted nickname.
  const QUIZ_ERRORS: Record<string, [number, string]> = {
    bad_name: [400, 'Choose a name with letters or numbers.'],
    name_taken: [409, 'Someone already has that name. Choose another.'],
    full: [403, 'This game is full.'],
    over: [409, 'This game is over.'],
    not_playing: [403, 'Join the room first.'],
    not_now: [409, 'Wait for the next question.'],
    too_late: [409, 'Time\'s up for this question.'],
    answered: [409, 'You already answered this one.'],
    invalid: [400, 'That answer isn\'t one of the choices.'],
  };
  r.post('/:code/name', async (c) => {
    const { room, error } = find(c);
    if (error) return error;
    if (!room!.quiz && !room!.buzz) return apiError(c, 400, 'invalid', 'This isn\'t a quiz game.');
    const body = await readJson(c, Name);
    if (body instanceof Response) return body;
    const res = room!.buzz ? nameBuzzer(room!.buzz, body.voter, body.name) : joinQuiz(room!.quiz!, body.voter, body.name);
    if (!res.ok) { const [status, msg] = QUIZ_ERRORS[res.code]!; return apiError(c, status as 400, res.code, msg); }
    return c.json(forStudents(room!, body.voter));
  });

  // Buzzers: once a round; buzzing again just says where you came.
  r.post('/:code/buzz', async (c) => {
    const { room, error } = find(c);
    if (error) return error;
    if (!room!.buzz) return apiError(c, 400, 'invalid', 'This isn\'t a buzzer.');
    const body = await readJson(c, BuzzIn);
    if (body instanceof Response) return body;
    const b = room!.buzz;
    if (!b.names.has(body.voter)) return apiError(c, 403, 'not_playing', 'Choose a name first.');
    if (!place(b, body.voter)) {
      if (!room!.open) return apiError(c, 409, 'closed', 'The buzzers are off right now.');
      b.order.push({ voter: body.voter, at: Date.now() });
    }
    return c.json({ place: place(b, body.voter) });
  });

  r.post('/:code/vote', async (c) => {
    const { room, error } = find(c);
    if (error) return error;
    if (!room!.open) return apiError(c, 409, 'closed', 'Voting is closed right now.');
    const body = await readJson(c, Vote);
    if (body instanceof Response) return body;
    if (room!.quiz) {
      if ('text' in body) return apiError(c, 400, 'invalid', 'A quiz takes a choice, not words.');
      if (body.version !== undefined && body.version !== room!.version) return apiError(c, 409, 'question_changed', 'The teacher has moved on from that question.');
      const res = answerQuiz(room!.quiz, body.voter, body.option, Date.now());
      if (!res.ok) { const [status, msg] = QUIZ_ERRORS[res.code]!; return apiError(c, status as 400, res.code, msg); }
      return c.json({ ok: true });
    }
    const devices = room!.words ?? (room!.kind === 'ticket' ? room!.answers : room!.votes);
    if (!devices.has(body.voter) && devices.size >= MAX_DEVICES) return apiError(c, 403, 'full', 'This live poll is full.');
    if ('text' in body && room!.words) {
      const word = body.text.replace(/\s+/g, ' ').trim();
      if (word.length > 30) return apiError(c, 400, 'too_long', 'Keep it to a word or two (30 letters at most).');
      const mine = room!.words.get(body.voter) || [];
      if (mine.some((w) => w.toLocaleLowerCase() === word.toLocaleLowerCase())) return apiError(c, 409, 'same_word', 'You sent that word already.');
      if (mine.length >= CLOUD_MAX) return apiError(c, 409, 'enough', 'You\'ve sent your three words.');
      room!.words.set(body.voter, [...mine, word]);
      return c.json({ ok: true });
    }
    if ('text' in body) {
      if (room!.kind !== 'ticket') return apiError(c, 400, 'invalid', 'This poll takes a choice, not words.');
      room!.answers.set(body.voter, body.text); // answering again replaces the answer
      return c.json({ ok: true });
    }
    if (room!.kind !== 'poll' || body.option >= room!.options.length) return apiError(c, 400, 'invalid', 'That choice isn\'t in this poll.');
    room!.votes.set(body.voter, body.option); // voting again changes the vote
    return c.json({ ok: true });
  });

  return r;
}

/** A buzzer's name: as a quiz's nickname (letters and numbers, no one else's). */
function nameBuzzer(b: Buzz, voter: string, name: string): { ok: true } | { ok: false; code: 'bad_name' | 'name_taken' | 'full' } {
  const clean = cleanName(name);
  if (!clean) return { ok: false, code: 'bad_name' };
  if ([...b.names.entries()].some(([v, n]) => v !== voter && n.toLocaleLowerCase() === clean.toLocaleLowerCase())) return { ok: false, code: 'name_taken' };
  if (!b.names.has(voter) && b.names.size >= MAX_PLAYERS) return { ok: false, code: 'full' };
  b.names.set(voter, clean);
  return { ok: true };
}
