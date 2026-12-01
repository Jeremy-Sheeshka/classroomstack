#!/usr/bin/env node
// Staging (R08, D18): a private copy to try before anything goes live.
//   node scripts/deploy-staging.mjs --site            build the site and deploy it as a Cloudflare Pages
//                                                     preview (needs `npx wrangler login` once: owner action O02)
//   node scripts/deploy-staging.mjs --app <url>       record the staging app server's address (set up with
//                                                     docs/admin-runbook.md on a server, with Stripe test keys)
//   node scripts/deploy-staging.mjs --local-app       build the Docker image and run it here as the paid service
//                                                     (open sign-up, BILLING=on) at http://127.0.0.1:8788
// Both write staging.json (not committed), then run scripts/check-staging.mjs against what's there.
// A preview address is hard to guess but not secret: put it behind Cloudflare Access before sharing
// anything you wouldn't show the public.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const saved = existsSync('staging.json') ? JSON.parse(readFileSync('staging.json', 'utf8')) : {};
const run = (cmd, a, opts = {}) => spawnSync(cmd, a, { encoding: 'utf8', ...opts });

if (args.includes('--site')) {
  if (run('npx', ['wrangler', 'whoami']).status !== 0) {
    console.error('Cloudflare isn\'t signed in on this computer. Run `npx wrangler login` once (owner action O02), then try again.');
    process.exit(1);
  }
  if (run('npm', ['run', 'build', '-w', 'apps/site', '--silent'], { stdio: 'inherit' }).status !== 0) process.exit(1);
  const deploy = run('npx', ['wrangler', 'pages', 'deploy', 'apps/site/dist', '--project-name=classroomstack-site', '--branch=staging', '--commit-dirty=true']);
  process.stdout.write(deploy.stdout + deploy.stderr);
  const url = (deploy.stdout.match(/https:\/\/[\w.-]+\.pages\.dev\S*/) || [])[0];
  if (deploy.status !== 0 || !url) { console.error('The site didn\'t deploy.'); process.exit(1); }
  saved.site = url;
}
if (args.includes('--local-app')) {
  const docker = (...a) => run('docker', a);
  if (docker('build', '-t', 'classroomstack:staging', '.').status !== 0) { console.error('The image didn\'t build.'); process.exit(1); }
  docker('rm', '-f', 'classroomstack-staging');
  const started = docker('run', '-d', '--name', 'classroomstack-staging', '-p', '127.0.0.1:8788:8787', '-v', 'classroomstack-staging:/data',
    '-e', 'AUTH_MODE=multi', '-e', 'BILLING=on', '-e', 'BASE_URL=http://127.0.0.1:8788', 'classroomstack:staging');
  if (started.status !== 0) { console.error(started.stderr); process.exit(1); }
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch('http://127.0.0.1:8788/health')).ok) break; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  saved.app = 'http://127.0.0.1:8788';
  console.log('The paid service is running locally at http://127.0.0.1:8788 (docker rm -f classroomstack-staging to stop it).');
}
const appAt = args.indexOf('--app');
if (appAt >= 0) {
  const url = args[appAt + 1];
  if (!/^https?:\/\//.test(url || '')) { console.error('Give the staging app\'s address: --app https://staging.classroomstack.com'); process.exit(1); }
  saved.app = url;
}
if (!args.length) { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 11).join('\n')); process.exit(0); }

writeFileSync('staging.json', JSON.stringify(saved, null, 2) + '\n');
console.log(`staging.json: ${JSON.stringify(saved)}`);
process.exit(run('node', ['scripts/check-staging.mjs'], { stdio: 'inherit' }).status ?? 1);
