// The admin page's API: who may use it, the list of teachers, and what an admin can do for a teacher
// (turn off, reset, sign out, hand over, delete), plus plans given by email on the paid service.
import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';

const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));
const PW = 'correct horse battery';
const ORIGIN = 'https://app.example.ca';

function server(env: Record<string, string> = {}) {
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi', BASE_URL: ORIGIN, ADMIN_EMAILS: 'it@school.ca', ...env });
  const db = openDb(':memory:');
  const app = createApp({ config, log: createLog('silent'), db, mailer: memoryMailer() });
  const as = async (email: string, password = PW) => {
    let res = await app.request('/api/v1/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify({ email, password }) });
    if (res.status === 409) res = await app.request('/api/v1/auth/signin', { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify({ email, password }) });
    const set = res.headers.get('set-cookie') ?? '';
    const cookie = (/cs_session=([^;]*)/.exec(set) ?? [])[0] ?? '';
    const me = await res.json() as Record<string, any>;
    const call = (method: string, path: string, body?: unknown) => app.request('/api/v1' + path, { method, headers: { cookie, origin: ORIGIN, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: res.status, me, call, cookie };
  };
  return { app, db, as };
}
const json = async (res: Response) => res.json() as Promise<Record<string, any>>;

describe('the admin page', () => {
  it('is only for ADMIN_EMAILS in multi mode, and for the owner in single mode', async () => {
    const { as } = server();
    const admin = await as('it@school.ca');
    const teacher = await as('lee@school.ca');
    expect(admin.me.user.admin).toBe(true);
    expect(teacher.me.user.admin).toBe(false);
    expect((await teacher.call('GET', '/manage/teachers')).status).toBe(403);
    expect((await admin.call('GET', '/manage/overview')).status).toBe(200);
    const single = server({ AUTH_MODE: 'single', ADMIN_EMAILS: '' });
    const made = await single.app.request('/api/v1/auth/setup', { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify({ email: 'owner@school.ca', password: PW }) });
    expect((await made.json() as Record<string, any>).user.admin).toBe(true);
  });

  it('lists the teachers, with search, and shows counts without anyone\'s details', async () => {
    const { as } = server();
    const admin = await as('it@school.ca');
    await as('lee@school.ca');
    await as('park@school.ca');
    const all = await json(await admin.call('GET', '/manage/teachers'));
    expect(all.teachers.map((t: any) => t.email)).toEqual(['it@school.ca', 'lee@school.ca', 'park@school.ca']);
    expect(all.teachers[0]).toMatchObject({ you: true, off: false, hasPassword: true, fileBytes: 0, plan: null });
    expect((await json(await admin.call('GET', '/manage/teachers?q=PARK'))).teachers.map((t: any) => t.email)).toEqual(['park@school.ca']);
    const overview = await json(await admin.call('GET', '/manage/overview'));
    expect(overview.stats.accounts).toBe(3);
    expect(JSON.stringify(overview)).not.toContain('lee@school.ca');
  });

  it('turns a teacher off (signed out, no sign-in) and on again', async () => {
    const { as } = server();
    const admin = await as('it@school.ca');
    const teacher = await as('lee@school.ca');
    const id = teacher.me.user.id;
    expect((await admin.call('POST', `/manage/teachers/${id}/turn-off`, { off: true })).status).toBe(200);
    expect((await teacher.call('GET', '/auth/me')).status).toBe(401); // the session ended
    const again = await as('lee@school.ca');
    expect(again.status).toBe(403);
    expect(again.me.error.code).toBe('account_off');
    expect((await json(await admin.call('GET', '/manage/teachers'))).teachers.find((t: any) => t.id === id).off).toBe(true);
    await admin.call('POST', `/manage/teachers/${id}/turn-off`, { off: false });
    expect((await as('lee@school.ca')).status).toBe(200);
    // and never yourself
    expect((await admin.call('POST', `/manage/teachers/${admin.me.user.id}/turn-off`, { off: true })).status).toBe(409);
  });

  it('resets a password (shown once, must be changed) and signs a teacher out everywhere', async () => {
    const { as } = server();
    const admin = await as('it@school.ca');
    const teacher = await as('lee@school.ca');
    const { password } = await json(await admin.call('POST', `/manage/teachers/${teacher.me.user.id}/reset`));
    expect(password.length).toBeGreaterThan(12);
    expect((await teacher.call('GET', '/auth/me')).status).toBe(401);
    const back = await as('lee@school.ca', password);
    expect(back.me.mustChangePassword).toBe(true);
    expect((await admin.call('POST', `/manage/teachers/${teacher.me.user.id}/sign-out`)).status).toBe(200);
    expect((await back.call('GET', '/auth/me')).status).toBe(401);
  });

  it('downloads a teacher\'s work to hand over, and deletes an account only with its email typed', async () => {
    const { as } = server();
    const admin = await as('it@school.ca');
    const teacher = await as('lee@school.ca');
    const zip = await admin.call('GET', `/manage/teachers/${teacher.me.user.id}/export`);
    expect(zip.headers.get('content-type')).toBe('application/zip');
    expect(zip.headers.get('content-disposition')).toContain('classroomstack-lee@school.ca-');
    expect(Object.keys(unzipSync(new Uint8Array(await zip.arrayBuffer())))).toContain('manifest.json');
    expect((await admin.call('POST', `/manage/teachers/${teacher.me.user.id}/delete`, { confirm: 'someone@else.ca' })).status).toBe(400);
    expect((await admin.call('POST', `/manage/teachers/${teacher.me.user.id}/delete`, { confirm: 'LEE@school.ca' })).status).toBe(200);
    expect((await json(await admin.call('GET', '/manage/teachers'))).teachers.map((t: any) => t.email)).toEqual(['it@school.ca']);
    expect((await admin.call('POST', `/manage/teachers/${admin.me.user.id}/delete`, { confirm: 'it@school.ca' })).status).toBe(409);
  });

  it('makes an account with a temporary password, once per email', async () => {
    const { as } = server();
    const admin = await as('it@school.ca');
    const made = await admin.call('POST', '/manage/teachers', { email: 'TTOC@Gmail.com', name: 'Sam Rivera' });
    expect(made.status).toBe(201);
    const { password } = await json(made);
    const ttoc = await as('ttoc@gmail.com', password);
    expect(ttoc.me.user).toMatchObject({ email: 'ttoc@gmail.com', name: 'Sam Rivera' });
    expect(ttoc.me.mustChangePassword).toBe(true);
    expect((await admin.call('POST', '/manage/teachers', { email: 'ttoc@gmail.com' })).status).toBe(409);
    expect((await admin.call('POST', '/manage/teachers', { email: 'not an email' })).status).toBe(400);
  });

  it('gives plans by email on the paid service only, where a teacher\'s work isn\'t handed on', async () => {
    const off = server();
    expect((await (await off.as('it@school.ca')).call('GET', '/manage/grants')).status).toBe(404);
    const paid = server({ BILLING: 'on' });
    const admin = await paid.as('it@school.ca');
    const until = `${new Date().getUTCFullYear() + 1}-06-30`;
    expect(await json(await admin.call('POST', '/manage/grants', { plan: 'school', until, emails: ['lee@school.ca', 'park@school.ca'], note: 'Example Elementary' }))).toEqual({ granted: 2 });
    const lee = await paid.as('lee@school.ca');
    expect(lee.me.plan.plan).toBe('school');
    expect((await json(await admin.call('GET', '/manage/grants'))).grants).toHaveLength(2);
    expect(await json(await admin.call('POST', '/manage/grants/revoke', { emails: ['park@school.ca'] }))).toEqual({ revoked: 1 });
    expect((await admin.call('POST', '/manage/grants', { plan: 'school', until: '2001-01-01', emails: ['x@school.ca'] })).status).toBe(400);
    expect((await admin.call('GET', `/manage/teachers/${lee.me.user.id}/export`)).status).toBe(404);
  });
});
