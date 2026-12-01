#!/usr/bin/env node
// Evaluates launch-criteria.json and prints PASS/FAIL per criterion.
// Also rewrites the status block in progress.md (between the launch-check markers).
//   npm run launch-check                 run every criterion
//   npm run launch-check -- --only D01,D07
//   npm run launch-check -- --no-write   don't touch progress.md
// Each check's whole output is kept in .tmp/launch-check/<ID>.log (later checks clear test-results/).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only')) ? (args[args.indexOf('--only') + 1] || args.find((a) => a.startsWith('--only=')).split('=')[1]) : '')
  .split(',').map((s) => s.trim()).filter(Boolean);
const write = !args.includes('--no-write');

const hasWorkspaces = ['apps', 'packages'].some((d) => existsSync(ROOT + d) && readdirSync(ROOT + d).some((n) => existsSync(`${ROOT}${d}/${n}/package.json`))) || existsSync(ROOT + 'server/package.json');
const { criteria } = JSON.parse(readFileSync(ROOT + 'launch-criteria.json', 'utf8'));

// The note is the line that says how it went: the last one, never the preview server's or npm's own,
// and for a Playwright run with failures, how many and the first of them. The whole e2e suite (D05)
// takes about 35 minutes on a 4-core laptop; a stopped run can leave its test servers up (ports 4173-4177),
// and the next local run would reuse them.
const LIMIT_MINUTES = 90;
const LOGS = ROOT + '.tmp/launch-check/';
function run(cmd, id) {
  const r = spawnSync('bash', ['-c', cmd], { cwd: ROOT, encoding: 'utf8', timeout: LIMIT_MINUTES * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  mkdirSync(LOGS, { recursive: true });
  writeFileSync(`${LOGS}${id}.log`, `$ ${cmd}\n${out}`);
  if (r.error) return { ok: false, note: r.error.code === 'ETIMEDOUT' ? `stopped after ${LIMIT_MINUTES} minutes (check ports 4173-4177 for its servers)` : r.error.message.slice(0, 120) };
  const lines = out.split('\n').map((l) => l.trim()).filter((l) => l && !/^\[WebServer\]|^npm notice/.test(l));
  const failed = lines.findIndex((l) => /^\d+ failed\b/.test(l));
  const note = failed >= 0 ? lines.slice(failed, failed + 2).join(': ') : lines[lines.length - 1] || '';
  return { ok: r.status === 0, note: note.slice(0, 120) };
}

function knownIssues() {
  const text = readFileSync(ROOT + 'progress.md', 'utf8');
  const sec = text.split(/^## Known issues\s*$/m)[1];
  if (!sec) return { ok: false, note: 'no Known issues section' };
  const body = sec.split(/^## /m)[0];
  const open = body.split('\n').filter((l) => /^\s*-\s*(P0|P1)\b/.test(l) && !/~~|\(fixed\)|\bFIXED\b/i.test(l));
  return { ok: open.length === 0, note: open.length ? `${open.length} open P0/P1` : 'none open' };
}

const rows = [];
for (const c of criteria) {
  if (only.length && !only.includes(c.id)) continue;
  const ch = c.check;
  let res;
  if (ch.type === 'cmd') {
    if (ch.needsWorkspaces && !hasWorkspaces) res = { ok: false, note: 'not built yet (no workspaces)' };
    else if (ch.needsFile && !existsSync(ROOT + ch.needsFile)) res = { ok: false, note: `not built yet (${ch.needsFile} missing)` };
    else res = run(ch.run, c.id);
  } else if (ch.type === 'script') {
    res = existsSync(ROOT + ch.path) ? run(`node ${ch.path}`, c.id) : { ok: false, note: `not built yet (${ch.path} missing)` };
  } else if (ch.type === 'file') {
    res = existsSync(ROOT + ch.path) ? { ok: true, note: ch.path } : { ok: false, note: `${ch.path} missing` };
  } else if (ch.type === 'known-issues') {
    res = knownIssues();
  } else res = { ok: false, note: `unknown check type ${ch.type}` };
  rows.push({ id: c.id, title: c.title, ...res });
  console.log(`${res.ok ? 'PASS' : 'FAIL'}  ${c.id}  ${c.title}${res.note ? '  — ' + res.note : ''}`);
}

const passed = rows.filter((r) => r.ok).length;
console.log(`\n${passed}/${rows.length} criteria pass${passed === rows.length && !only.length ? ' — LAUNCH-READY (owner actions still apply)' : ''}`);

if (write && !only.length) {
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const table = [
    `Last run: ${stamp} UTC — **${passed}/${rows.length} pass**`,
    '',
    '| ID | Criterion | Result | Note |',
    '|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.title} | ${r.ok ? 'PASS' : 'FAIL'} | ${(r.note || '').replace(/\|/g, '\\|')} |`),
  ].join('\n');
  const p = ROOT + 'progress.md';
  const text = readFileSync(p, 'utf8');
  const next = text.replace(/(<!-- launch-check:start -->)[\s\S]*?(<!-- launch-check:end -->)/, `$1\n${table}\n$2`);
  if (next !== text) writeFileSync(p, next);
}
process.exitCode = passed === rows.length ? 0 : 1;
