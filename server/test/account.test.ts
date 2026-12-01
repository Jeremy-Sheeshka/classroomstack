// A teacher's whole account: export it as a backup the app can open, or delete it (subscription first).
import { describe, it, expect } from 'vitest';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readBackup } from '@classroomstack/core/backup';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';

const PW = 'correct horse battery';
const T0 = '2026-10-15T08:00:00.000Z';
const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));

function server(env: Record<string, string> = {}) {
  const dataDir = tmp('data');
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: dataDir, AUTH_MODE: 'multi', ...env });
  const db = openDb(':memory:');
  const stripeCalls: string[] = [];
  const fakeStripe = (async (url: string, init: RequestInit) => { stripeCalls.push(`${init.method} ${url}`); return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }); }) as unknown as typeof fetch;
  const app = createApp({ config, log: createLog('silent'), db, mailer: memoryMailer(), fetchImpl: fakeStripe });
  const teacher = async (email: string) => {
    const res = await app.request('/api/v1/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PW }) });
    const me = await res.json() as { workspace: { id: string } };
    const cookie = /cs_session=[^;]*/.exec(res.headers.get('set-cookie')!)![0];
    const call = (method: string, path: string, body?: unknown, type = 'application/json') => app.request(path, {
      method, headers: { 'content-type': type, cookie }, ...(body !== undefined ? { body: type === 'application/json' ? JSON.stringify(body) : (body as BodyInit) } : {}),
    });
    return { ws: me.workspace.id, call };
  };
  return { app, db, dataDir, stripeCalls, teacher };
}

describe('the account', () => {
  it('exports everything as a backup the app can open', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    await t.call('POST', '/api/v1/sync/push', { changes: [{ coll: 'stacks', id: 's1', doc: { id: 's1', createdAt: T0, updatedAt: T0, version: 1, trashedAt: null, classId: null, title: 'Morning', unit: null, tags: [], notes: '' } }] });
    await t.call('PUT', '/api/v1/files/file-1', new Uint8Array([1, 2, 3]) as unknown as BodyInit, 'image/png');
    const res = await t.call('GET', '/api/v1/account/export');
    expect(res.headers.get('content-type')).toBe('application/zip');
    expect(res.headers.get('content-disposition')).toMatch(/attachment; filename="classroomstack-backup-\d{4}-\d{2}-\d{2}\.zip"/);
    const backup = readBackup(new Uint8Array(await res.arrayBuffer()));
    expect(backup.docs.get('stacks')!.map((d) => d.id)).toEqual(['s1']);
    expect(backup.blobs.map(([k]) => k)).toEqual(['file-1']);
  });

  it('deletes the account with its password and a typed DELETE, leaving nothing behind', async () => {
    const { teacher, app, db, dataDir } = server();
    const t = await teacher('a@school.ca');
    await t.call('PUT', '/api/v1/files/file-1', new Uint8Array([1]) as unknown as BodyInit, 'image/png');
    expect((await t.call('POST', '/api/v1/account/delete', { password: 'wrong password here', confirm: 'DELETE' })).status).toBe(401);
    expect((await t.call('POST', '/api/v1/account/delete', { password: PW, confirm: 'delete it' })).status).toBe(400);
    expect((await t.call('POST', '/api/v1/account/delete', { password: PW, confirm: 'DELETE' })).status).toBe(200);
    expect((await t.call('GET', '/api/v1/auth/me')).status).toBe(401);
    for (const table of ['users', 'sessions', 'workspaces', 'docs', 'blobs']) expect((db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n, table).toBe(0);
    expect(existsSync(join(dataDir, 'files', t.ws))).toBe(false);
    // the email is free for a new account
    expect((await app.request('/api/v1/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'a@school.ca', password: PW }) })).status).toBe(201);
  });

  it('cancels a paid subscription before deleting', async () => {
    const { teacher, db, stripeCalls } = server({ BILLING: 'on', STRIPE_SECRET_KEY: 'sk_test_1', STRIPE_WEBHOOK_SECRET: 'whsec_1', STRIPE_PRICE_MONTHLY: 'price_m', STRIPE_PRICE_YEARLY: 'price_y' });
    const t = await teacher('a@school.ca');
    db.prepare("UPDATE workspaces SET plan = 'pro', stripe_customer = 'cus_1', stripe_subscription = 'sub_1' WHERE id = ?").run(t.ws);
    expect((await t.call('POST', '/api/v1/account/delete', { password: PW, confirm: 'DELETE' })).status).toBe(200);
    expect(stripeCalls).toEqual(['DELETE https://api.stripe.com/v1/subscriptions/sub_1']);
  });
});
