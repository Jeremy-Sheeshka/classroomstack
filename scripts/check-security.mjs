#!/usr/bin/env node
// Security check (D14): no high or critical npm audit findings, and every item in
// docs/security-checklist.md (OWASP ASVS level 1) done or explained.
//   node scripts/check-security.mjs        prints PASS or FAIL
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const problems = [];
const audit = spawnSync('npm', ['audit', '--json'], { encoding: 'utf8' });
try {
  const v = JSON.parse(audit.stdout).metadata.vulnerabilities;
  const bad = (v.high || 0) + (v.critical || 0);
  console.log(`  npm audit: ${v.critical || 0} critical, ${v.high || 0} high, ${v.moderate || 0} moderate, ${v.low || 0} low`);
  if (bad) {
    const names = Object.entries(JSON.parse(audit.stdout).vulnerabilities || {}).filter(([, x]) => x.severity === 'high' || x.severity === 'critical').map(([n, x]) => `${n} (${x.severity})`);
    problems.push(`npm audit: ${names.join(', ')}`);
  }
} catch { problems.push('npm audit could not be read (offline?)'); }

const list = 'docs/security-checklist.md';
if (!existsSync(list)) problems.push(`${list} is missing`);
else {
  const lines = readFileSync(list, 'utf8').split('\n');
  const open = lines.filter((l) => /^- \[ \]/.test(l));
  const done = lines.filter((l) => /^- \[x\]/i.test(l));
  console.log(`  checklist: ${done.length} done, ${open.length} open`);
  for (const l of open) problems.push('open: ' + l.slice(6, 120));
}
for (const p of problems) console.log('  FAIL ' + p);
console.log(problems.length ? 'check-security: FAIL' : 'check-security: PASS');
process.exitCode = problems.length ? 1 : 0;
