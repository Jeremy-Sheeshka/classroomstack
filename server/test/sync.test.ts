// Sync and files: what a signed-in teacher's browser trades with the server, how conflicts and
// removals travel, that student information stays home unless its class says otherwise, and that
// one teacher never sees another's work.
import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createLog } from '../src/log.ts';
import { openDb } from '../src/db.ts';
import { memoryMailer } from '../src/mail.ts';
import { SVG_CSP } from '../src/api/files.ts';

const PW = 'correct horse battery';
const T0 = '2026-10-15T08:00:00.000Z', T1 = '2026-10-15T09:00:00.000Z', T2 = '2026-10-15T10:00:00.000Z';
const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));
const meta = (id: string, at = T0) => ({ id, createdAt: T0, updatedAt: at, version: 1, trashedAt: null });
const cls = (id: string, extra: Record<string, unknown> = {}) => ({ ...meta(id), title: 'Div ' + id, colour: '#2B5CE6', order: 0, notes: '', unitNotes: {}, behaviours: [], periods: [], syncStudents: false, ...extra });
const stack = (id: string, at = T0, extra: Record<string, unknown> = {}) => ({ ...meta(id, at), classId: null, title: 'Stack ' + id, unit: null, tags: [], notes: '', ...extra });
const attendance = (id: string, classId: string) => ({ ...meta(id), classId, date: '2026-10-15', marks: { s1: 'present' }, notes: {} });

function server(env: Record<string, string> = {}) {
  const config = loadConfig({ WEB_DIR: tmp('web'), DATA_DIR: tmp('data'), AUTH_MODE: 'multi', ...env });
  const app = createApp({ config, log: createLog('silent'), db: openDb(':memory:'), mailer: memoryMailer() });
  /** A teacher's signed-in browser. */
  const teacher = async (email: string) => {
    let cookie = '';
    const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
      const isJson = body !== undefined && !(body instanceof Uint8Array);
      const res = await app.request(path, {
        method,
        headers: { ...(isJson ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers },
        ...(body !== undefined ? { body: isJson ? JSON.stringify(body) : (body as unknown as BodyInit) } : {}),
      });
      const set = res.headers.get('set-cookie');
      if (set) { const m = /cs_session=([^;]*)/.exec(set); cookie = m && m[1] ? `cs_session=${m[1]}` : ''; }
      return res;
    };
    await call('POST', '/api/v1/auth/signup', { email, password: PW });
    const push = async (changes: unknown[]) => (await call('POST', '/api/v1/sync/push', { changes })).json() as Promise<Record<string, any>>;
    const pull = async (since = 0, limit?: number) => (await call('GET', `/api/v1/sync/pull?since=${since}${limit ? '&limit=' + limit : ''}`)).json() as Promise<Record<string, any>>;
    return { call, push, pull };
  };
  return { app, teacher };
}

describe('sync', () => {
  it('pushes changes and pulls them on another computer, in order', async () => {
    const { teacher } = server();
    const laptop = await teacher('a@school.ca');
    const r = await laptop.push([{ coll: 'classes', id: 'c1', doc: cls('c1') }, { coll: 'stacks', id: 's1', doc: stack('s1') }]);
    expect(r.applied).toHaveLength(2);
    expect(r.rejected).toEqual([]);
    expect(r.seq).toBe(2);
    const pulled = await laptop.pull(0);
    expect(pulled.changes.map((c: any) => [c.coll, c.id, c.seq])).toEqual([['classes', 'c1', 1], ['stacks', 's1', 2]]);
    expect(pulled.changes[1].doc.title).toBe('Stack s1');
    expect((await laptop.pull(2)).changes).toEqual([]);
  });

  it('keeps the most recent change when two computers edit the same thing', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    await t.push([{ coll: 'stacks', id: 's1', doc: stack('s1', T1, { title: 'Newer' }) }]);
    const older = await t.push([{ coll: 'stacks', id: 's1', doc: stack('s1', T0, { title: 'Older' }) }]);
    expect(older.applied).toEqual([]);
    expect(older.rejected[0]).toMatchObject({ id: 's1', reason: 'stale' });
    expect(older.rejected[0].doc.title).toBe('Newer'); // the browser gets the winner back
    const newer = await t.push([{ coll: 'stacks', id: 's1', doc: stack('s1', T2, { title: 'Newest' }) }]);
    expect(newer.applied).toHaveLength(1);
  });

  it('sends removals as tombstones, unless the other computer changed it since', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    await t.push([{ coll: 'stacks', id: 's1', doc: stack('s1', T1) }, { coll: 'stacks', id: 's2', doc: stack('s2', T1) }]);
    const r = await t.push([{ coll: 'stacks', id: 's1', doc: null, at: T2 }, { coll: 'stacks', id: 's2', doc: null, at: T0 }]);
    expect(r.applied.map((a: any) => a.id)).toEqual(['s1']);
    expect(r.rejected[0]).toMatchObject({ id: 's2', reason: 'stale' });
    const tomb = (await t.pull(2)).changes.find((c: any) => c.id === 's1');
    expect(tomb.doc).toBeNull();
  });

  it('turns away what it can\'t store, and says why', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    const r = await t.push([
      { coll: 'secrets', id: 'x', doc: { id: 'x' } },
      { coll: 'stacks', id: 's1', doc: stack('s1', T0, { title: '' }) },
      { coll: 'stacks', id: 's2', doc: stack('other-id') },
    ]);
    expect(r.rejected.map((x: any) => x.reason)).toEqual(['unknown_collection', 'invalid', 'invalid']);
    const tooMany = await t.call('POST', '/api/v1/sync/push', { changes: Array.from({ length: 501 }, (_, i) => ({ coll: 'stacks', id: 's' + i, doc: stack('s' + i) })) });
    expect(tooMany.status).toBe(400);
  });

  it('keeps student information on the teacher\'s computer unless the class syncs it', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    const home = await t.push([{ coll: 'classes', id: 'c1', doc: cls('c1') }, { coll: 'attendance', id: 'a1', doc: attendance('a1', 'c1') }]);
    expect(home.rejected[0]).toMatchObject({ id: 'a1', reason: 'device_only' });
    // the class starts syncing students: its class (sent in the same push) arrives first
    const synced = await t.push([{ coll: 'attendance', id: 'a1', doc: attendance('a1', 'c1') }, { coll: 'classes', id: 'c1', doc: cls('c1', { updatedAt: T1, syncStudents: true }) }]);
    expect(synced.rejected).toEqual([]);
    // and stops: the server forgets the class's student information straight away
    const before = (await t.pull(0)).seq;
    await t.push([{ coll: 'classes', id: 'c1', doc: cls('c1', { updatedAt: T2, syncStudents: false }) }]);
    const after = await t.pull(before);
    expect(after.changes.find((c: any) => c.id === 'a1').doc).toBeNull();
  });

  it('never shows one teacher another teacher\'s work', async () => {
    const { teacher } = server();
    const a = await teacher('a@school.ca'), b = await teacher('b@school.ca');
    await a.push([{ coll: 'stacks', id: 's1', doc: stack('s1', T0, { title: 'A\'s stack' }) }]);
    await a.call('PUT', '/api/v1/files/file-1', new Uint8Array([1, 2, 3]), { 'content-type': 'image/png' });
    expect((await b.pull(0)).changes).toEqual([]);
    expect((await b.call('GET', '/api/v1/files/file-1')).status).toBe(404);
    expect((await (await b.call('GET', '/api/v1/files')).json()).files).toEqual([]);
    // the same id in B's workspace is B's own document
    await b.push([{ coll: 'stacks', id: 's1', doc: stack('s1', T1, { title: 'B\'s stack' }) }]);
    expect((await a.pull(0)).changes[0].doc.title).toBe('A\'s stack');
  });

  it('needs a signed-in teacher', async () => {
    const { app } = server();
    expect((await app.request('/api/v1/sync/pull?since=0')).status).toBe(401);
    expect((await app.request('/api/v1/files')).status).toBe(401);
  });
});

describe('files', () => {
  it('uploads, lists, downloads and deletes, keeping each file\'s type', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    const up = await t.call('PUT', '/api/v1/files/file-1', new Uint8Array([137, 80, 78, 71]), { 'content-type': 'image/png' });
    expect(up.status).toBe(201);
    expect((await (await t.call('GET', '/api/v1/files')).json()).files).toEqual([{ key: 'file-1', size: 4, type: 'image/png' }]);
    const down = await t.call('GET', '/api/v1/files/file-1');
    expect(down.headers.get('content-type')).toBe('image/png');
    expect(down.headers.get('content-disposition')).toBe('inline');
    expect(down.headers.get('x-content-type-options')).toBe('nosniff');
    expect(Array.from(new Uint8Array(await down.arrayBuffer()))).toEqual([137, 80, 78, 71]);
    expect((await t.call('DELETE', '/api/v1/files/file-1')).status).toBe(200);
    expect((await t.call('GET', '/api/v1/files/file-1')).status).toBe(404);
  });

  it('serves SVG in a sandbox and makes other kinds of file download', async () => {
    const { teacher } = server();
    const t = await teacher('a@school.ca');
    await t.call('PUT', '/api/v1/files/pic.svg', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), { 'content-type': 'image/svg+xml' });
    expect((await t.call('GET', '/api/v1/files/pic.svg')).headers.get('content-security-policy')).toBe(SVG_CSP);
    await t.call('PUT', '/api/v1/files/page.html', new TextEncoder().encode('<script>alert(1)</script>'), { 'content-type': 'text/html' });
    expect((await t.call('GET', '/api/v1/files/page.html')).headers.get('content-disposition')).toBe('attachment');
  });

  it('refuses odd names, files over the size limit, and uploads past the quota', async () => {
    const { teacher } = server({ QUOTA_MB: '0.001', MAX_UPLOAD_MB: '1' });
    const t = await teacher('a@school.ca');
    expect((await t.call('PUT', '/api/v1/files/..%2Fsecret', new Uint8Array([1]))).status).toBe(400);
    expect((await t.call('PUT', '/api/v1/files/big', new Uint8Array(1024 * 1024 + 1))).status).toBe(413);
    expect((await t.call('PUT', '/api/v1/files/small', new Uint8Array(500))).status).toBe(201);
    const over = await t.call('PUT', '/api/v1/files/more', new Uint8Array(800));
    expect(over.status).toBe(413);
    expect((await over.json()).error.code).toBe('quota');
    expect((await (await t.call('GET', '/api/v1/usage')).json())).toMatchObject({ filesBytes: 500, quotaBytes: 1049 });
  });
});
