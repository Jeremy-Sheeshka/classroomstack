// W6-17: the class quiz game, the rules on their own and through the rooms API.
import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as pathJoin } from 'node:path';
import { newQuiz, join, answer, step, points, cleanName, forDevice, forBoard, QuizQuestions, MAX_PLAYERS } from '../src/api/quiz.ts';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';

const QS = QuizQuestions.parse([
  { q: 'What is 6 × 7?', options: ['42', '36', '48'], answer: 0, seconds: 20 },
  { q: 'Capital of Manitoba?', options: ['Regina', 'Winnipeg'], answer: 1, seconds: 10 },
]);

describe('quiz rules', () => {
  it('scores a right answer by speed, a wrong one nothing', () => {
    expect(points(true, 0, 20)).toBe(1000);
    expect(points(true, 10_000, 20)).toBe(750);
    expect(points(true, 25_000, 20)).toBe(500);
    expect(points(false, 100, 20)).toBe(0);
  });
  it('keeps nicknames tidy and different', () => {
    expect(cleanName('  Ava <b>B.</b> 🚀 ')).toBe('Ava bB.b');
    expect(cleanName('🚀🚀')).toBe('');
    const quiz = newQuiz(QS);
    expect(join(quiz, 'v-ava', 'Ava')).toEqual({ ok: true });
    expect(join(quiz, 'v-other', 'ava')).toEqual({ ok: false, code: 'name_taken' });
    expect(join(quiz, 'v-ava', 'Ava B')).toEqual({ ok: true }); // a new name for the same device
    expect(join(quiz, 'v-x', '!!!')).toEqual({ ok: false, code: 'bad_name' });
    for (let i = 0; quiz.players.size < MAX_PLAYERS; i++) join(quiz, 'v' + i, 'P' + i);
    expect(join(quiz, 'v-late', 'Late')).toEqual({ ok: false, code: 'full' });
  });
  it('plays a game: questions, answers once each and in time, reveal, next, the end', () => {
    const quiz = newQuiz(QS);
    join(quiz, 'v-ava', 'Ava');
    join(quiz, 'v-ben', 'Ben');
    expect(answer(quiz, 'v-ava', 0, 0)).toEqual({ ok: false, code: 'not_now' });
    expect(step(quiz, 'reveal', 0)).toBe(false);
    step(quiz, 'start', 1000);
    expect(forDevice(quiz, 'v-ava', 3000).question).toEqual({ q: 'What is 6 × 7?', options: ['42', '36', '48'], seconds: 20, left: 18_000 });
    expect(forDevice(quiz, 'v-ava', 3000)).not.toHaveProperty('question.answer');
    expect(answer(quiz, 'v-ava', 0, 3000)).toEqual({ ok: true });
    expect(answer(quiz, 'v-ava', 1, 4000)).toEqual({ ok: false, code: 'answered' });
    expect(answer(quiz, 'v-ben', 2, 30_000)).toEqual({ ok: false, code: 'too_late' });
    expect(answer(quiz, 'v-nobody', 0, 3000)).toEqual({ ok: false, code: 'not_playing' });
    expect(forBoard(quiz, 5000)).toMatchObject({ phase: 'question', answered: 1, counts: [1, 0, 0], question: { answer: null } });
    step(quiz, 'reveal', 22_000);
    expect(forBoard(quiz, 22_000)).toMatchObject({ question: { answer: 0 }, players: [{ name: 'Ava', score: 950 }, { name: 'Ben', score: 0 }] });
    expect(forDevice(quiz, 'v-ava', 22_000)).toMatchObject({ reveal: { answer: 0 }, you: { score: 950, rank: 1, last: { correct: true, points: 950 } } });
    expect(forDevice(quiz, 'v-ben', 22_000).you).toMatchObject({ rank: 2, last: null });
    step(quiz, 'next', 30_000);
    answer(quiz, 'v-ben', 1, 30_000);
    step(quiz, 'reveal', 31_000);
    step(quiz, 'next', 32_000); // the last question: the end
    expect(forDevice(quiz, 'v-ben', 32_000)).toMatchObject({ phase: 'end', podium: [{ name: 'Ben', score: 1000 }, { name: 'Ava', score: 950 }] });
    step(quiz, 'restart', 40_000);
    expect(forBoard(quiz, 40_000)).toMatchObject({ phase: 'lobby', players: [{ name: 'Ava', score: 0 }, { name: 'Ben', score: 0 }] });
  });
  it('checks the questions', () => {
    expect(() => QuizQuestions.parse([])).toThrow();
    expect(() => QuizQuestions.parse([{ q: 'Q', options: ['a', 'b'], answer: 3 }])).toThrow(/right answer/);
    expect(QuizQuestions.parse([{ q: 'Q', options: ['a', 'b'], answer: 1 }])[0]!.seconds).toBe(20);
  });
  it('keeps discussion open across fast, slow and untimed answers, revealing only on teacher action', () => {
    const quiz = newQuiz(QS, 'discussion');
    for (const id of ['fast', 'slow', 'later']) expect(join(quiz, id, 'unused nickname')).toEqual({ ok: true });
    step(quiz, 'start', 0);
    for (const [id, time] of [['fast', 1_000], ['slow', 15_000], ['later', 90_000]] as const) {
      expect(answer(quiz, id, 0, time)).toEqual({ ok: true });
      expect(quiz.players.get(id)).toEqual({ answers: new Map([[0, { option: 0 }]]) });
    }
    expect(answer(quiz, 'fast', 1, 99_000)).toMatchObject({ code: 'answered' });
    const board = forBoard(quiz, 100_000);
    expect(board).toMatchObject({ mode: 'discussion', phase: 'question', answered: 3, playerCount: 3, counts: null });
    for (const k of ['players', 'startedAt', 'question.seconds']) expect(board).not.toHaveProperty(k);
    expect(forDevice(quiz, 'fast', 100_000).reveal).toBeNull();
    step(quiz, 'reveal', 101_000);
    const phone = forDevice(quiz, 'fast', 101_000);
    expect(phone).toEqual(forDevice(quiz, 'later', 101_000));
    expect(phone).toMatchObject({ reveal: { answer: 0, counts: [3, 0, 0] }, you: { answered: true, choice: 0 } });
    expect(forBoard(quiz, 101_000).counts).toEqual([3, 0, 0]);
    for (const k of ['you.rank', 'you.score', 'you.name', 'podium']) expect(phone).not.toHaveProperty(k);
    expect(answer(quiz, 'fast', 1, 102_000)).toMatchObject({ code: 'not_now' });
    step(quiz, 'next', 103_000);
    expect(forDevice(quiz, 'fast', 103_000)).toMatchObject({ phase: 'question', index: 1, you: { answered: false } });
    step(quiz, 'end', 104_000);
    expect(forDevice(quiz, 'fast', 104_000)).not.toHaveProperty('podium');
    step(quiz, 'restart', 105_000);
    expect(quiz.players.get('fast')).toEqual({ answers: new Map() });
  });
});

describe('the quiz in a room', () => {
  it('a teacher opens a game; students join by code with a nickname and answer; the board follows along', async () => {
    const tmp = (n: string) => mkdtempSync(pathJoin(tmpdir(), `cs-${n}-`));
    const app = createApp({ config: loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi' }), log: createLog('silent'), db: openDb(':memory:'), mailer: memoryMailer() });
    const call = (method: string, path: string, body?: unknown, cookie = '') => app.request(path, { method, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }, { incoming: { socket: { remoteAddress: '10.0.0.5', remotePort: 1, remoteFamily: 'IPv4' } } });
    const signup = await call('POST', '/api/v1/auth/signup', { email: 'q@school.ca', password: 'correct horse battery' });
    const cookie = /cs_session=[^;]*/.exec(signup.headers.get('set-cookie')!)![0];
    const t = async (method: string, path: string, body?: unknown) => (await call(method, path, body, cookie)).json() as Promise<Record<string, any>>;
    const room = await t('POST', '/api/v1/rooms', { kind: 'quiz', widgetId: 'w-quiz', questions: QS });
    expect(room).toMatchObject({ kind: 'quiz', quiz: { phase: 'lobby', total: 2, players: [] } });
    expect((await call('POST', `/api/v1/join/${room.code}/name`, { voter: 'device-ava-1', name: 'Ava' })).status).toBe(200);
    expect((await call('POST', `/api/v1/join/${room.code}/name`, { voter: 'device-zed-1', name: 'AVA' })).status).toBe(409);
    expect((await (await call('GET', `/api/v1/join/${room.code}?voter=device-ava-1`)).json())).toMatchObject({ kind: 'quiz', quiz: { phase: 'lobby', you: { name: 'Ava' } } });
    await t('PATCH', `/api/v1/rooms/${room.code}`, { quiz: 'start' });
    expect((await call('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-1', option: 0 })).status).toBe(200);
    expect((await call('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-1', option: 0 })).status).toBe(409);
    const board = await t('PATCH', `/api/v1/rooms/${room.code}`, { quiz: 'reveal' });
    expect(board.quiz).toMatchObject({ phase: 'reveal', counts: [1, 0, 0], question: { answer: 0 } });
    expect(board.quiz.players[0].name).toBe('Ava');
    expect((await call('PATCH', `/api/v1/rooms/${room.code}`, { quiz: 'start' }, cookie)).status).toBe(409); // not from here
    // Reopening this widget in the other mode requires a fresh join on the same code.
    const discussion = await t('POST', '/api/v1/rooms', { kind: 'quiz', widgetId: 'w-quiz', questions: QS, mode: 'discussion' });
    expect(discussion).toMatchObject({ code: room.code, quiz: { mode: 'discussion', playerCount: 0 } });
    const rejoin = await call('POST', `/api/v1/join/${room.code}/name`, { voter: 'device-ava-1', name: '' });
    expect(await rejoin.json()).toMatchObject({ quiz: { mode: 'discussion', you: { answered: false } } });
    const firstQuestion = await t('PATCH', `/api/v1/rooms/${room.code}`, { quiz: 'start' });
    await t('PATCH', `/api/v1/rooms/${room.code}`, { quiz: 'reveal' });
    await t('PATCH', `/api/v1/rooms/${room.code}`, { quiz: 'next' });
    const stale = await call('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-1', version: firstQuestion.version, option: 0 });
    expect(stale.status).toBe(409);
    expect((await t('GET', `/api/v1/rooms/${room.code}`)).quiz.answered).toBe(0);
    const competition = await t('POST', '/api/v1/rooms', { kind: 'quiz', widgetId: 'w-quiz', questions: QS, mode: 'competition' });
    expect(competition.quiz.players).toEqual([]);
  });
});
