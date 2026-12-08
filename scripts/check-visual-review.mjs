#!/usr/bin/env node
// D17: every view and every tool has been looked at since the interface last changed, and nothing
// found is still open. node scripts/check-visual-review.mjs
// - .shots/ has every view at every width (npm run shots), and every tool teachers are offered in English
//   and French (npm run shots -- catalog catalog-fr: the All tools picker, which offers only those);
// - every one of those was taken after the last commit that touched the app's interface;
// - progress.md's Visual review log has an entry dated on or after the oldest of those shots (someone
//   looked at them, and wrote down what they found);
// - the Known issues list has no open UX issue.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { CLASSROOM_TOOLS } from '../packages/catalog/src/index.js';

const problems = [];
const SHOTS = '.shots';

// The views and widths come from the shots file itself, so a new view is required automatically.
const viewsSrc = readFileSync('e2e-shots/views.shots.mjs', 'utf8');
const widths = JSON.parse(viewsSrc.match(/const WIDTHS = (\[\[.*?\]\]);/)[1]);
const views = [...viewsSrc.matchAll(/^test\('([a-z-]+)'/gm)].map((m) => m[1]).filter((v) => !v.startsWith('catalog'));
const required = views.flatMap((v) => widths.map(([w, h]) => `${SHOTS}/${v}-${w}x${h}.png`));
// The offered tools (since the December 2026 review); the others only open from older boards and backups.
const tools = CLASSROOM_TOOLS.filter((t) => t.status === 'stable');
for (const dir of ['catalog', 'catalog-fr']) for (const t of tools) required.push(`${SHOTS}/${dir}/${t.type}.png`);

// When the interface last changed (committed).
const git = spawnSync('git', ['log', '-1', '--format=%ct', '--', 'apps/web/src', 'apps/web/index.html', 'packages/catalog/src', 'packages/templates/src'], { encoding: 'utf8' });
const lastChange = Number(git.stdout.trim()) * 1000 || 0;

let missing = 0, stale = 0, oldest = Infinity;
for (const f of required) {
  if (!existsSync(f)) { missing++; continue; }
  const t = statSync(f).mtimeMs;
  oldest = Math.min(oldest, t);
  if (t < lastChange) stale++;
}
if (missing) problems.push(`${missing} of ${required.length} screenshots are missing: run npm run shots (views, catalog and catalog-fr)`);
if (stale) problems.push(`${stale} screenshots are older than the last interface change (${new Date(lastChange).toISOString().slice(0, 16).replace('T', ' ')} UTC): take them again`);

// The review log: its newest entry must be on or after the oldest shot's day. Days are local, as the
// log's dates are written: an evening's shots aren't already tomorrow (UTC).
const day = (ms) => { const d = new Date(ms); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };
const progress = readFileSync('progress.md', 'utf8');
const log = (progress.split(/^## Visual review log\s*$/m)[1] || '').split(/^## /m)[0];
const dates = [...log.matchAll(/^- \*\*(\d{4}-\d{2}-\d{2})/gm)].map((m) => m[1]).sort();
const newest = dates[dates.length - 1];
const shotDay = Number.isFinite(oldest) ? day(oldest) : null;
if (!newest) problems.push('the Visual review log in progress.md has no entries');
else if (shotDay && newest < shotDay) problems.push(`the newest Visual review log entry (${newest}) is older than the screenshots (${shotDay}): look at them and log what you found`);

// Open UX issues.
const known = (progress.split(/^## Known issues\s*$/m)[1] || '').split(/^## /m)[0];
const openUx = known.split('\n').filter((l) => /^\s*-\s.*\bUX\b/.test(l) && !/~~|\(fixed\)|\bFIXED\b/i.test(l));
if (openUx.length) problems.push(`${openUx.length} open UX issue(s) in Known issues`);

console.log(`check-visual-review: ${views.length} views × ${widths.length} widths, ${tools.length} tools × 2 languages; last interface change ${day(lastChange)}; newest review ${newest || 'none'}`);
if (problems.length) {
  console.log(problems.map((p) => '  ✗ ' + p).join('\n'));
  console.log(`check-visual-review: FAIL (${problems.length})`);
  process.exit(1);
}
console.log('check-visual-review: PASS');
