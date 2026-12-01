// Payments through Stripe, tested with a stand-in for Stripe's API and signed sample events: checkout
// and the customer portal, Stripe's signature, and how subscriptions move a workspace between plans.
import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';
import { verifyStripeSignature } from '../src/api/billing.ts';
import { entitlements } from '../src/plans.ts';

const SECRET = 'whsec_test_secret';
const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));
const sign = (body: string, t = Math.floor(Date.now() / 1000), secret = SECRET) => `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;

function server(env: Record<string, string> = {}) {
  const config = loadConfig({
    WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi', BILLING: 'on', BASE_URL: 'https://app.example.ca',
    STRIPE_SECRET_KEY: 'sk_test_123', STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_PRICE_MONTHLY: 'price_month', STRIPE_PRICE_YEARLY: 'price_year', ...env,
  });
  const db = openDb(':memory:');
  const sent: { url: string; body: URLSearchParams }[] = [];
  const fakeStripe = (async (url: string, init: RequestInit) => {
    sent.push({ url: String(url), body: init.body as URLSearchParams });
    return new Response(JSON.stringify({ id: 'cs_1', url: url.includes('portal') ? 'https://billing.stripe.com/p/session_1' : 'https://checkout.stripe.com/c/pay/cs_1' }), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  const mailer = memoryMailer();
  const app = createApp({ config, log: createLog('silent'), db, mailer, fetchImpl: fakeStripe });
  const origin = { origin: 'https://app.example.ca' };
  const teacher = async (email: string) => {
    const res = await app.request('/api/v1/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json', ...origin }, body: JSON.stringify({ email, password: 'correct horse battery' }) });
    const me = await res.json() as { workspace: { id: string } };
    const cookie = /cs_session=[^;]*/.exec(res.headers.get('set-cookie')!)![0];
    const call = (path: string, body?: unknown) => app.request(path, { method: 'POST', headers: { 'content-type': 'application/json', cookie, ...origin }, body: JSON.stringify(body ?? {}) });
    return { ws: me.workspace.id, email, call };
  };
  const event = (type: string, object: Record<string, unknown>, id = 'evt_' + Math.random().toString(36).slice(2)) => {
    const body = JSON.stringify({ id, type, data: { object } });
    return app.request('/api/v1/billing/webhook', { method: 'POST', headers: { 'content-type': 'application/json', 'stripe-signature': sign(body) }, body });
  };
  return { app, db, config, sent, teacher, event, mailer };
}

describe('Stripe signatures', () => {
  const body = '{"id":"evt_1"}';
  it('accept Stripe\'s own, and nothing changed, late or signed with another secret', () => {
    expect(verifyStripeSignature(body, sign(body), SECRET)).toBe(true);
    expect(verifyStripeSignature(body + ' ', sign(body), SECRET)).toBe(false);
    expect(verifyStripeSignature(body, sign(body, undefined, 'whsec_other'), SECRET)).toBe(false);
    expect(verifyStripeSignature(body, sign(body, Math.floor(Date.now() / 1000) - 600), SECRET)).toBe(false);
    expect(verifyStripeSignature(body, undefined, SECRET)).toBe(false);
  });
});

describe('payments', () => {
  it('checkout opens Stripe\'s page for Pro, monthly or yearly', async () => {
    const { teacher, sent } = server();
    const t = await teacher('a@school.ca');
    const res = await t.call('/api/v1/billing/checkout', { interval: 'year' });
    expect(await res.json()).toEqual({ url: 'https://checkout.stripe.com/c/pay/cs_1' });
    const p = sent[0]!.body;
    expect(sent[0]!.url).toBe('https://api.stripe.com/v1/checkout/sessions');
    expect(Object.fromEntries(p)).toMatchObject({
      mode: 'subscription', 'line_items[0][price]': 'price_year', client_reference_id: t.ws, customer_email: 'a@school.ca',
      'subscription_data[metadata][workspace]': t.ws, success_url: 'https://app.example.ca/?billing=done', allow_promotion_codes: 'true',
    });
  });

  it('offers a trial the first time only, when one is set', async () => {
    const { teacher, sent, event } = server({ STRIPE_TRIAL_DAYS: '30' });
    const t = await teacher('a@school.ca');
    await t.call('/api/v1/billing/checkout', { interval: 'month' });
    expect(sent[0]!.body.get('subscription_data[trial_period_days]')).toBe('30');
    await event('checkout.session.completed', { client_reference_id: t.ws, customer: 'cus_1', subscription: 'sub_1' });
    await t.call('/api/v1/billing/checkout', { interval: 'month' });
    expect(sent[1]!.body.get('subscription_data[trial_period_days]')).toBeNull();
    expect(sent[1]!.body.get('customer')).toBe('cus_1');
  });

  it('a paid subscription makes the workspace Pro until its period ends; ending it makes it Free', async () => {
    const { teacher, event, db, config } = server();
    const t = await teacher('a@school.ca');
    await event('checkout.session.completed', { client_reference_id: t.ws, customer: 'cus_1', subscription: 'sub_1' });
    const until = Math.floor(Date.now() / 1000) + 30 * 86400;
    await event('customer.subscription.updated', { id: 'sub_1', customer: 'cus_1', status: 'active', current_period_end: until, metadata: { workspace: t.ws } });
    expect(entitlements(config, db, t.ws)).toMatchObject({ plan: 'pro', livePolls: true });
    // a failed card keeps Pro while Stripe tries again
    await event('customer.subscription.updated', { id: 'sub_1', customer: 'cus_1', status: 'past_due', current_period_end: until, metadata: { workspace: t.ws } });
    expect(entitlements(config, db, t.ws).plan).toBe('pro');
    await event('customer.subscription.deleted', { id: 'sub_1', customer: 'cus_1', status: 'canceled', metadata: { workspace: t.ws } });
    expect(entitlements(config, db, t.ws).plan).toBe('free');
  });

  it('newer Stripe API versions put the period end on the subscription item', async () => {
    const { teacher, event, db, config } = server();
    const t = await teacher('a@school.ca');
    await event('customer.subscription.created', { id: 'sub_1', customer: 'cus_1', status: 'trialing', items: { data: [{ current_period_end: Math.floor(Date.now() / 1000) + 86400 }] }, metadata: { workspace: t.ws } });
    expect(entitlements(config, db, t.ws).plan).toBe('pro');
  });

  it('handles each event once, and refuses unsigned ones', async () => {
    const { teacher, event, app, db, config } = server();
    const t = await teacher('a@school.ca');
    const sub = { id: 'sub_1', customer: 'cus_1', status: 'active', current_period_end: Math.floor(Date.now() / 1000) + 86400, metadata: { workspace: t.ws } };
    await event('customer.subscription.updated', sub, 'evt_same');
    db.prepare("UPDATE workspaces SET plan = 'free' WHERE id = ?").run(t.ws); // as if changed since
    const again = await event('customer.subscription.updated', sub, 'evt_same');
    expect(await again.json()).toEqual({ received: true, duplicate: true });
    expect(entitlements(config, db, t.ws).plan).toBe('free');
    const forged = await app.request('/api/v1/billing/webhook', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 'evt_x', type: 'customer.subscription.updated', data: { object: sub } }) });
    expect(forged.status).toBe(400);
  });

  it('tells the teacher when a payment doesn\'t go through', async () => {
    const { teacher, event, mailer } = server();
    const t = await teacher('a@school.ca');
    await event('checkout.session.completed', { client_reference_id: t.ws, customer: 'cus_1', subscription: 'sub_1' });
    await event('invoice.payment_failed', { customer: 'cus_1' });
    const mail = mailer.sent.find((m) => m.subject === 'Your Classroom Stack payment didn\'t go through');
    expect(mail?.to).toBe('a@school.ca');
    expect(mail?.text).toContain('Manage your plan');
  });

  it('the portal is there once there\'s a subscription', async () => {
    const { teacher, event } = server();
    const t = await teacher('a@school.ca');
    expect((await t.call('/api/v1/billing/portal')).status).toBe(409);
    await event('checkout.session.completed', { client_reference_id: t.ws, customer: 'cus_1', subscription: 'sub_1' });
    expect(await (await t.call('/api/v1/billing/portal')).json()).toEqual({ url: 'https://billing.stripe.com/p/session_1' });
  });

  it('self-hosting has no payments at all', async () => {
    const { teacher } = server({ BILLING: 'off' });
    const t = await teacher('a@school.ca');
    expect((await t.call('/api/v1/billing/checkout', { interval: 'month' })).status).toBe(404);
  });

  it('tells a signed-out visitor whether this is the paid service, so sign-up can show its terms', async () => {
    for (const [BILLING, billing] of [['on', true], ['off', false]] as const) {
      const { app } = server({ BILLING });
      const me = await (await app.request('/api/v1/auth/me')).json() as { error: { code: string }; billing: boolean };
      expect(me).toMatchObject({ error: { code: 'signed_out' }, billing });
    }
  });
});
