#!/usr/bin/env node
// Server check (D12): the API, workspace isolation, accounts, billing (with a stand-in for Stripe's
// API and signed events) and the 300-voter live poll, all in the server's test suite, plus its
// typecheck. The browser side of accounts and sync is in e2e/server.spec.mjs (part of D05).
//   node scripts/check-server.mjs        prints PASS or FAIL
import { spawnSync } from 'node:child_process';

const steps = [
  ['server tests', 'npm', ['test', '--silent', '-w', 'server']],
  ['server typecheck', 'npm', ['run', 'typecheck', '--silent', '-w', 'server']],
];
let failed = 0;
for (const [name, cmd, args] of steps) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const tests = /Tests\s+(\d+ passed[^\n]*)/.exec(out);
  if (r.status === 0) console.log(`  ok  ${name}${tests ? ' (' + tests[1].trim() + ')' : ''}`);
  else { failed++; console.log(`  FAIL ${name}\n${out.split('\n').slice(-25).join('\n')}`); }
}
console.log(failed ? 'check-server: FAIL' : 'check-server: PASS');
process.exitCode = failed ? 1 : 0;
