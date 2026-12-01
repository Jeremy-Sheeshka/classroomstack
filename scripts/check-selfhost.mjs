#!/usr/bin/env node
// Self-host check (S11): build the Docker image and prove it works the way docs/self-host.md says.
//   node scripts/check-selfhost.mjs            (needs Docker; takes a few minutes the first time)
//   node scripts/check-selfhost.mjs --image classroomstack:test   (check an image that's already built:
//                                              the release workflow does this before publishing)
// Builds the image, starts it with a fresh data volume, sets up the owner, syncs a document,
// restarts the container (the document must still be there), makes a backup inside it, then runs a
// restore drill: a change made after the backup is gone once the backup is put back.
// Cleans up its container and volume afterwards. Prints PASS or FAIL.
import { spawnSync } from 'node:child_process';

const given = process.argv.indexOf('--image');
const IMAGE = given > 0 ? process.argv[given + 1] : 'classroomstack:check';
const NAME = 'classroomstack-check';
const VOLUME = 'classroomstack-check-data';
const PORT = 18787;
const BASE = `http://127.0.0.1:${PORT}`;

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
  if (r.status !== 0 && !opts.allowFail) throw new Error(`${cmd} ${args.join(' ')} failed:\n${r.stderr || r.stdout}`);
  return r;
};
const docker = (...args) => run('docker', args);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitHealthy() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(BASE + '/health'); if (r.ok) return r.json(); } catch { /* starting */ }
    await sleep(1000);
  }
  throw new Error('the container never answered /health');
}
function cleanup() {
  run('docker', ['rm', '-f', NAME], { allowFail: true });
  run('docker', ['volume', 'rm', '-f', VOLUME], { allowFail: true });
}
const start = () => docker('run', '-d', '--name', NAME, '-p', `127.0.0.1:${PORT}:8787`, '-v', `${VOLUME}:/data`, '-e', 'AUTH_MODE=single', IMAGE);

const steps = [];
const step = async (name, fn) => { const t = Date.now(); await fn(); steps.push(`  ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`); };

try {
  cleanup();
  if (given < 0) await step('build the image', () => { run('docker', ['build', '-t', IMAGE, '.'], { stdio: ['ignore', 'ignore', 'pipe'] }); });
  await step('start with a fresh data volume', async () => { start(); const h = await waitHealthy(); if (h.auth !== 'single') throw new Error('expected single mode'); });

  let cookie = '';
  const api = async (method, path, body) => {
    const res = await fetch(BASE + '/api/v1' + path, { method, headers: { 'content-type': 'application/json', origin: BASE, ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie');
    if (set) cookie = /cs_session=[^;]*/.exec(set)[0];
    const json = await res.json();
    if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(json)}`);
    return json;
  };
  const T = '2026-10-15T08:00:00.000Z';
  await step('the app\'s page is marked as served by a server', async () => {
    const html = await (await fetch(BASE + '/')).text();
    if (!html.includes('name="classroomstack-server" content="single"')) throw new Error('no server mark on the page');
  });
  await step('set up the owner on the first visit', () => api('POST', '/auth/setup', { email: 'owner@school.example', password: 'correct horse battery' }));
  await step('sync a document', async () => {
    const r = await api('POST', '/sync/push', { changes: [{ coll: 'stacks', id: 's1', doc: { id: 's1', createdAt: T, updatedAt: T, version: 1, trashedAt: null, classId: null, title: 'Morning', unit: null, tags: [], notes: '' } }] });
    if (r.applied.length !== 1) throw new Error(JSON.stringify(r));
  });
  await step('restart: the work and the sign-in are still there', async () => {
    docker('restart', NAME);
    await waitHealthy();
    const pulled = await api('GET', '/sync/pull?since=0');
    if (!pulled.changes.some((c) => c.id === 's1')) throw new Error('the document was lost on restart');
  });
  await step('make a backup inside the container', () => {
    const out = docker('exec', NAME, 'node', 'server/src/admin.ts', 'backup', '/data/backups').stdout;
    if (!/Backed up to/.test(out)) throw new Error(out);
  });
  await step('restore drill: put the backup back (as docs/self-host.md says)', async () => {
    await api('POST', '/sync/push', { changes: [{ coll: 'stacks', id: 's2', doc: { id: 's2', createdAt: T, updatedAt: T, version: 1, trashedAt: null, classId: null, title: 'After the backup', unit: null, tags: [], notes: '' } }] });
    docker('stop', NAME);
    docker('run', '--rm', '-v', `${VOLUME}:/data`, '--user', 'node', '--entrypoint', 'sh', IMAGE, '-c',
      'b=$(ls -d /data/backups/classroomstack-backup-* | tail -1) && rm -f /data/classroomstack.sqlite-wal /data/classroomstack.sqlite-shm && cp "$b/classroomstack.sqlite" /data/classroomstack.sqlite && rm -rf /data/files && (cp -r "$b/files" /data/files || true)');
    docker('start', NAME);
    await waitHealthy();
    const pulled = await api('GET', '/sync/pull?since=0');
    const ids = pulled.changes.map((c) => c.id);
    if (!ids.includes('s1') || ids.includes('s2')) throw new Error('after the restore: ' + JSON.stringify(ids));
  });
  await step('runs as a non-root user', () => {
    const who = docker('exec', NAME, 'id', '-u').stdout.trim();
    if (who === '0') throw new Error('the server runs as root');
  });
  console.log(steps.join('\n'));
  console.log('check-selfhost: PASS');
} catch (e) {
  console.log(steps.join('\n'));
  console.error(e.message);
  console.log('check-selfhost: FAIL');
  process.exitCode = 1;
} finally {
  cleanup();
}
