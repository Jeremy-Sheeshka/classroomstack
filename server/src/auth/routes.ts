// Sign-in routes under /api/v1/auth. Single mode: the first visit sets up the one owner account
// (or ADMIN_EMAIL and ADMIN_PASSWORD do it at start). Multi mode: anyone can make an account.
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import type { Config } from '../config.ts';
import type { Db } from '../db.ts';
import type { Log } from '../log.ts';
import type { Mailer } from '../mail.ts';
import { createLimiter } from '../limit.ts';
import { entitlements } from '../plans.ts';
import { apiError, clientIp, ownOrigin, readJson } from '../http.ts';
import { passwordProblem, verifyPassword } from './passwords.ts';
import { googleClient, GoogleError } from './google.ts';
import {
  SESSION_DAYS, createResetToken, createSignInToken, useSignInToken, createSession, createUser, endAllSessions, endSession, findUserByEmail,
  findUser, hasPassword, isAdmin, isTurnedOff, looksLikeEmail, mustChangePassword, resetTokenUser, sessionUser, setPassword, useResetToken, userCount, type User,
} from './accounts.ts';

// On https the cookie gets the __Host- prefix: the browser then only accepts it from this exact site,
// sent securely, for the whole site (ASVS 3.4.4). Plain http (a computer's own test server) can't.
export const SESSION_COOKIE = 'cs_session';
export const SECURE_COOKIE = '__Host-cs_session';
export const sessionToken = (c: Context) => getCookie(c, SECURE_COOKIE) ?? getCookie(c, SESSION_COOKIE);
export type AuthVars = { Variables: { user: User } };

const Email = z.string().trim().max(254).refine(looksLikeEmail, 'Enter an email address, like name@school.ca.');
const Password = z.string().max(400);
const passwordCheck = (pwKey: string, emailKey?: string) => (v: Record<string, string | undefined>, ctx: z.RefinementCtx) => {
  const p = passwordProblem(v[pwKey] ?? '', emailKey ? v[emailKey] ?? '' : '');
  if (p) ctx.addIssue({ code: 'custom', path: [pwKey], message: p });
};
const SignUp = z.object({ email: Email, password: Password, name: z.string().trim().max(80).optional() }).superRefine(passwordCheck('password', 'email'));
const SignIn = z.object({ email: z.string().max(254), password: z.string().max(400) });
const ResetRequest = z.object({ email: z.string().max(254) });
const LinkSignIn = z.object({ token: z.string().min(10).max(100) });
const Reset = z.object({ token: z.string().min(10).max(100), password: Password }).superRefine(passwordCheck('password'));
const Change = z.object({ current: z.string().max(400), password: Password }).superRefine(passwordCheck('password'));

const read = readJson;

export const publicUser = (u: User) => ({ id: u.id, email: u.email, name: u.name });

export function authRoutes({ db, config, mailer, log, fetchImpl = fetch }: { db: Db; config: Config; mailer: Mailer; log: Log; fetchImpl?: typeof fetch }) {
  const r = new Hono<AuthVars>();
  // Ten tries per address and email in 15 minutes; a hundred per address in an hour.
  const perAccount = createLimiter({ max: 10, windowMs: 15 * 60 * 1000 });
  const perAddress = createLimiter({ max: 100, windowMs: 60 * 60 * 1000 });
  const limited = (c: Context, email = '') => {
    const ip = clientIp(c, config);
    return !perAddress.take(ip) || !perAccount.take(`${ip}|${email.trim().toLowerCase()}`);
  };
  const tooMany = (c: Context) => apiError(c, 429, 'too_many', 'Too many tries. Wait a few minutes, then try again.');
  // Without an email to go by, only the per-address limit: a whole school shares one address.
  const busyAddress = (c: Context) => !perAddress.take(clientIp(c, config));

  const secure = (c: Context) => ownOrigin(c, config).startsWith('https:');
  const signIn = (c: Context, user: User) => {
    const token = createSession(db, user.id, c.req.header('user-agent') ?? '');
    setCookie(c, secure(c) ? SECURE_COOKIE : SESSION_COOKIE, token, { httpOnly: true, sameSite: 'Lax', path: '/', secure: secure(c), maxAge: SESSION_DAYS * 24 * 60 * 60 });
  };
  const turnedOff = (c: Context) => apiError(c, 403, 'account_off', 'This account is turned off. Ask whoever runs this server.');
  const me = (user: User) => ({ user: { ...publicUser(user), hasPassword: hasPassword(db, user.id), admin: isAdmin(db, config, user) }, workspace: { id: user.workspaceId }, mode: config.authMode, billing: config.billing, plan: entitlements(config, db, user.workspaceId), mustChangePassword: mustChangePassword(db, user.id), joinUrl: config.joinUrl });
  const signupAllowed = (email: string) => {
    const domain = email.trim().toLowerCase().split('@')[1] ?? '';
    return !config.signupDomains.length || config.signupDomains.some((d) => domain === d || domain.endsWith('.' + d));
  };
  const welcome = (c: Context, user: User) => mailer.send({
    to: user.email,
    subject: 'Welcome to Classroom Stack',
    text: `Welcome${user.name ? ', ' + user.name : ''}!\n\nYour account is ready at ${ownOrigin(c, config)}. Sign in on any computer and your stacks are there.\n\nA copy of your work also stays in each browser you use, so a lesson never stops for a dropped connection. Student information (class lists, attendance, behaviour notes) stays on your computer unless you choose otherwise for a class.\n\nIf you didn't make this account, ignore this email.`,
  }).catch((err) => log.error('welcome email failed', { err }));
  /** Tell the teacher whenever their password changes, so a change they didn't make doesn't go unnoticed. */
  const changedNotice = (c: Context, user: User) => mailer.send({
    to: user.email,
    subject: 'Your Classroom Stack password was changed',
    text: `The password for ${user.email} was just changed, and every other computer was signed out.\n\nIf that wasn't you, choose a new password straight away with "Forgot your password?" at ${ownOrigin(c, config)}.`,
  }).catch((err) => log.error('password notice failed', { err }));

  r.get('/me', (c) => {
    const user = sessionUser(db, sessionToken(c));
    if (user) return c.json(me(user));
    // signed out: the app also learns whether this server lets anyone make an account, and whether
    // it's the paid service (whose terms a new account agrees to) rather than a school's own server
    const about = { mode: config.authMode, billing: config.billing, google: !!config.google, joinUrl: config.joinUrl };
    if (config.authMode === 'single' && userCount(db) === 0) return c.json({ error: { code: 'setup_needed', message: 'Set up this Classroom Stack server: choose the owner\'s email and password.' }, ...about }, 401);
    return c.json({ error: { code: 'signed_out', message: 'Sign in to use your account.' }, ...about }, 401);
  });

  // Single mode: the first visitor sets up the owner account; after that, nobody else can.
  r.post('/setup', async (c) => {
    if (config.authMode !== 'single') return apiError(c, 404, 'not_found', 'This server has open sign-up instead.');
    if (limited(c)) return tooMany(c);
    const body = await read(c, SignUp);
    if (body instanceof Response) return body;
    if (userCount(db) > 0) return apiError(c, 409, 'already_set_up', 'This server already has its owner. Sign in instead.');
    const user = await createUser(db, body);
    log.info('owner account set up', { user: user.id });
    signIn(c, user);
    return c.json(me(user), 201);
  });

  r.post('/signup', async (c) => {
    if (config.authMode !== 'multi') return apiError(c, 403, 'signups_closed', 'This server has one owner account. Ask them to share instead.');
    const body = await read(c, SignUp);
    if (body instanceof Response) return body;
    if (limited(c, body.email)) return tooMany(c);
    if (!signupAllowed(body.email)) {
      return apiError(c, 403, 'domain_not_allowed', `Accounts here are for ${config.signupDomains.map((d) => '@' + d).join(', ')} email addresses.`);
    }
    try {
      const user = await createUser(db, body);
      log.info('account made', { user: user.id });
      signIn(c, user);
      await welcome(c, user);
      return c.json(me(user), 201);
    } catch (e) {
      if ((e as { code?: string }).code === 'email_taken') return apiError(c, 409, 'email_taken', 'That email already has an account. Sign in, or reset the password.');
      throw e;
    }
  });

  r.post('/signin', async (c) => {
    const body = await read(c, SignIn);
    if (body instanceof Response) return body;
    if (limited(c, body.email)) return tooMany(c);
    const found = findUserByEmail(db, body.email);
    const ok = await verifyPassword(body.password, found?.passwordHash); // checks a dummy when there's no account
    if (!found || !ok) return apiError(c, 401, 'wrong_password', 'That email and password don\'t match.');
    if (isTurnedOff(db, found.id)) return turnedOff(c);
    signIn(c, found);
    return c.json(me(found));
  });

  r.post('/signout', (c) => {
    endSession(db, sessionToken(c));
    deleteCookie(c, secure(c) ? SECURE_COOKIE : SESSION_COOKIE, { path: '/', secure: secure(c) });
    return c.json({ ok: true });
  });

  // Change the password: the current one is needed (ASVS 2.1.6); other computers are signed out.
  r.post('/password', async (c) => {
    const signedIn = sessionUser(db, sessionToken(c));
    if (!signedIn) return apiError(c, 401, 'signed_out', 'Sign in to use your account.');
    if (limited(c, signedIn.email)) return tooMany(c);
    const body = await read(c, Change);
    if (body instanceof Response) return body;
    const problem = passwordProblem(body.password, signedIn.email);
    if (problem) return apiError(c, 400, 'invalid', problem);
    if (!(await verifyPassword(body.current, findUserByEmail(db, signedIn.email)?.passwordHash))) return apiError(c, 401, 'wrong_password', 'Your current password isn\'t right.');
    await setPassword(db, signedIn.id, body.password);
    endAllSessions(db, signedIn.id);
    signIn(c, signedIn);
    await changedNotice(c, signedIn);
    log.info('password changed', { user: signedIn.id });
    return c.json(me(findUser(db, signedIn.id)!));
  });

  // Sign in with Google, when it's set up: GET /google sends the browser to Google; Google sends it back to
  // /google/callback. The state is remembered here and in a cookie, so a callback started elsewhere fails.
  const google = config.google ? googleClient({ settings: config.google, fetchImpl }) : null;
  const OAUTH_COOKIE = 'cs_oauth';
  const OAUTH_PATH = '/api/v1/auth/google';
  const callbackUrl = (c: Context) => ownOrigin(c, config) + OAUTH_PATH + '/callback';
  const backToApp = (c: Context, problem?: string) => c.redirect(problem ? `/?google=${problem}` : '/', 302);
  r.get('/google', async (c) => {
    if (!google) return apiError(c, 404, 'not_found', 'Google sign-in isn\'t set up on this server.');
    if (busyAddress(c)) return tooMany(c);
    try {
      const { url, state } = await google.start({ redirectUri: callbackUrl(c), ...(config.signupDomains.length === 1 ? { hostedDomain: config.signupDomains[0]! } : {}) });
      setCookie(c, OAUTH_COOKIE, state, { httpOnly: true, sameSite: 'Lax', path: OAUTH_PATH, secure: secure(c), maxAge: 600 });
      return c.redirect(url, 302);
    } catch (err) {
      log.error('Google sign-in could not start', { err });
      return backToApp(c, 'failed');
    }
  });
  r.get('/google/callback', async (c) => {
    if (!google) return apiError(c, 404, 'not_found', 'Google sign-in isn\'t set up on this server.');
    const q = c.req.query();
    const started = getCookie(c, OAUTH_COOKIE);
    deleteCookie(c, OAUTH_COOKIE, { path: OAUTH_PATH, secure: secure(c) });
    if (q['error']) return backToApp(c, 'cancelled');
    if (!q['code'] || !q['state'] || !started || started !== q['state']) return backToApp(c, 'expired');
    if (busyAddress(c)) return backToApp(c, 'failed');
    let id;
    try {
      id = await google.finish({ code: q['code'], state: q['state'], redirectUri: callbackUrl(c) });
    } catch (err) {
      log.warn('Google sign-in failed', { reason: err instanceof GoogleError ? err.reason : 'error', message: (err as Error).message });
      return backToApp(c, err instanceof GoogleError ? err.reason : 'failed');
    }
    // the account with that (verified) email, or a new one where anyone may make one
    let user: User | undefined = findUserByEmail(db, id.email);
    if (!user) {
      if (config.authMode !== 'multi' || !signupAllowed(id.email)) return backToApp(c, 'not-allowed');
      try {
        user = await createUser(db, { email: id.email, password: null, name: id.name });
        log.info('account made with Google', { user: user.id });
        await welcome(c, user);
      } catch (e) {
        if ((e as { code?: string }).code !== 'email_taken') throw e;
        user = findUserByEmail(db, id.email)!; // made a moment ago, in another tab
      }
    }
    if (isTurnedOff(db, user.id)) return backToApp(c, 'off');
    signIn(c, user);
    log.info('signed in with Google', { user: user.id });
    return backToApp(c);
  });

  // Always the same answer, so nobody can use this to find out who has an account.
  r.post('/reset/request', async (c) => {
    const body = await read(c, ResetRequest);
    if (body instanceof Response) return body;
    if (limited(c, body.email)) return tooMany(c);
    const user = findUserByEmail(db, body.email);
    if (user) {
      const link = `${ownOrigin(c, config)}/?reset=${createResetToken(db, user.id)}`;
      await mailer.send({
        to: user.email,
        subject: 'Reset your Classroom Stack password',
        text: `Someone (hopefully you) asked to reset the password for ${user.email}.\n\nChoose a new password here within the next hour:\n${link}\n\nIf you didn't ask, ignore this email: your password stays the same.`,
      }).catch((err) => log.error('reset email failed', { err }));
    }
    return c.json({ ok: true });
  });

  // Sign in with an emailed link instead of a password. Same answer whether or not there's an account.
  r.post('/link/request', async (c) => {
    const body = await read(c, ResetRequest);
    if (body instanceof Response) return body;
    if (limited(c, body.email)) return tooMany(c);
    const user = findUserByEmail(db, body.email);
    if (user) {
      const link = `${ownOrigin(c, config)}/?signin=${createSignInToken(db, user.id)}`;
      await mailer.send({
        to: user.email,
        subject: 'Sign in to Classroom Stack',
        text: `Here's your link to sign in to Classroom Stack as ${user.email}. It works once, within the next 15 minutes:\n${link}\n\nIf you didn't ask for it, ignore this email: nobody can sign in without the link.`,
      }).catch((err) => log.error('sign-in link email failed', { err }));
    }
    return c.json({ ok: true });
  });

  // The link opens the app, which asks before signing in, so an email scanner that opens links can't use it up.
  r.post('/link', async (c) => {
    if (busyAddress(c)) return tooMany(c); // the link's token can't be guessed; don't lock out a whole school
    const body = await read(c, LinkSignIn);
    if (body instanceof Response) return body;
    const user = useSignInToken(db, body.token);
    if (!user) return apiError(c, 400, 'bad_token', 'That sign-in link has expired or was already used. Ask for a new one.');
    if (isTurnedOff(db, user.id)) return turnedOff(c);
    signIn(c, user);
    log.info('signed in with a link', { user: user.id });
    return c.json(me(user));
  });

  r.post('/reset', async (c) => {
    if (busyAddress(c)) return tooMany(c); // the link's token can't be guessed; don't lock out a whole school
    const body = await read(c, Reset);
    if (body instanceof Response) return body;
    const pending = resetTokenUser(db, body.token);
    if (!pending) return apiError(c, 400, 'bad_token', 'That link has expired or was already used. Ask for a new one.');
    const problem = passwordProblem(body.password, pending.email); // checked before the link is used up
    if (problem) return apiError(c, 400, 'invalid', problem);
    const user = useResetToken(db, body.token);
    if (!user) return apiError(c, 400, 'bad_token', 'That link has expired or was already used. Ask for a new one.');
    if (isTurnedOff(db, user.id)) return turnedOff(c);
    await setPassword(db, user.id, body.password);
    endAllSessions(db, user.id); // sign out everywhere else
    signIn(c, user);
    await changedNotice(c, user);
    log.info('password reset', { user: user.id });
    return c.json(me(user));
  });

  return r;
}

/** For routes that need a signed-in teacher: sets c.var.user, or answers 401. */
export function requireUser(db: Db): MiddlewareHandler<AuthVars> {
  return async (c, next) => {
    const user = sessionUser(db, sessionToken(c));
    if (!user) return apiError(c, 401, 'signed_out', 'Sign in to use your account.');
    c.set('user', user);
    return next();
  };
}
