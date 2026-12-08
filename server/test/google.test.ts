// Sign in with Google (OpenID Connect), against a stand-in Google that signs real RS256 ID tokens:
// a new account or the existing one with that verified email, sign-up limits, and every way a callback
// can be forged, replayed or stale.
import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';
import { createUser } from '../src/auth/accounts.ts';

const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));
const ISSUER = 'https://google.test';
const CLIENT = 'test-client-id.apps';
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');

/** A stand-in Google: discovery, keys, and a token endpoint that hands back what the test arranged. */
function fakeGoogle() {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const codes = new Map<string, { claims: Record<string, unknown>; challenge: string; key: KeyObject }>();
  const jwt = (claims: Record<string, unknown>, key: KeyObject = privateKey) => {
    const head = b64({ alg: 'RS256', kid: 'k1', typ: 'JWT' }), body = b64(claims);
    return `${head}.${body}.${sign('RSA-SHA256', Buffer.from(`${head}.${body}`), key).toString('base64url')}`;
  };
  const fetchImpl = (async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    if (u === `${ISSUER}/.well-known/openid-configuration`) return reply(200, { issuer: ISSUER, authorization_endpoint: `${ISSUER}/auth`, token_endpoint: `${ISSUER}/token`, jwks_uri: `${ISSUER}/keys` });
    if (u === `${ISSUER}/keys`) return reply(200, { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' }] });
    if (u === `${ISSUER}/token`) {
      const f = new URLSearchParams(String(init?.body));
      const got = codes.get(f.get('code') ?? '');
      codes.delete(f.get('code') ?? '');
      if (!got || f.get('client_secret') !== 'test-secret') return reply(400, { error: 'invalid_grant' });
      if (createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url') !== got.challenge) return reply(400, { error: 'invalid_grant' });
      return reply(200, { id_token: jwt(got.claims, got.key), access_token: 'x' });
    }
    return reply(404, { error: 'not_found' });
  }) as unknown as typeof fetch;
  /** Google's side of a sign-in: a code for this authorization request, with these claims. */
  const approve = (authUrl: string, claims: Record<string, unknown> = {}, key: KeyObject = privateKey) => {
    const q = new URL(authUrl).searchParams;
    const code = 'code-' + Math.random().toString(36).slice(2);
    const t = Math.floor(Date.now() / 1000);
    codes.set(code, { challenge: q.get('code_challenge')!, key, claims: { iss: ISSUER, aud: CLIENT, sub: '123', email: 'lee@school.ca', email_verified: true, name: 'Ms. Lee', nonce: q.get('nonce'), iat: t, exp: t + 3600, ...claims } });
    return { code, state: q.get('state')! };
  };
  return { fetchImpl, approve, otherKey: other.privateKey };
}

function server(env: Record<string, string> = {}) {
  const google = fakeGoogle();
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi', BASE_URL: 'https://app.example.ca', GOOGLE_CLIENT_ID: CLIENT, GOOGLE_CLIENT_SECRET: 'test-secret', GOOGLE_ISSUER: ISSUER, ...env });
  const db = openDb(':memory:');
  const mailer = memoryMailer();
  const app = createApp({ config, log: createLog('silent'), db, mailer, fetchImpl: google.fetchImpl });
  /** The whole round trip: start, Google approves (or not), come back. Returns where the browser lands. */
  const signInWithGoogle = async (claims: Record<string, unknown> = {}, opts: { key?: KeyObject; tamper?: (state: string) => string; query?: string } = {}) => {
    const start = await app.request('/api/v1/auth/google');
    expect(start.status).toBe(302);
    const authUrl = start.headers.get('location')!;
    const stateCookie = /cs_oauth=([^;]*)/.exec(start.headers.get('set-cookie')!)![1]!;
    const { code, state } = google.approve(authUrl, claims, opts.key);
    const back = await app.request(`/api/v1/auth/google/callback?${opts.query ?? `code=${code}&state=${opts.tamper ? opts.tamper(state) : state}`}`, { headers: { cookie: `cs_oauth=${stateCookie}` } });
    const session = /cs_session=([^;]*)/.exec(back.headers.get('set-cookie') ?? '');
    return { authUrl, to: back.headers.get('location'), session: session ? session[1] ?? null : null, replay: () => app.request(`/api/v1/auth/google/callback?code=${code}&state=${state}`, { headers: { cookie: `cs_oauth=${stateCookie}` } }) };
  };
  const me = async (session: string | null) => (await app.request('/api/v1/auth/me', { headers: session ? { cookie: `cs_session=${session}` } : {} })).json() as Promise<Record<string, any>>;
  return { app, db, mailer, google, signInWithGoogle, me };
}

describe('sign in with Google', () => {
  it('sends the browser to Google with state, nonce and PKCE, and says it is available when signed out', async () => {
    const { signInWithGoogle, me } = server();
    const { authUrl } = await signInWithGoogle();
    const q = new URL(authUrl).searchParams;
    expect(new URL(authUrl).origin + new URL(authUrl).pathname).toBe(`${ISSUER}/auth`);
    expect(q.get('client_id')).toBe(CLIENT);
    expect(q.get('redirect_uri')).toBe('https://app.example.ca/api/v1/auth/google/callback');
    expect(q.get('scope')).toBe('openid email profile');
    expect(q.get('code_challenge_method')).toBe('S256');
    expect(q.get('state')!.length).toBeGreaterThan(20);
    expect(q.get('nonce')!.length).toBeGreaterThan(20);
    expect(await me(null)).toMatchObject({ error: { code: 'signed_out' }, google: true });
  });

  it('makes an account (no password) and signs in; the welcome email goes out', async () => {
    const { signInWithGoogle, me, mailer } = server();
    const r = await signInWithGoogle({ email: 'Lee@School.ca', name: 'Ms. Lee' });
    expect(r.to).toBe('/?workspace');
    expect(r.session).toBeTruthy();
    const who = await me(r.session);
    expect(who.user).toMatchObject({ email: 'lee@school.ca', name: 'Ms. Lee', hasPassword: false });
    expect(mailer.sent.map((m) => m.subject)).toEqual(['Welcome to Classroom Stack']);
  });

  it('signs in to the existing account with that verified email', async () => {
    const { signInWithGoogle, me, db } = server();
    const existing = await createUser(db, { email: 'lee@school.ca', password: 'correct horse battery' });
    const r = await signInWithGoogle();
    expect((await me(r.session)).user).toMatchObject({ id: existing.id, hasPassword: true });
  });

  it('keeps to the server\'s sign-up rules: allowed domains, and one owner in single mode', async () => {
    const limited = server({ SIGNUP_DOMAINS: 'school.ca' });
    const r1 = await limited.signInWithGoogle({ email: 'someone@gmail.com' });
    expect(r1.to).toBe('/?google=not-allowed');
    expect(r1.session).toBeNull();
    expect(new URL(r1.authUrl).searchParams.get('hd')).toBe('school.ca'); // Google offers the school account
    const single = server({ AUTH_MODE: 'single' });
    await createUser(single.db, { email: 'owner@school.ca', password: 'correct horse battery' });
    expect((await single.signInWithGoogle({ email: 'someone@school.ca' })).to).toBe('/?google=not-allowed');
    expect((await single.signInWithGoogle({ email: 'owner@school.ca' })).to).toBe('/?workspace');
  });

  it('refuses a forged, replayed or unfinished callback', async () => {
    const { signInWithGoogle } = server();
    expect((await signInWithGoogle({}, { tamper: (s) => s + 'x' })).to).toBe('/?google=expired'); // not the state this browser started
    const ok = await signInWithGoogle();
    expect(ok.to).toBe('/?workspace');
    const again = await ok.replay();
    expect(again.headers.get('location')).toBe('/?google=expired'); // a state works once
    expect((await signInWithGoogle({}, { query: 'error=access_denied' })).to).toBe('/?google=cancelled');
  });

  it('checks the ID token: signature, audience, nonce, verified email and expiry', async () => {
    const { signInWithGoogle, google } = server();
    expect((await signInWithGoogle({}, { key: google.otherKey })).to).toBe('/?google=failed');
    expect((await signInWithGoogle({ aud: 'another-app' })).to).toBe('/?google=failed');
    expect((await signInWithGoogle({ nonce: 'not-this-one' })).to).toBe('/?google=failed');
    expect((await signInWithGoogle({ email_verified: false })).to).toBe('/?google=failed');
    expect((await signInWithGoogle({ exp: Math.floor(Date.now() / 1000) - 3600 })).to).toBe('/?google=expired');
    expect((await signInWithGoogle({ iss: 'https://elsewhere.test' })).to).toBe('/?google=failed');
  });

  it('is off without a client id, and an account made with Google can still be deleted', async () => {
    const off = server({ GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '' });
    expect((await off.app.request('/api/v1/auth/google')).status).toBe(404);
    expect(await off.me(null)).toMatchObject({ google: false });
    const { signInWithGoogle, app } = server();
    const r = await signInWithGoogle();
    const del = await app.request('/api/v1/account/delete', { method: 'POST', headers: { 'content-type': 'application/json', cookie: `cs_session=${r.session}`, origin: 'https://app.example.ca' }, body: JSON.stringify({ password: '', confirm: 'DELETE' }) });
    expect(del.status).toBe(200);
  });
});
