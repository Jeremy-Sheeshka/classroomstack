#!/usr/bin/env node
// One command to know whether the tree is green.
//   npm run verify:quick  -> lint, typecheck, unit tests, provenance (what CI's checks run, without the builds)
//   npm run verify        -> lint, typecheck, unit tests, build, provenance (incl. build outputs)
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const quick = process.argv.includes('--quick');

const hasWorkspaces = ['apps', 'packages'].some((d) => existsSync(ROOT + d) && readdirSync(ROOT + d).some((n) => existsSync(`${ROOT}${d}/${n}/package.json`))) || existsSync(ROOT + 'server/package.json');

const buildOutputs = ['apps/web/dist', 'apps/site/dist', 'server/dist'].filter((p) => existsSync(ROOT + p));

const steps = quick
  ? [
      ['lint', 'npm', ['run', 'lint', '--silent']],
      ['typecheck', 'npm', ['run', 'typecheck', '--silent']],
      ['unit tests', 'npm', ['test', '--silent']],
      ['provenance', 'node', ['scripts/check-provenance.mjs']],
    ]
  : [
      ['lint', 'npm', ['run', 'lint', '--silent']],
      ['typecheck', 'npm', ['run', 'typecheck', '--silent']],
      ['unit tests', 'npm', ['test', '--silent']],
      ['build', 'npm', ['run', 'build', '--silent']],
      ['provenance (repo + builds)', 'node', ['scripts/check-provenance.mjs', ...buildOutputs]],
    ];

const results = [];
for (const [name, cmd, args] of steps) {
  if (cmd === 'npm' && !hasWorkspaces) { results.push([name, null, '0.0']); continue; }
  const t = Date.now();
  process.stdout.write(`\n=== ${name} ===\n`);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', env: process.env });
  results.push([name, r.status === 0, ((Date.now() - t) / 1000).toFixed(1)]);
}

console.log('\nverify summary' + (quick ? ' (quick)' : ''));
for (const [name, ok, secs] of results) console.log(`  ${ok === null ? 'SKIP' : ok ? 'PASS' : 'FAIL'}  ${name}  (${ok === null ? 'no workspaces yet' : secs + 's'})`);
const failed = results.filter((r) => r[1] === false).length;
console.log(failed ? `\n${failed} step(s) failed` : '\nall green');
process.exitCode = failed ? 1 : 0;
