// The server's shell: health, the web app with its headers and caching, and the settings.
import { describe, it, expect, beforeAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp, CSP } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';

let app: ReturnType<typeof createApp>;
beforeAll(() => {
  const web = mkdtempSync(join(tmpdir(), 'cs-web-'));
  mkdirSync(join(web, 'assets'));
  mkdirSync(join(web, 'join'));
  writeFileSync(join(web, 'index.html'), '<!doctype html><html><head><title>Classroom Stack</title></head><body></body></html>');
  writeFileSync(join(web, 'assets', 'main-abc123.js'), 'console.log(1)');
  writeFileSync(join(web, 'sw.js'), '/* service worker */');
  writeFileSync(join(web, 'join', 'index.html'), '<!doctype html><title>Join a lesson</title>');
  const config = loadConfig({ WEB_DIR: web, DATA_DIR: mkdtempSync(join(tmpdir(), 'cs-data-')) });
  app = createApp({ config, log: createLog('silent'), db: openDb(':memory:'), mailer: memoryMailer() });
});

describe('the server', () => {
  it('logs the route pattern for a shared stack without storing its link in the request log', async () => {
    const entries: string[] = [];
    const config = loadConfig({ DATA_DIR: mkdtempSync(join(tmpdir(), 'cs-log-')) });
    const local = createApp({ config, log: createLog('info', (line) => entries.push(line)), db: openDb(':memory:'), mailer: memoryMailer() });
    await local.request('/api/v1/shares/example-classroom-link');
    expect(entries.map((line) => JSON.parse(line)).find((entry) => entry.msg === 'request')?.path).toBe('/api/v1/shares/:id');
    expect(entries.join('')).not.toContain('example-classroom-link');
  });

  it('reports its health', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, auth: 'single' });
  });

  it('the free app on Cloudflare Pages sends the same security headers (apps/web/public/_headers)', async () => {
    const rules = readFileSync(new URL('../../apps/web/public/_headers', import.meta.url), 'utf8');
    const all = rules.split(/\n(?=\S)/).find((block) => block.startsWith('/*\n'))!;
    const res = await app.request('/');
    for (const name of ['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
      expect(all, name).toContain(`\n  ${name}: ${res.headers.get(name)}\n`);
    }
  });

  it('serves the web app with security headers, checked fresh each time', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<title>Classroom Stack</title>');
    expect(res.headers.get('Content-Security-Policy')).toBe(CSP);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Cache-Control')).toBe('no-cache');
    expect((await app.request('/sw.js')).headers.get('Cache-Control')).toBe('no-cache');
  });

  it('caches built files with a hash in their name for a year', async () => {
    const res = await app.request('/assets/main-abc123.js');
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
  });

  it('marks the app\'s page as served by a Classroom Stack server', async () => {
    expect(await (await app.request('/')).text()).toContain('<meta name="classroomstack-server" content="single"></head>');
    expect(await (await app.request('/some/page')).text()).toContain('name="classroomstack-server"');
  });

  it('on a classroom network (JOIN_URL), tells the app where students join, in the page and when signed out', async () => {
    const web = mkdtempSync(join(tmpdir(), 'cs-web-'));
    writeFileSync(join(web, 'index.html'), '<!doctype html><html><head><title>Classroom Stack</title></head><body></body></html>');
    const config = loadConfig({ WEB_DIR: web, DATA_DIR: mkdtempSync(join(tmpdir(), 'cs-data-')), JOIN_URL: 'http://192.168.1.20:4173/' });
    expect(config.joinUrl).toBe('http://192.168.1.20:4173');
    const room = createApp({ config, log: createLog('silent'), db: openDb(':memory:'), mailer: memoryMailer() });
    expect(await (await room.request('/')).text()).toContain('<meta name="classroomstack-join" content="http://192.168.1.20:4173">');
    expect(await (await room.request('/api/v1/auth/me')).json()).toMatchObject({ joinUrl: 'http://192.168.1.20:4173' });
    expect(await (await app.request('/')).text()).not.toContain('classroomstack-join'); // not without it
    expect(() => loadConfig({ JOIN_URL: 'javascript:alert(1)' })).toThrow(/JOIN_URL/);
  });

  it('opens the app for page addresses, but a missing file is a 404', async () => {
    expect(await (await app.request('/some/page')).text()).toContain('<title>Classroom Stack</title>');
    expect((await app.request('/missing.png')).status).toBe(404);
  });

  it('serves the student join page', async () => {
    const redirect = await app.request('/join');
    expect(redirect.status).toBe(301);
    expect(redirect.headers.get('Location')).toBe('/join/');
    expect(await (await app.request('/join/')).text()).toContain('Join a lesson');
  });

  it('answers an unknown API route in JSON', async () => {
    const res = await app.request('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: { code: 'not_found', message: 'There is no such API route.' } });
  });
});

describe('settings', () => {
  it('default to a private server on this computer, with everything unlocked', () => {
    const c = loadConfig({});
    expect(c).toMatchObject({ host: '127.0.0.1', port: 8787, authMode: 'single', baseUrl: null, trustProxy: false, admin: null });
  });
  it('explain what is wrong', () => {
    expect(() => loadConfig({ PORT: 'eighty', AUTH_MODE: 'everyone' })).toThrow(/PORT[\s\S]*AUTH_MODE/);
    expect(() => loadConfig({ BASE_URL: 'ftp://example.com' })).toThrow(/BASE_URL/);
  });
  it('keep the base address without a trailing slash', () => {
    expect(loadConfig({ BASE_URL: 'https://app.classroomstack.com/' }).baseUrl).toBe('https://app.classroomstack.com');
  });
});
