// What each plan allows. Self-hosting has everything; on the hosted service an account starts Free,
// Pro adds live polls and room for files, and a Pro that runs out is Free again (keeping its work).
import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';
import { entitlements, grantPlan, listGrants, revokeGrants } from '../src/plans.ts';

const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));
const MB = 1024 * 1024;

function server(env: Record<string, string>) {
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi', ...env });
  const db = openDb(':memory:');
  const app = createApp({ config, log: createLog('silent'), db, mailer: memoryMailer() });
  const teacher = async (email: string) => {
    const res = await app.request('/api/v1/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'correct horse battery' }) });
    const me = await res.json() as { workspace: { id: string }; plan: Record<string, unknown> };
    const cookie = /cs_session=[^;]*/.exec(res.headers.get('set-cookie')!)![0];
    const call = (method: string, path: string, body?: unknown) => app.request(path, { method, headers: { 'content-type': 'application/json', cookie }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { me, call };
  };
  return { config, db, teacher };
}
const poll = { widgetId: 'w1', question: 'Q', options: ['A', 'B'] };

describe('plans', () => {
  it('self-hosting has everything, with QUOTA_MB as the only limit', async () => {
    const { teacher } = server({ BILLING: 'off', QUOTA_MB: '50' });
    const { me, call } = await teacher('a@school.ca');
    expect(me.plan).toEqual({ plan: 'self-host', storageBytes: 50 * MB, livePolls: true, sharing: true });
    expect((await call('POST', '/api/v1/rooms', poll)).status).toBe(201);
  });

  it('on the hosted service an account starts Free: its work syncs, but live polls need Pro', async () => {
    const { teacher } = server({ BILLING: 'on' });
    const { me, call } = await teacher('a@school.ca');
    expect(me.plan).toEqual({ plan: 'free', storageBytes: 100 * MB, livePolls: false, sharing: false });
    const room = await call('POST', '/api/v1/rooms', poll);
    expect(room.status).toBe(403);
    expect((await room.json() as { error: { code: string } }).error.code).toBe('pro_needed');
  });

  it('Pro allows live polls; a Pro that has run out is Free again', async () => {
    const { teacher, db, config } = server({ BILLING: 'on' });
    const { me, call } = await teacher('a@school.ca');
    const ws = me.workspace.id;
    db.prepare("UPDATE workspaces SET plan = 'pro', plan_until = ? WHERE id = ?").run(new Date(Date.now() + 86_400_000).toISOString(), ws);
    expect(entitlements(config, db, ws)).toMatchObject({ plan: 'pro', livePolls: true, storageBytes: 10 * 1024 * MB });
    expect((await call('POST', '/api/v1/rooms', poll)).status).toBe(201);
    db.prepare('UPDATE workspaces SET plan_until = ? WHERE id = ?').run(new Date(Date.now() - 1000).toISOString(), ws);
    expect(entitlements(config, db, ws).plan).toBe('free');
    expect((await call('POST', '/api/v1/rooms', { ...poll, widgetId: 'w2' })).status).toBe(403);
  });

  it('a school plan given by email applies when the teacher makes an account, and ends on its date', async () => {
    const { teacher, db, config } = server({ BILLING: 'on' });
    const nextYear = `${new Date().getUTCFullYear() + 1}-08-31`;
    expect(grantPlan(db, ['Lee@School.ca', 'park@school.ca'], 'school', nextYear, 'Example Elementary, PO 1234')).toBe(2);
    const { me, call } = await teacher('lee@school.ca');
    expect(me.plan).toMatchObject({ plan: 'school', livePolls: true, sharing: true });
    expect((await call('POST', '/api/v1/rooms', poll)).status).toBe(201);
    expect(listGrants(db).map((g) => [g.email, g.plan, g.until.slice(0, 10), g.note])).toEqual([
      ['lee@school.ca', 'school', nextYear, 'Example Elementary, PO 1234'],
      ['park@school.ca', 'school', nextYear, 'Example Elementary, PO 1234'],
    ]);
    // it runs out at the end of its date, like a lapsed subscription: back to Free, work kept
    db.prepare('UPDATE plan_grants SET until = ? WHERE email = ?').run(new Date(Date.now() - 1000).toISOString(), 'lee@school.ca');
    expect(entitlements(config, db, me.workspace.id).plan).toBe('free');
    expect(revokeGrants(db, ['park@school.ca', 'nobody@school.ca'])).toBe(1);
  });

  it('refuses a grant that makes no sense', () => {
    const { db } = server({ BILLING: 'on' });
    expect(() => grantPlan(db, ['a@school.ca'], 'free', '2099-01-01')).toThrow(/no paid plan/);
    expect(() => grantPlan(db, ['a@school.ca'], 'school', '31/08/2099')).toThrow(/YYYY-MM-DD/);
    expect(() => grantPlan(db, ['a@school.ca'], 'school', '2001-01-01')).toThrow(/passed/);
    expect(() => grantPlan(db, ['not an email'], 'pro', '2099-01-01')).toThrow(/email address/);
  });
});
