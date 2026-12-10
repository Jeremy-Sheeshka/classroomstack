#!/usr/bin/env node
// D10: performance budgets. App: what a teacher downloads before the first screen, and the offline
// copy. Site: Lighthouse scores (run in phase M; until then this part fails as "not run yet").
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'apps/web/dist');
const KB = (n) => Math.round(n / 1024);
const gz = (p) => gzipSync(readFileSync(p)).length;
const problems = [];
const report = [];

if (!existsSync(join(DIST, 'index.html'))) {
  problems.push('apps/web/dist missing: run npm run build -w apps/web');
} else {
  const html = readFileSync(join(DIST, 'index.html'), 'utf8');
  const entry = [...html.matchAll(/src="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]);
  const preload = [...html.matchAll(/href="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]);
  const initial = [...new Set([...entry, ...preload])].reduce((n, f) => n + gz(join(DIST, f)), 0);
  const css = [...html.matchAll(/href="\/(assets\/[^"]+\.css)"/g)].reduce((n, m) => n + gz(join(DIST, m[1])), 0);
  const assets = readdirSync(join(DIST, 'assets'));
  const biggest = assets.filter((f) => f.endsWith('.js')).map((f) => [f, gz(join(DIST, 'assets', f))]).sort((a, b) => b[1] - a[1])[0];
  const walk = (d) => readdirSync(d).reduce((n, f) => { const p = join(d, f); const st = statSync(p); return n + (st.isDirectory() ? walk(p) : st.size); }, 0);
  const total = walk(DIST);
  // The offline copy: what the service worker downloads ahead of time (its precache list), as stored
  // (raw) and as it travels (gzip; servers compress text, so a school network carries about 40%).
  const sw = existsSync(join(DIST, 'sw.js')) ? readFileSync(join(DIST, 'sw.js'), 'utf8') : '';
  const precacheFiles = [...new Set([...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]))].map((url) => join(DIST, decodeURIComponent(url))).filter((p) => existsSync(p));
  const precached = precacheFiles.reduce((n, p) => n + statSync(p).size, 0);
  const precachedGz = precacheFiles.reduce((n, p) => n + (/\.(js|mjs|css|html|svg|ttf|pfb|json|webmanifest)$/.test(p) ? gz(p) : statSync(p).size), 0);
  const budgets = [
    ['first-screen JavaScript (gzip)', initial, 160 * 1024],
    ['first-screen CSS (gzip)', css, 40 * 1024],
    [`largest JavaScript chunk (${biggest[0]}, gzip)`, biggest[1], 200 * 1024],
    // 6 MB raw since W6 (2026-10-26): every tool works offline (D11), and pdf.js alone is 2.4 MB of it.
    ['offline copy (precached, raw)', precached, 6 * 1024 * 1024],
    // As downloaded: 2.75 MB since W12 (2026-12-10, was 2.5): 61 tools, and their home-page pictures (450 KB) don't compress.
    ['offline copy (precached, as downloaded with gzip)', precachedGz, 2.75 * 1024 * 1024],
    ['whole build incl. on-demand files like PDF character maps (raw)', total, 8 * 1024 * 1024],
  ];
  for (const [name, size, max] of budgets) {
    report.push(`  ${size <= max ? 'ok  ' : 'OVER'} ${name}: ${KB(size)} KB (budget ${KB(max)} KB)`);
    if (size > max) problems.push(name);
  }
}
const lh = join(ROOT, '.tmp/lighthouse-site.json');
if (!existsSync(lh)) problems.push('site Lighthouse not run yet (phase M10)');
else {
  const scores = JSON.parse(readFileSync(lh, 'utf8'));
  for (const [k, v] of Object.entries(scores)) { report.push(`  ${v >= 90 ? 'ok  ' : 'LOW '} site Lighthouse ${k}: ${v}`); if (v < 90) problems.push('site ' + k); }
}
console.log(report.join('\n'));
console.log(problems.length ? `budgets: FAIL (${problems.join('; ')})` : 'budgets: PASS');
process.exitCode = problems.length ? 1 : 0;
