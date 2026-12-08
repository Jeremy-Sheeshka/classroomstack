#!/usr/bin/env node
// D06: every launch tool is stable, every visible tool has a component, and the @catalog smoke test
// (add, render, reload, no errors) passes for all of them.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TOOLS, CLASSROOM_TOOLS } from '@classroomstack/catalog';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const src = readFileSync(ROOT + 'apps/web/src/widgets.js', 'utf8');
const block = src.slice(src.indexOf('const COMPONENTS = {'), src.indexOf('};', src.indexOf('const COMPONENTS = {')));
const components = new Set([...block.matchAll(/^\s*'?([a-z][a-z0-9-]*)'?:\s*[A-Z]\w+,?$/gm)].map((m) => m[1]));

const problems = [];
for (const t of TOOLS) {
  if (t.status !== 'planned' && !components.has(t.type)) problems.push(`${t.type}: shown in the app but has no component`);
  if (t.launch && t.status !== 'stable') problems.push(`${t.type}: needed for launch but status is "${t.status}"`);
}
for (const p of problems) console.log('  ' + p);

const skipE2e = process.argv.includes('--static');
let e2eOk = true;
if (!skipE2e) {
  const r = spawnSync('npx', ['playwright', 'test', '--grep', '@catalog', '--project=laptop', '--reporter=line'], { cwd: ROOT, encoding: 'utf8' });
  e2eOk = r.status === 0;
  const last = (r.stdout + r.stderr).trim().split('\n').filter(Boolean).slice(-1)[0];
  console.log('  catalog smoke test: ' + (e2eOk ? 'passed' : 'FAILED') + (last ? ' (' + last.trim() + ')' : ''));
}
const stable = CLASSROOM_TOOLS.filter((t) => t.status === 'stable').length;
console.log(`catalog: ${stable}/${CLASSROOM_TOOLS.length} reviewed tools stable, ${problems.length} problem(s)`);
process.exitCode = problems.length || !e2eOk ? 1 : 0;
