// Payments for the hosted service (BILLING=on), through Stripe:
//   POST /api/v1/billing/checkout  { interval: 'month' | 'year' }  → { url } of Stripe's payment page
//   POST /api/v1/billing/portal                                    → { url } to change or cancel
//   POST /api/v1/billing/webhook   Stripe's events (signed), which move a workspace between plans
// Card details never touch this server: Stripe's own pages take them. A subscription that ends or
// stops being paid makes the workspace Free again, which keeps all its work.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Config } from '../config.ts';
import type { Db } from '../db.ts';
import type { Log } from '../log.ts';
import { apiError, ownOrigin, readJson } from '../http.ts';
import { requireUser, type AuthVars } from '../auth/routes.ts';
import type { Mailer } from '../mail.ts';

export interface StripeSettings { secretKey: string; webhookSecret: string; priceMonthly: string; priceYearly: string; tax: boolean; trialDays: number; apiUrl: string }
type Fetch = typeof fetch;

const Checkout = z.object({ interval: z.enum(['month', 'year']) });
const TOLERANCE_S = 5 * 60;

/** Check Stripe's signature (t=timestamp,v1=HMAC-SHA256 of "t.body"). */
export function verifyStripeSignature(body: string, header: string | undefined, secret: string, now = Date.now()): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=') as [string, string]));
  const t = Number(parts['t']);
  if (!Number.isFinite(t) || Math.abs(now / 1000 - t) > TOLERANCE_S) return false;
  const want = createHmac('sha256', secret).update(`${t}.${body}`).digest();
  return header.split(',').filter((p) => p.startsWith('v1=')).some((p) => {
    const got = Buffer.from(p.slice(3), 'hex');
    return got.length === want.length && timingSafeEqual(got, want);
  });
}

/** Stripe's API takes form-encoded bodies; nested keys are written like a[b][c]. */
function form(params: Record<string, string | number | boolean | undefined>) {
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) out.append(k, String(v));
  return out;
}

export function billingRoutes({ db, config, log, mailer, stripe, fetchImpl = fetch }: { db: Db; config: Config; log: Log; mailer: Mailer; stripe: StripeSettings | null; fetchImpl?: Fetch }) {
  const r = new Hono<AuthVars>();
  const call = async (path: string, params: Record<string, string | number | boolean | undefined>) => {
    const res = await fetchImpl(stripe!.apiUrl + path, {
      method: 'POST',
      headers: { authorization: `Bearer ${stripe!.secretKey}`, 'content-type': 'application/x-www-form-urlencoded' },
      body: form(params),
    });
    const json = await res.json() as Record<string, unknown>;
    if (!res.ok) throw new Error(`Stripe ${path}: ${res.status} ${JSON.stringify(json['error'] ?? json)}`);
    return json;
  };
  const off = (c: Parameters<typeof apiError>[0]) => apiError(c, 404, 'not_found', 'Payments aren\'t set up on this server.');
  const ws = (id: string) => db.prepare('SELECT id, stripe_customer FROM workspaces WHERE id = ?').get(id) as { id: string; stripe_customer: string | null } | undefined;

  r.post('/checkout', requireUser(db), async (c) => {
    if (!config.billing || !stripe) return off(c);
    const body = await readJson(c, Checkout);
    if (body instanceof Response) return body;
    const user = c.var.user;
    const customer = ws(user.workspaceId)?.stripe_customer;
    const origin = ownOrigin(c, config);
    const session = await call('checkout/sessions', {
      mode: 'subscription',
      'line_items[0][price]': body.interval === 'year' ? stripe.priceYearly : stripe.priceMonthly,
      'line_items[0][quantity]': 1,
      client_reference_id: user.workspaceId,
      ...(customer ? { customer } : { customer_email: user.email }),
      'subscription_data[metadata][workspace]': user.workspaceId,
      allow_promotion_codes: true,
      ...(stripe.tax ? { 'automatic_tax[enabled]': true } : {}),
      // a first try of Pro, once per workspace (not again after a subscription has ended)
      ...(stripe.trialDays && !customer ? { 'subscription_data[trial_period_days]': stripe.trialDays } : {}),
      success_url: `${origin}/?billing=done`,
      cancel_url: `${origin}/?billing=cancelled`,
    });
    return c.json({ url: session['url'] });
  });

  r.post('/portal', requireUser(db), async (c) => {
    if (!config.billing || !stripe) return off(c);
    const customer = ws(c.var.user.workspaceId)?.stripe_customer;
    if (!customer) return apiError(c, 409, 'no_subscription', 'There\'s no subscription to manage yet.');
    const session = await call('billing_portal/sessions', { customer, return_url: ownOrigin(c, config) + '/' });
    return c.json({ url: session['url'] });
  });

  r.post('/webhook', async (c) => {
    if (!config.billing || !stripe) return off(c);
    const body = await c.req.text();
    if (!verifyStripeSignature(body, c.req.header('stripe-signature'), stripe.webhookSecret)) return apiError(c, 400, 'bad_signature', 'That doesn\'t look like it came from Stripe.');
    const event = JSON.parse(body) as { id: string; type: string; data: { object: Record<string, any> } };
    // each event is handled once, however often Stripe sends it
    const fresh = db.prepare('INSERT INTO billing_events (id, type, received_at) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING').run(event.id, event.type, new Date().toISOString());
    if (!fresh.changes) return c.json({ received: true, duplicate: true });
    const o = event.data.object;
    if (event.type === 'checkout.session.completed') {
      db.prepare('UPDATE workspaces SET stripe_customer = ?, stripe_subscription = ? WHERE id = ?').run(o['customer'] ?? null, o['subscription'] ?? null, o['client_reference_id'] ?? '');
    } else if (event.type.startsWith('customer.subscription.')) {
      const workspace = o['metadata']?.['workspace'] ?? (db.prepare('SELECT id FROM workspaces WHERE stripe_customer = ?').get(o['customer'] ?? '') as { id: string } | undefined)?.id;
      if (!workspace) { log.warn('subscription for an unknown workspace', { event: event.id }); return c.json({ received: true }); }
      const ends = o['current_period_end'] ?? o['items']?.['data']?.[0]?.['current_period_end'];
      const paying = event.type !== 'customer.subscription.deleted' && ['active', 'trialing', 'past_due'].includes(o['status']);
      // past_due keeps Pro while Stripe retries the card; anything else ended is Free (work kept)
      db.prepare('UPDATE workspaces SET plan = ?, plan_until = ?, stripe_customer = COALESCE(stripe_customer, ?), stripe_subscription = ? WHERE id = ?')
        .run(paying ? 'pro' : 'free', paying && ends ? new Date(ends * 1000).toISOString() : null, o['customer'] ?? null, paying ? o['id'] : null, workspace);
      log.info('plan changed', { workspace, plan: paying ? 'pro' : 'free', status: o['status'] });
    } else if (event.type === 'invoice.payment_failed') {
      log.warn('a payment failed', { customer: o['customer'] });
      const owner = db.prepare('SELECT u.email FROM users u JOIN workspaces w ON w.id = u.workspace_id WHERE w.stripe_customer = ?').get(o['customer'] ?? '') as { email: string } | undefined;
      if (owner) {
        await mailer.send({
          to: owner.email,
          subject: 'Your Classroom Stack payment didn\'t go through',
          text: `Stripe couldn't take this month's payment for your Classroom Stack Pro plan. Pro stays on while Stripe tries again over the next few days.\n\nTo update your card, open Classroom Stack, go to Settings, and choose "Manage your plan".\n\nIf the payment doesn't go through, your account becomes Free: all your work stays, and live polls on students' devices stop.`,
        }).catch((err) => log.error('payment email failed', { err }));
      }
    }
    return c.json({ received: true });
  });

  return r;
}
