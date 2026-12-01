#!/usr/bin/env node
// W5-10: the nightly off-server backup and the monthly restore drill, practised here with Docker and a
// stand-in bucket (rclone's own S3-compatible server), before the real Canadian bucket exists (O04).
//   node scripts/check-backups.mjs [--image classroomstack:check]   (builds that image if it's missing)
// A copy of the service (Compose, as on the server) with one account; night 1 keeps 60 days, so an old
// backup (40 days) goes to the bucket with tonight's; night 2 keeps the usual 30, and the old one must be
// gone from the container, the server's copy and the bucket. Then the drill restores the newest backup
// from the bucket into a throwaway copy, which must start and hold the account. rclone runs from its
// Docker image. Everything is removed afterwards. Prints PASS or FAIL.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, chmodSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const given = process.argv.indexOf('--image');
const IMAGE = given > 0 ? process.argv[given + 1] : 'classroomstack:check';
const PROJECT = 'csbackupscheck';
const S3 = 'classroomstack-backups-s3';
const PORT = 18789;
const S3_PORT = 19000;
const T = mkdtempSync(join(tmpdir(), 'cs-backups-'));
const uid = `${process.getuid()}:${process.getgid()}`;

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
  if (r.status !== 0 && !opts.allowFail) throw new Error(`${cmd} ${args.join(' ')} failed:\n${(r.stderr || '') + (r.stdout || '')}`);
  return r;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const env = { ...process.env, PATH: `${T}/bin:${process.env.PATH}`, APP_DIR: T, COMPOSE_PROJECT_NAME: PROJECT, IMAGE, BUCKET: 'stand-in:classroomstack-backups', LOCAL_COPY: join(T, 'backups'), TMPDIR: T, DRILL_PORT: '18790' };
const sh = (script, more = {}) => run('sh', [join(ROOT, 'scripts', script)], { env: { ...env, ...more } });
const compose = (...args) => run('docker', ['compose', ...args], { cwd: T, env });
const rclone = (...args) => run('rclone', args, { env });
const inBucket = () => rclone('lsf', '--dirs-only', env.BUCKET).stdout.split('\n').filter(Boolean);

let failed = '';
const steps = [];
async function step(name, fn) {
  if (failed) return;
  try { await fn(); steps.push(`  ✓ ${name}`); } catch (e) { failed = `${name}: ${e.message}`; steps.push(`  ✗ ${name}`); }
}

try {
  await step('the image and the stand-in bucket', async () => {
    if (run('docker', ['image', 'inspect', IMAGE], { allowFail: true }).status !== 0) run('docker', ['build', '-t', IMAGE, ROOT], { stdio: 'inherit' });
    run('docker', ['rm', '-f', S3], { allowFail: true });
    run('docker', ['run', '-d', '--name', S3, '-p', `127.0.0.1:${S3_PORT}:${S3_PORT}`, 'rclone/rclone', 'serve', 's3', '/data', '--auth-key', 'check,check-password', '--addr', `:${S3_PORT}`]);
    // rclone, from its image, seeing this folder at the same path; its remote is the stand-in bucket
    run('mkdir', ['-p', join(T, 'bin')]);
    writeFileSync(join(T, 'rclone.conf'), `[stand-in]\ntype = s3\nprovider = Rclone\naccess_key_id = check\nsecret_access_key = check-password\nendpoint = http://127.0.0.1:${S3_PORT}\nuse_multipart_uploads = false\n`);
    writeFileSync(join(T, 'bin', 'rclone'), `#!/bin/sh\nexec docker run --rm --network host --user ${uid} -v "${T}:${T}" -e RCLONE_CONFIG="${T}/rclone.conf" rclone/rclone "$@"\n`);
    chmodSync(join(T, 'bin', 'rclone'), 0o755);
    for (let i = 0; ; i++) {
      if (run('rclone', ['mkdir', env.BUCKET], { env, allowFail: true }).status === 0) break;
      if (i > 30) throw new Error('the stand-in bucket didn\'t start');
      await sleep(1000);
    }
  });

  await step('a copy of the service, with an account', async () => {
    writeFileSync(join(T, 'docker-compose.yml'), `services:\n  classroomstack:\n    image: ${IMAGE}\n    environment:\n      AUTH_MODE: multi\n      BASE_URL: http://127.0.0.1:${PORT}\n    ports: ["127.0.0.1:${PORT}:8787"]\n    volumes: [data:/data]\nvolumes:\n  data: {}\n`);
    compose('up', '-d');
    for (let i = 0; ; i++) {
      try { if ((await fetch(`http://127.0.0.1:${PORT}/health`)).ok) break; } catch { /* starting */ }
      if (i > 60) throw new Error('it didn\'t start');
      await sleep(1000);
    }
    const res = await fetch(`http://127.0.0.1:${PORT}/api/v1/auth/signup`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${PORT}` }, body: JSON.stringify({ email: 'drill@school.example', password: 'correct horse battery' }) });
    if (res.status !== 201) throw new Error(`sign-up answered ${res.status}`);
  });

  const OLD = 'classroomstack-backup-2026-09-10T02-00-00-000Z';
  await step('night 1 (keeping 60 days): an old backup and tonight\'s go to the bucket', () => {
    compose('exec', '-T', 'classroomstack', 'sh', '-c', `mkdir -p /data/backups/${OLD} && cp /data/classroomstack.sqlite /data/backups/${OLD}/`);
    sh('backup-offsite.sh', { KEEP_DAYS: '60' });
    const there = inBucket();
    if (!there.includes(OLD + '/') || there.length < 2) throw new Error('in the bucket: ' + there.join(' '));
  });

  await step('night 2 (keeping 30 days): the old backup is gone everywhere, and the new ones stay', () => {
    sh('backup-offsite.sh');
    const there = inBucket();
    const here = readdirSync(env.LOCAL_COPY);
    const inside = compose('exec', '-T', 'classroomstack', 'ls', '/data/backups').stdout.split('\n').filter(Boolean);
    if (there.includes(OLD + '/') || here.includes(OLD) || inside.includes(OLD)) throw new Error(`still kept: bucket ${there.includes(OLD + '/')}, server ${here.includes(OLD)}, container ${inside.includes(OLD)}`);
    if (there.length < 2 || here.length !== there.length) throw new Error(`bucket ${there.length}, server ${here.length}`);
  });

  await step('a failed copy leaves the bucket as it was', () => {
    const before = inBucket().join();
    compose('stop', 'classroomstack');
    const r = run('sh', [join(ROOT, 'scripts', 'backup-offsite.sh')], { env, allowFail: true });
    compose('start', 'classroomstack');
    if (r.status === 0) throw new Error('it said it worked');
    if (inBucket().join() !== before) throw new Error('the bucket changed');
  });

  await step('the restore drill: the newest backup from the bucket starts, with its account', () => {
    const out = sh('restore-drill.sh').stdout;
    if (!/restore-drill: PASS/.test(out)) throw new Error(out.slice(-300));
  });
} finally {
  run('docker', ['compose', 'down', '-v'], { cwd: T, env, allowFail: true });
  run('docker', ['rm', '-f', S3], { allowFail: true });
  if (existsSync(T)) rmSync(T, { recursive: true, force: true });
}

console.log(steps.join('\n'));
if (failed) { console.log(`check-backups: FAIL (${failed})`); process.exit(1); }
console.log('check-backups: PASS');
