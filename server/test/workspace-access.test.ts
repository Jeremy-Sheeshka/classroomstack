import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';

const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));

function server(env: Record<string, string>) {
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi', ...env });
  const db = openDb(':memory:');
  const app = createApp({ config, log: createLog('silent'), db, mailer: memoryMailer() });
  const teacher = async (email: string) => {
    const res = await app.request('/api/v1/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'correct horse battery' }) });
    const me = await res.json() as { workspace: { id: string } };
    const cookie = /cs_session=[^;]*/.exec(res.headers.get('set-cookie')!)![0];
    const call = (method: string, path: string, body?: unknown) => app.request(path, { method, headers: { 'content-type': 'application/json', cookie }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { me, call };
  };
  return { config, db, teacher };
}
const poll = { widgetId: 'w1', question: 'Q', options: ['A', 'B'] };

describe('workspace access', () => {
  it('opens rooms and teams for a new teacher even with old hosting settings', async () => {
    const { teacher } = server({ BILLING: 'on', QUOTA_MB: '50' });
    const { call } = await teacher('teacher@example.test');
    expect((await call('POST', '/api/v1/rooms', poll)).status).toBe(201);
    expect((await call('POST', '/api/v1/teams', { name: 'Science studio' })).status).toBe(201);
    const usage = await call('GET', '/api/v1/usage');
    expect(await usage.json()).toMatchObject({ quotaBytes: 50 * 1024 * 1024 });
    expect((await call('POST', '/api/v1/billing/checkout', {})).status).toBe(404);
  });
});
