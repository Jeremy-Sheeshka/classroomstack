#!/usr/bin/env node
// D08: all eight busy-teacher scenarios (S1-S8) exist as tests and pass within their budgets.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const src = readFileSync(ROOT + 'e2e/scenarios.spec.mjs', 'utf8');
const missing = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => !src.includes(`@scenario S${n} `));
if (missing.length) console.log('  scenarios not written yet: ' + missing.map((n) => 'S' + n).join(', '));
const r = spawnSync('npx', ['playwright', 'test', '--grep', '@scenario', '--reporter=line'], { cwd: ROOT, encoding: 'utf8' });
const last = (r.stdout + r.stderr).split('\n').map((l) => l.trim()).filter((l) => l && !/^\[WebServer\]|^npm notice/.test(l)).slice(-1)[0] || ''; // not the servers' own lines
console.log(`scenarios: ${8 - missing.length}/8 written; tests ${r.status === 0 ? 'pass' : 'FAIL'} (${last.trim()})`);
process.exitCode = missing.length || r.status !== 0 ? 1 : 0;
