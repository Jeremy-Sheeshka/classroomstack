#!/usr/bin/env node
// D04: every workspace's unit tests pass, and packages/core meets its coverage thresholds (80%).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const run = (args) => spawnSync('npm', args, { cwd: ROOT, encoding: 'utf8' });
const all = run(['test', '--silent']);
const cov = run(['run', 'coverage', '-w', 'packages/core', '--silent']);
const line = ((cov.stdout + cov.stderr).match(/All files[^\n]*/) || [''])[0].replace(/\s+/g, ' ').trim();
console.log(`unit tests: ${all.status === 0 ? 'pass' : 'FAIL'}; core coverage: ${cov.status === 0 ? 'meets 80%' : 'BELOW threshold'} (${line})`);
process.exitCode = all.status === 0 && cov.status === 0 ? 0 : 1;
