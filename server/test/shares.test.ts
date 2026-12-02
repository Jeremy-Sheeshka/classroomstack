// Sharing stacks by link and with a team.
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
const payload = {
  format: 'classroomstack-template', version: 1,
  stack: { title: 'Morning', notes: 'Ava needs the front row', background: null },
  screens: [{ title: 'Welcome', background: null, notes: 'private note', widgets: [{ type: 'image', x: 0, y: 0, w: 300, h: 200, z: 1, rotation: 0, locked: false, title: null, data: { fileId: 'f1' } }] }],
  stackWidgets: [],
};
const files = [{ id: 'f1', name: 'map.png', mime: 'image/png', data: Buffer.from([1, 2, 3]).toString('base64') }];

function server(env: Record<string, string> = {}) {
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi', ...env });
  const mailer = memoryMailer();
  const db = openDb(':memory:');
  const app = createApp({ config, log: createLog('silent'), db, mailer });
  const anon = (method: string, path: string) => app.request(path, { method });
  const teacher = async (email: string) => {
    const res = await app.request('/api/v1/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PW }) });
    const me = await res.json() as { user: { id: string } };
    const cookie = /cs_session=[^;]*/.exec(res.headers.get('set-cookie')!)![0];
    const call = async (method: string, path: string, body?: unknown) => {
      const r = await app.request(path, { method, headers: { 'content-type': 'application/json', cookie }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      return { status: r.status, body: await r.json() as Record<string, any> };
    };
    return { id: me.user.id, call };
  };
  return { teacher, anon, mailer, db };
}

describe('sharing a stack by link', () => {
  it('anyone with the link can open it, without the teacher\'s notes; the teacher can stop sharing', async () => {
    const { teacher, anon } = server();
    const t = await teacher('a@school.ca');
    const made = await t.call('POST', '/api/v1/shares', { title: 'Morning', payload, files });
    expect(made.status).toBe(201);
    const opened = await (await anon('GET', `/api/v1/shares/${made.body.id}`)).json() as Record<string, any>;
    expect(opened.title).toBe('Morning');
    expect(opened.payload.stack.notes).toBe('');
    expect(opened.payload.screens[0].notes).toBe('');
    expect(opened.payload.screens[0].widgets[0].data).toEqual({ fileId: 'f1' });
    expect(opened.files).toEqual(files);
    expect((await t.call('GET', '/api/v1/shares')).body.shares.map((s: any) => s.id)).toEqual([made.body.id]);
    await t.call('DELETE', `/api/v1/shares/${made.body.id}`);
    expect((await anon('GET', `/api/v1/shares/${made.body.id}`)).status).toBe(404);
  });

  it('refuses something that isn\'t a stack', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    expect((await t.call('POST', '/api/v1/shares', { title: 'X', payload: { hello: 1 } })).status).toBe(400);
    const hosted = server({ BILLING: 'on' });
    const h = await hosted.teacher('b@school.ca');
    expect((await h.call('POST', '/api/v1/shares', { title: 'Morning', payload })).status).toBe(201);
  });

  it('shares lesson settings without student tallies or a working room code, including old links', async () => {
    const { teacher, anon, db } = server();
    const t = await teacher('teacher@example.test');
    const tracker = { ...payload.screens[0]!.widgets[0]!, type: 'participation', data: { counts: { sample: 2 }, history: { yesterday: { sample: 1 } }, last: 'sample' } };
    const ticket = { ...tracker, type: 'exit-ticket', data: { question: 'What changed?', room: '123456', showAnswers: true } };
    const pass = { ...tracker, type: 'hall-pass', data: { max: 2, out: ['sample'], counts: { sample: 1 } } };
    const meal = { ...tracker, type: 'lunch', data: { choices: ['Soup'], picks: { sample: 0 } } };
    const lesson = { ...payload, screens: [{ ...payload.screens[0], widgets: [tracker, pass, meal] }], stackWidgets: [ticket] };
    const made = await t.call('POST', '/api/v1/shares', { title: 'Inquiry', payload: lesson });
    const row = db.prepare('SELECT payload FROM shares WHERE id = ?').get(made.body.id) as { payload: string };
    expect(JSON.parse(row.payload).payload.screens[0].widgets[0].data).toEqual({});
    db.prepare('UPDATE shares SET payload = ? WHERE id = ?').run(JSON.stringify({ payload: lesson, files: [] }), made.body.id);
    const opened = await (await anon('GET', '/api/v1/shares/' + made.body.id)).json() as Record<string, any>;
    expect(opened.payload.screens[0].widgets[0].data).toEqual({});
    expect(opened.payload.screens[0].widgets[1].data).toEqual({ max: 2 });
    expect(opened.payload.screens[0].widgets[2].data).toEqual({ choices: ['Soup'] });
    expect(opened.payload.stackWidgets[0].data).toEqual({ question: 'What changed?' });
  });

  it('a teacher can only stop sharing their own', async () => {
    const { teacher, anon } = server();
    const a = await teacher('a@school.ca'), b = await teacher('b@school.ca');
    const made = await a.call('POST', '/api/v1/shares', { title: 'Morning', payload });
    await b.call('DELETE', `/api/v1/shares/${made.body.id}`);
    expect((await anon('GET', `/api/v1/shares/${made.body.id}`)).status).toBe(200);
  });
});

describe('teams', () => {
  it('a teacher makes a team, invites a colleague by email, and they share stacks in its library', async () => {
    const { teacher, mailer } = server();
    const owner = await teacher('owner@school.ca'), colleague = await teacher('colleague@school.ca'), other = await teacher('other@school.ca');
    const team = (await owner.call('POST', '/api/v1/teams', { name: 'Grade 4/5' })).body;
    const invite = await owner.call('POST', `/api/v1/teams/${team.id}/invites`, { email: 'colleague@school.ca' });
    const token = /\?team=([\w-]+)/.exec(invite.body.link)![1];
    expect(mailer.sent.some((m) => m.to === 'colleague@school.ca' && m.text.includes(invite.body.link))).toBe(true);
    // the invitation is for that email only
    expect((await other.call('POST', '/api/v1/teams/join', { token })).body.error.code).toBe('wrong_email');
    expect((await colleague.call('POST', '/api/v1/teams/join', { token })).body).toMatchObject({ name: 'Grade 4/5', role: 'teacher' });
    expect((await colleague.call('POST', '/api/v1/teams/join', { token })).status).toBe(400); // used once
    await colleague.call('POST', '/api/v1/shares', { title: 'Fractions', payload, teamId: team.id });
    const library = (await owner.call('GET', `/api/v1/teams/${team.id}/library`)).body.shares;
    expect(library.map((s: any) => [s.title, s.byEmail])).toEqual([['Fractions', 'colleague@school.ca']]);
    expect((await other.call('GET', `/api/v1/teams/${team.id}/library`)).status).toBe(404);
    expect((await other.call('POST', '/api/v1/shares', { title: 'Nope', payload, teamId: team.id })).status).toBe(404);
    const mine = (await colleague.call('GET', '/api/v1/teams')).body.teams[0];
    expect(mine.members.map((m: any) => [m.email, m.role])).toEqual([['owner@school.ca', 'owner'], ['colleague@school.ca', 'teacher']]);
  });

  it('members can leave; the owner can remove members or delete the team, but can\'t leave it', async () => {
    const { teacher } = server();
    const owner = await teacher('owner@school.ca'), colleague = await teacher('colleague@school.ca');
    const team = (await owner.call('POST', '/api/v1/teams', { name: 'Science' })).body;
    const link = (await owner.call('POST', `/api/v1/teams/${team.id}/invites`, { email: 'colleague@school.ca' })).body.link;
    await colleague.call('POST', '/api/v1/teams/join', { token: /\?team=([\w-]+)/.exec(link)![1] });
    expect((await owner.call('DELETE', `/api/v1/teams/${team.id}/members/${owner.id}`)).status).toBe(409);
    expect((await colleague.call('DELETE', `/api/v1/teams/${team.id}/members/${colleague.id}`)).status).toBe(200);
    expect((await colleague.call('GET', '/api/v1/teams')).body.teams).toEqual([]);
    expect((await colleague.call('DELETE', `/api/v1/teams/${team.id}`)).status).toBe(404);
    expect((await owner.call('DELETE', `/api/v1/teams/${team.id}`)).status).toBe(200);
    expect((await owner.call('GET', '/api/v1/teams')).body.teams).toEqual([]);
  });
});
