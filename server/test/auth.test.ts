// Accounts and sign-in: single mode (one owner) and multi mode (open sign-up), sessions, password
// resets, and the protections around them.
import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';
import { hashToken } from '../src/auth/tokens.ts';

const PW = 'correct horse battery';
const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));

function server(env: Record<string, string> = {}) {
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), ...env });
  const db = openDb(':memory:');
  const mailer = memoryMailer();
  const app = createApp({ config, log: createLog('silent'), db, mailer });
  /** A browser: keeps the session cookie between calls. */
  const browser = () => {
    let cookie = '';
    const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
      const res = await app.request(path, {
        method,
        headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      const set = res.headers.get('set-cookie');
      if (set) { const m = /cs_session=([^;]*)/.exec(set); cookie = m && m[1] ? `cs_session=${m[1]}` : ''; }
      return res;
    };
    return { call, cookie: () => cookie };
  };
  return { app, db, mailer, browser };
}
const json = async (res: Response) => res.json() as Promise<Record<string, any>>;

describe('single mode: one owner account', () => {
  it('the first visit sets up the owner, and nobody can do it again', async () => {
    const { browser } = server();
    const a = browser();
    expect((await json(await a.call('GET', '/api/v1/auth/me'))).error.code).toBe('setup_needed');
    const made = await a.call('POST', '/api/v1/auth/setup', { email: 'Teacher@School.ca', password: PW, name: 'Ms. Lee' });
    expect(made.status).toBe(201);
    expect((await json(made)).user).toMatchObject({ email: 'teacher@school.ca', name: 'Ms. Lee' });
    expect((await json(await a.call('GET', '/api/v1/auth/me'))).user.email).toBe('teacher@school.ca');
    const b = browser();
    expect((await b.call('POST', '/api/v1/auth/setup', { email: 'other@school.ca', password: PW })).status).toBe(409);
    expect((await json(await b.call('GET', '/api/v1/auth/me'))).error.code).toBe('signed_out');
    expect((await b.call('POST', '/api/v1/auth/signup', { email: 'other@school.ca', password: PW })).status).toBe(403);
  });
});

describe('multi mode: open sign-up', () => {
  it('makes an account with its own workspace, and one account per email', async () => {
    const { browser } = server({ AUTH_MODE: 'multi' });
    const a = browser(), b = browser();
    const ra = await json(await a.call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW }));
    const rb = await json(await b.call('POST', '/api/v1/auth/signup', { email: 'b@school.ca', password: PW }));
    expect(ra.workspace.id).not.toBe(rb.workspace.id);
    const again = await browser().call('POST', '/api/v1/auth/signup', { email: 'A@school.ca', password: PW });
    expect(again.status).toBe(409);
    expect((await json(again)).error.code).toBe('email_taken');
    expect((await json(await browser().call('POST', '/api/v1/auth/setup', { email: 'c@school.ca', password: PW }))).error.code).toBe('not_found');
  });

  it('signs in with the right password only, and signs out', async () => {
    const { browser } = server({ AUTH_MODE: 'multi' });
    await browser().call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW });
    const b = browser();
    const wrong = await b.call('POST', '/api/v1/auth/signin', { email: 'a@school.ca', password: 'not the password' });
    expect(wrong.status).toBe(401);
    expect((await json(wrong)).error.message).toBe('That email and password don\'t match.');
    const nobody = await b.call('POST', '/api/v1/auth/signin', { email: 'nobody@school.ca', password: PW });
    expect((await json(nobody)).error.message).toBe('That email and password don\'t match.'); // same answer
    expect((await b.call('POST', '/api/v1/auth/signin', { email: ' A@SCHOOL.CA ', password: PW })).status).toBe(200);
    expect((await b.call('GET', '/api/v1/auth/me')).status).toBe(200);
    const was = b.cookie();
    await b.call('POST', '/api/v1/auth/signout');
    expect((await b.call('GET', '/api/v1/auth/me')).status).toBe(401);
    expect((await b.call('GET', '/api/v1/auth/me', undefined, { cookie: was })).status).toBe(401); // the old cookie is dead
  });

  it('can be limited to a school\'s email addresses', async () => {
    const { browser } = server({ AUTH_MODE: 'multi', SIGNUP_DOMAINS: '@sd52.bc.ca, school.ca' });
    const other = await browser().call('POST', '/api/v1/auth/signup', { email: 'me@gmail.com', password: PW });
    expect(other.status).toBe(403);
    expect((await json(other)).error.message).toBe('Accounts here are for @sd52.bc.ca, @school.ca email addresses.');
    expect((await browser().call('POST', '/api/v1/auth/signup', { email: 'teacher@SD52.bc.ca', password: PW })).status).toBe(201);
    expect((await browser().call('POST', '/api/v1/auth/signup', { email: 'teacher@east.school.ca', password: PW })).status).toBe(201);
    expect((await browser().call('POST', '/api/v1/auth/signup', { email: 'teacher@notschool.ca', password: PW })).status).toBe(403);
  });

  it('asks for a real email and a long enough password', async () => {
    const { browser } = server({ AUTH_MODE: 'multi' });
    const short = await json(await browser().call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: 'short' }));
    expect(short.error.message).toBe('Use at least 12 characters.');
    const email = await json(await browser().call('POST', '/api/v1/auth/signup', { email: 'not an email', password: PW }));
    expect(email.error.message).toMatch(/email address/);
  });
});

describe('password resets', () => {
  it('emails a one-time link; the new password works and other sessions end', async () => {
    const { browser, mailer } = server({ AUTH_MODE: 'multi', BASE_URL: 'https://app.example.ca' });
    const laptop = browser();
    await laptop.call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW });
    const phone = browser();
    expect(mailer.sent.map((m) => m.subject)).toEqual(['Welcome to Classroom Stack']);
    // the same answer for an account that doesn't exist, and no email
    expect(await json(await phone.call('POST', '/api/v1/auth/reset/request', { email: 'nobody@school.ca' }))).toEqual({ ok: true });
    expect(mailer.sent).toHaveLength(1);
    expect(await json(await phone.call('POST', '/api/v1/auth/reset/request', { email: 'a@school.ca' }))).toEqual({ ok: true });
    const resetMail = mailer.sent.find((m) => m.subject === 'Reset your Classroom Stack password')!;
    const token = /\?reset=([\w-]+)/.exec(resetMail.text)![1]!;
    expect(resetMail.text).toContain('https://app.example.ca/?reset=');
    const done = await phone.call('POST', '/api/v1/auth/reset', { token, password: 'a brand new password' });
    expect(done.status).toBe(200);
    expect((await phone.call('GET', '/api/v1/auth/me')).status).toBe(200);
    expect((await laptop.call('GET', '/api/v1/auth/me')).status).toBe(401); // signed out everywhere else
    expect((await phone.call('POST', '/api/v1/auth/reset', { token, password: 'another new password' })).status).toBe(400); // used once
    expect((await browser().call('POST', '/api/v1/auth/signin', { email: 'a@school.ca', password: PW })).status).toBe(401);
    expect((await browser().call('POST', '/api/v1/auth/signin', { email: 'a@school.ca', password: 'a brand new password' })).status).toBe(200);
  });
});

describe('sign-in links', () => {
  it('email a link that signs in once, within 15 minutes, and only as a sign-in link', async () => {
    const { browser, mailer, db } = server({ AUTH_MODE: 'multi', BASE_URL: 'https://app.example.ca' });
    await browser().call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW });
    const phone = browser();
    // the same answer for an account that doesn't exist, and no email
    expect(await json(await phone.call('POST', '/api/v1/auth/link/request', { email: 'nobody@school.ca' }))).toEqual({ ok: true });
    expect(mailer.sent.filter((m) => m.subject === 'Sign in to Classroom Stack')).toHaveLength(0);
    expect(await json(await phone.call('POST', '/api/v1/auth/link/request', { email: 'A@School.ca' }))).toEqual({ ok: true });
    const mail = mailer.sent.find((m) => m.subject === 'Sign in to Classroom Stack')!;
    expect(mail.to).toBe('a@school.ca');
    const token = /\?signin=([\w-]+)/.exec(mail.text)![1]!;
    expect(mail.text).toContain('https://app.example.ca/?signin=');
    // a reset link's token can't sign in, and a sign-in token can't reset a password
    await phone.call('POST', '/api/v1/auth/reset/request', { email: 'a@school.ca' });
    const resetToken = /\?reset=([\w-]+)/.exec(mailer.sent.find((m) => m.subject.startsWith('Reset'))!.text)![1]!;
    expect((await phone.call('POST', '/api/v1/auth/link', { token: resetToken })).status).toBe(400);
    expect((await phone.call('POST', '/api/v1/auth/reset', { token, password: 'a brand new password' })).status).toBe(400);
    // it signs in once
    const signedIn = await phone.call('POST', '/api/v1/auth/link', { token });
    expect(signedIn.status).toBe(200);
    expect((await json(signedIn)).user.email).toBe('a@school.ca');
    expect((await phone.call('GET', '/api/v1/auth/me')).status).toBe(200);
    expect((await browser().call('POST', '/api/v1/auth/link', { token })).status).toBe(400);
    // and not after 15 minutes
    await phone.call('POST', '/api/v1/auth/link/request', { email: 'a@school.ca' });
    const late = /\?signin=([\w-]+)/.exec(mailer.sent.filter((m) => m.subject === 'Sign in to Classroom Stack').pop()!.text)![1]!;
    db.prepare("UPDATE tokens SET expires_at = ? WHERE kind = 'signin' AND used_at IS NULL").run(new Date(Date.now() - 1000).toISOString());
    expect((await browser().call('POST', '/api/v1/auth/link', { token: late })).status).toBe(400);
  });
});

describe('protections', () => {
  it('refuses writes from another site', async () => {
    const { browser } = server({ AUTH_MODE: 'multi' });
    const evil = await browser().call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW }, { origin: 'https://evil.example' });
    expect(evil.status).toBe(403);
    expect((await json(evil)).error.code).toBe('cross_site');
    const fetchSite = await browser().call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW }, { 'sec-fetch-site': 'cross-site' });
    expect(fetchSite.status).toBe(403);
    expect((await browser().call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW }, { origin: 'http://localhost' })).status).toBe(201);
  });

  it('only takes JSON', async () => {
    const { app } = server({ AUTH_MODE: 'multi' });
    const res = await app.request('/api/v1/auth/signin', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'email=a&password=b' });
    expect(res.status).toBe(415);
  });

  it('slows down guessing', async () => {
    const { browser } = server({ AUTH_MODE: 'multi' });
    const b = browser();
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) codes.push((await b.call('POST', '/api/v1/auth/signin', { email: 'a@school.ca', password: 'guess number ' + i })).status);
    expect(codes.slice(0, 10).every((s) => s === 401)).toBe(true);
    expect(codes[10]).toBe(429);
  });

  it('sets a session cookie that scripts and other sites can\'t use (Secure on https)', async () => {
    const plain = server({ AUTH_MODE: 'multi' });
    const res = await plain.browser().call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW });
    const cookie = res.headers.get('set-cookie')!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).not.toMatch(/Secure/);
    const https = server({ AUTH_MODE: 'multi', BASE_URL: 'https://app.example.ca' });
    const res2 = await https.browser().call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW }, { origin: 'https://app.example.ca' });
    expect(res2.headers.get('set-cookie')).toMatch(/Secure/);
  });

  it('keeps only hashes of passwords, sessions and reset tokens', async () => {
    const { browser, db, mailer } = server({ AUTH_MODE: 'multi' });
    const b = browser();
    await b.call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW });
    await b.call('POST', '/api/v1/auth/reset/request', { email: 'a@school.ca' });
    const token = b.cookie().split('=')[1]!;
    const reset = /\?reset=([\w-]+)/.exec(mailer.sent.find((m) => m.subject.startsWith('Reset'))!.text)![1]!;
    const dump = JSON.stringify([db.prepare('SELECT * FROM users').all(), db.prepare('SELECT * FROM sessions').all(), db.prepare('SELECT * FROM tokens').all()]);
    expect(dump).not.toContain(PW);
    expect(dump).not.toContain(token);
    expect(dump).not.toContain(reset);
    expect(dump).toContain(hashToken(token));
  });
});

describe('passwords (OWASP ASVS level 1)', () => {
  it('refuses passwords anyone would guess, or made from the email', async () => {
    const { browser } = server({ AUTH_MODE: 'multi' });
    for (const password of ['password1234', 'aaaaaaaaaaaaaaaa', '1234567890123', 'jordan.lee-classroom']) {
      const r = await json(await browser().call('POST', '/api/v1/auth/signup', { email: 'jordan.lee@school.ca', password }));
      expect(r.error?.message, password).toMatch(/too easy to guess/);
    }
  });

  it('changes a password with the current one, signs out other computers, and says so by email', async () => {
    const { browser, mailer } = server({ AUTH_MODE: 'multi' });
    const laptop = browser(), phone = browser();
    await laptop.call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW });
    await phone.call('POST', '/api/v1/auth/signin', { email: 'a@school.ca', password: PW });
    expect((await laptop.call('POST', '/api/v1/auth/password', { current: 'not it at all', password: 'a brand new password' })).status).toBe(401);
    expect((await laptop.call('POST', '/api/v1/auth/password', { current: PW, password: 'a brand new password' })).status).toBe(200);
    expect((await laptop.call('GET', '/api/v1/auth/me')).status).toBe(200);
    expect((await phone.call('GET', '/api/v1/auth/me')).status).toBe(401);
    expect(mailer.sent.map((m) => m.subject)).toContain('Your Classroom Stack password was changed');
  });

  it('checks a reset\'s new password before using up the link', async () => {
    const { browser, mailer } = server({ AUTH_MODE: 'multi' });
    await browser().call('POST', '/api/v1/auth/signup', { email: 'jordan.lee@school.ca', password: PW });
    await browser().call('POST', '/api/v1/auth/reset/request', { email: 'jordan.lee@school.ca' });
    const token = /\?reset=([\w-]+)/.exec(mailer.sent.find((m) => m.subject.startsWith('Reset'))!.text)![1]!;
    expect((await browser().call('POST', '/api/v1/auth/reset', { token, password: 'jordan.lee rules all' })).status).toBe(400);
    expect((await browser().call('POST', '/api/v1/auth/reset', { token, password: 'a brand new password' })).status).toBe(200);
  });

  it('a password from the admin command must be changed at the next sign-in', async () => {
    const { browser, db } = server({ AUTH_MODE: 'multi' });
    const b = browser();
    await b.call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW });
    const { resetPassword } = await import('../src/admin.ts');
    const temp = await resetPassword(db, 'a@school.ca');
    const signedIn = await json(await b.call('POST', '/api/v1/auth/signin', { email: 'a@school.ca', password: temp }));
    expect(signedIn.mustChangePassword).toBe(true);
    const changed = await json(await b.call('POST', '/api/v1/auth/password', { current: temp, password: 'a brand new password' }));
    expect(changed.mustChangePassword).toBe(false);
  });
});

describe('headers', () => {
  it('on https the session cookie is __Host- prefixed and API answers are never cached', async () => {
    const { browser } = server({ AUTH_MODE: 'multi', BASE_URL: 'https://app.example.ca' });
    const b = browser();
    const res = await b.call('POST', '/api/v1/auth/signup', { email: 'a@school.ca', password: PW }, { origin: 'https://app.example.ca' });
    expect(res.headers.get('set-cookie')).toMatch(/^__Host-cs_session=/);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="api.json"');
  });
});
