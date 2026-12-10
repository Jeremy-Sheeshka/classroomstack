// Live polls: a teacher's room, students voting from their own devices without accounts, and the
// limits that keep codes from being guessed.
import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';

const PW = 'correct horse battery';
const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));

function server() {
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi' });
  const app = createApp({ config, log: createLog('silent'), db: openDb(':memory:'), mailer: memoryMailer() });
  const call = async (method: string, path: string, body?: unknown, cookie = '', ip = '10.0.0.1') => {
    const res = await app.request(path, {
      method,
      headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }, { incoming: { socket: { remoteAddress: ip, remotePort: 1, remoteFamily: 'IPv4' } } });
    return res;
  };
  const teacher = async (email: string) => {
    const res = await call('POST', '/api/v1/auth/signup', { email, password: PW });
    const cookie = /cs_session=[^;]*/.exec(res.headers.get('set-cookie')!)![0];
    return (method: string, path: string, body?: unknown) => call(method, path, body, cookie);
  };
  const student = (ip = '10.0.0.9') => (method: string, path: string, body?: unknown) => call(method, path, body, '', ip);
  return { call, teacher, student };
}
const json = async (res: Response) => res.json() as Promise<Record<string, any>>;

describe('live polls', () => {
  it('a teacher opens a room; students see it, vote and change their minds; the teacher sees the counts', async () => {
    const { teacher, student } = server();
    const t = await teacher('a@school.ca');
    const room = await json(await t('POST', '/api/v1/rooms', { widgetId: 'w1', question: 'Ocean or space?', options: ['The ocean', 'Outer space'] }));
    expect(room.code).toMatch(/^\d{6}$/);
    const ava = student(), ben = student();
    expect(await json(await ava('GET', `/api/v1/join/${room.code}`))).toEqual({ kind: 'poll', question: 'Ocean or space?', options: ['The ocean', 'Outer space'], open: true, version: 1 });
    await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', option: 0 });
    await ben('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ben-456', option: 1 });
    await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', option: 1 }); // changed her mind
    expect(await json(await t('GET', `/api/v1/rooms/${room.code}`))).toMatchObject({ counts: [0, 2], voters: 2 });
    // closing voting, then new choices (votes start over)
    await t('PATCH', `/api/v1/rooms/${room.code}`, { open: false });
    expect((await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', option: 0 })).status).toBe(409);
    const changed = await json(await t('PATCH', `/api/v1/rooms/${room.code}`, { open: true, options: ['Yes', 'No', 'Maybe'] }));
    expect(changed).toMatchObject({ counts: [0, 0, 0], open: true, version: 3 });
    expect((await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', option: 5 })).status).toBe(400);
    // ending it
    await t('DELETE', `/api/v1/rooms/${room.code}`);
    expect((await ava('GET', `/api/v1/join/${room.code}`)).status).toBe(404);
  });

  it('an exit ticket: each device sends a few words, which the teacher sees without names', async () => {
    const { teacher, student } = server();
    const t = await teacher('a@school.ca');
    const room = await json(await t('POST', '/api/v1/rooms', { kind: 'ticket', widgetId: 'w9', question: 'What did you learn today?' }));
    const ava = student(), ben = student();
    expect(await json(await ava('GET', `/api/v1/join/${room.code}`))).toMatchObject({ kind: 'ticket', question: 'What did you learn today?', open: true });
    await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', text: 'Fractions are parts of a whole' });
    await ben('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ben-456', text: '  Equivalent fractions  ' });
    await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', text: 'Fractions are equal parts of a whole' }); // changed it
    expect(await json(await t('GET', `/api/v1/rooms/${room.code}`))).toMatchObject({ answers: ['Fractions are equal parts of a whole', 'Equivalent fractions'], voters: 2 });
    expect((await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', text: 'x'.repeat(281) })).status).toBe(400);
    expect((await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', option: 0 })).status).toBe(400); // words, not a choice
    await t('PATCH', `/api/v1/rooms/${room.code}`, { clear: true });
    expect(await json(await t('GET', `/api/v1/rooms/${room.code}`))).toMatchObject({ answers: [], voters: 0 });
  });

  it('opening the same poll widget again gives the same room', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    const one = await json(await t('POST', '/api/v1/rooms', { widgetId: 'w1', question: 'Q', options: ['A', 'B'] }));
    const two = await json(await t('POST', '/api/v1/rooms', { widgetId: 'w1', question: 'Q2', options: ['A', 'B'] }));
    expect(two.code).toBe(one.code);
    expect(two.question).toBe('Q2');
  });

  it('only the teacher who opened a room can see its counts or change it', async () => {
    const { teacher, call } = server();
    const a = await teacher('a@school.ca'), b = await teacher('b@school.ca');
    const room = await json(await a('POST', '/api/v1/rooms', { widgetId: 'w1', question: 'Q', options: ['A', 'B'] }));
    expect((await b('GET', `/api/v1/rooms/${room.code}`)).status).toBe(404);
    expect((await b('PATCH', `/api/v1/rooms/${room.code}`, { open: false })).status).toBe(404);
    await b('DELETE', `/api/v1/rooms/${room.code}`);
    expect((await a('GET', `/api/v1/rooms/${room.code}`)).status).toBe(200);
    expect((await call('POST', '/api/v1/rooms', { widgetId: 'w2', question: 'Q', options: ['A', 'B'] })).status).toBe(401); // students can't open rooms
  });

  it('wrong codes are limited, so codes can\'t be guessed; a class on one address isn\'t', async () => {
    const { teacher, student } = server();
    const t = await teacher('a@school.ca');
    const room = await json(await t('POST', '/api/v1/rooms', { widgetId: 'w1', question: 'Q', options: ['A', 'B'] }));
    const guesser = student('10.9.9.9');
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) statuses.push((await guesser('GET', `/api/v1/join/${String(100000 + i)}`)).status);
    expect(statuses.filter((s) => s === 404).length).toBeGreaterThanOrEqual(19);
    expect(statuses[20]).toBe(429);
    // a whole class behind the school's one address keeps asking about the right code
    const school = student('10.0.0.50');
    for (let i = 0; i < 60; i++) expect((await school('GET', `/api/v1/join/${room.code}`)).status).toBe(200);
  });

  it('300 students vote at once and every vote counts', async () => {
    const { teacher, student } = server();
    const t = await teacher('a@school.ca');
    const room = await json(await t('POST', '/api/v1/rooms', { widgetId: 'w1', question: 'Q', options: ['A', 'B', 'C'] }));
    const started = performance.now();
    const results = await Promise.all(Array.from({ length: 300 }, (_, i) => student(`10.1.${Math.floor(i / 250)}.${i % 250}`)('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-' + String(i).padStart(4, '0'), option: i % 3 })));
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect((await json(await t('GET', `/api/v1/rooms/${room.code}`))).counts).toEqual([100, 100, 100]);
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it('a poll takes up to 1,000 devices: a made-up new one after that is turned away, and those in can still change their vote', async () => {
    const { teacher, student } = server();
    const t = await teacher('b@school.ca');
    const room = await json(await t('POST', '/api/v1/rooms', { widgetId: 'w1', question: 'Q', options: ['A', 'B'] }));
    const vote = (i: number, option: number) => student(`10.2.${Math.floor(i / 250)}.${i % 250}`)('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-' + String(i).padStart(4, '0'), option });
    expect((await Promise.all(Array.from({ length: 1000 }, (_, i) => vote(i, 0)))).every((r) => r.status === 200)).toBe(true);
    const late = await vote(1000, 0);
    expect(late.status).toBe(403);
    expect((await json(late)).error.code).toBe('full');
    expect((await vote(7, 1)).status).toBe(200);
    expect((await json(await t('GET', `/api/v1/rooms/${room.code}`))).counts).toEqual([999, 1]);
  });
});

// W7-13: a word cloud. Each device sends up to three short words; the board sees how often each came
// up (the same word in any case counts together), never who sent it.
describe('word clouds', () => {
  it('collects up to three words a device, counts them together, and keeps the senders unknown', async () => {
    const { teacher, student } = server();
    const t = await teacher('cloud@school.ca');
    const room = await json(await t('POST', '/api/v1/rooms', { kind: 'cloud', widgetId: 'w-cloud', question: 'One word about the story' }));
    expect(room).toMatchObject({ kind: 'cloud', question: 'One word about the story', words: [], voters: 0 });
    const ava = student(), ben = student('10.0.0.10');
    expect(await json(await ava('GET', `/api/v1/join/${room.code}?voter=device-ava-123`))).toMatchObject({ kind: 'cloud', question: 'One word about the story', sent: 0, max: 3 });
    for (const w of ['Exciting', 'funny', 'scary']) expect((await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', text: w })).status).toBe(200);
    const fourth = await ava('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ava-123', text: 'long' });
    expect(fourth.status).toBe(409);
    expect((await json(fourth)).error.code).toBe('enough');
    expect((await ben('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ben-456', text: '  exciting ' })).status).toBe(200);
    expect((await ben('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ben-456', text: 'exciting' })).status).toBe(409); // the same word twice
    expect((await ben('POST', `/api/v1/join/${room.code}/vote`, { voter: 'device-ben-456', text: 'a word that is far too long to fit' })).status).toBe(400);
    expect(await json(await ben('GET', `/api/v1/join/${room.code}?voter=device-ben-456`))).toMatchObject({ sent: 1 });
    const board = await json(await t('GET', `/api/v1/rooms/${room.code}`));
    expect(board.words).toEqual([{ text: 'Exciting', count: 2 }, { text: 'funny', count: 1 }, { text: 'scary', count: 1 }]);
    expect(board.voters).toBe(2);
    expect(JSON.stringify(board)).not.toContain('device-');
    await t('PATCH', `/api/v1/rooms/${room.code}`, { clear: true });
    expect((await json(await t('GET', `/api/v1/rooms/${room.code}`))).words).toEqual([]);
  });
});

describe('buzzers', () => {
  it('a name once, then the buzzes in the order they came, one each a round; the next question starts again', async () => {
    const { teacher, student } = server();
    const t = await teacher('buzz@school.ca');
    const room = await json(await t('POST', '/api/v1/rooms', { kind: 'buzz', widgetId: 'w-buzz' }));
    expect(room).toMatchObject({ kind: 'buzz', open: true, players: 0, buzzes: [] });
    const ava = student(), ben = student('10.0.0.10'), cal = student('10.0.0.11');
    const at = (path: string) => `/api/v1/join/${room.code}${path}`;
    expect(await json(await ava('GET', at('?voter=device-ava-123')))).toMatchObject({ kind: 'buzz', open: true, name: null, place: null });
    // a buzz before a name doesn't count
    expect((await ava('POST', at('/buzz'), { voter: 'device-ava-123' })).status).toBe(403);
    expect((await ava('POST', at('/name'), { voter: 'device-ava-123', name: 'Ava' })).status).toBe(200);
    expect((await ben('POST', at('/name'), { voter: 'device-ben-456', name: 'ava' })).status).toBe(409); // taken
    expect((await ben('POST', at('/name'), { voter: 'device-ben-456', name: 'Ben' })).status).toBe(200);
    expect((await cal('POST', at('/name'), { voter: 'device-cal-789', name: 'Cal' })).status).toBe(200);
    expect(await json(await ben('POST', at('/buzz'), { voter: 'device-ben-456' }))).toMatchObject({ place: 1 });
    expect(await json(await ava('POST', at('/buzz'), { voter: 'device-ava-123' }))).toMatchObject({ place: 2 });
    expect(await json(await ben('POST', at('/buzz'), { voter: 'device-ben-456' }))).toMatchObject({ place: 1 }); // again: still first, and once
    const board = await json(await t('GET', `/api/v1/rooms/${room.code}`));
    expect(board.buzzes.map((b: { name: string }) => b.name)).toEqual(['Ben', 'Ava']);
    expect(board.buzzes[0].ms).toBe(0);
    expect(board.players).toBe(3);
    expect(JSON.stringify(board)).not.toContain('device-');
    expect(await json(await ava('GET', at('?voter=device-ava-123')))).toMatchObject({ name: 'Ava', place: 2 });
    // buzzers off: no buzzing; the next question: everyone can buzz again
    await t('PATCH', `/api/v1/rooms/${room.code}`, { open: false });
    expect((await cal('POST', at('/buzz'), { voter: 'device-cal-789' })).status).toBe(409);
    await t('PATCH', `/api/v1/rooms/${room.code}`, { open: true, clear: true });
    expect((await json(await t('GET', `/api/v1/rooms/${room.code}`))).buzzes).toEqual([]);
    expect(await json(await cal('POST', at('/buzz'), { voter: 'device-cal-789' }))).toMatchObject({ place: 1 });
    expect(await json(await ava('GET', at('?voter=device-ava-123')))).toMatchObject({ name: 'Ava', place: null });
  });

  it('a class buzzing at once: every buzz gets its own place', async () => {
    const { teacher, student } = server();
    const t = await teacher('buzz30@school.ca');
    const room = await json(await t('POST', '/api/v1/rooms', { kind: 'buzz', widgetId: 'w-buzz' }));
    const s = student();
    const ids = Array.from({ length: 30 }, (_, i) => `device-${String(i).padStart(4, '0')}`);
    for (const [i, voter] of ids.entries()) expect((await s('POST', `/api/v1/join/${room.code}/name`, { voter, name: 'Player ' + i })).status).toBe(200);
    const places = await Promise.all(ids.map(async (voter) => (await json(await s('POST', `/api/v1/join/${room.code}/buzz`, { voter }))).place));
    expect([...places].sort((a, b) => a - b)).toEqual(ids.map((_, i) => i + 1));
    expect((await json(await t('GET', `/api/v1/rooms/${room.code}`))).buzzes).toHaveLength(30);
  });
});
