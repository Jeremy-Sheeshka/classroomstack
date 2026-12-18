#!/usr/bin/env node
// M10 / D10: Lighthouse on the built marketing site. node scripts/lighthouse-site.mjs [--no-build]
// Serves apps/site/dist on a local port and runs Lighthouse (mobile, its default) on the main pages
// with the system Chromium. Writes the lowest score per category to .tmp/lighthouse-site.json, which
// scripts/check-budgets.mjs reads (every category must be at least 90).
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const DIST = 'apps/site/dist';
const PAGES = ['/', '/tools/', '/tools/timer/', '/self-host/', '/privacy/', '/lesson-ideas/'];
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const CHROME = process.env.CHROME_PATH || '/usr/bin/chromium';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' };

if (!process.argv.includes('--no-build')) {
  const b = spawnSync('npm', ['run', 'build', '-w', 'apps/site', '--silent'], { stdio: 'inherit' });
  if (b.status !== 0) process.exit(1);
}

// A plain static server, like the host's: long caching for hashed assets, compression left to the host.
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(DIST, path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404, { 'content-type': TYPES['.html'] }); res.end(readFileSync(join(DIST, '404.html'))); return; }
  const cache = path.startsWith('/_astro/') || path.startsWith('/fonts/') ? 'public, max-age=31536000, immutable' : 'public, max-age=600';
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': cache });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

mkdirSync('.tmp/lighthouse', { recursive: true });
const lowest = Object.fromEntries(CATEGORIES.map((c) => [c, 100]));
const lines = [];
for (const page of PAGES) {
  const out = `.tmp/lighthouse/${page.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home'}.json`;
  const r = await new Promise((resolve) => {
    const p = spawn('npx', ['-y', 'lighthouse@13.5.0', base + page, '--quiet', '--output=json', `--output-path=${out}`,
      `--only-categories=${CATEGORIES.join(',')}`, `--chrome-flags=--headless=new --no-sandbox`], { env: { ...process.env, CHROME_PATH: CHROME }, stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => resolve({ code, err }));
  });
  if (r.code !== 0 || !existsSync(out)) { console.error(r.err.slice(-800)); server.close(); console.error(`lighthouse: FAIL (${page} didn't run)`); process.exit(1); }
  const report = JSON.parse(readFileSync(out, 'utf8'));
  const scores = CATEGORIES.map((c) => [c, Math.round(report.categories[c].score * 100)]);
  for (const [c, v] of scores) lowest[c] = Math.min(lowest[c], v);
  lines.push(`  ${page.padEnd(11)} ${scores.map(([c, v]) => `${c} ${v}`).join(', ')}`);
  // What to fix: every audit that lost points, for the lowest categories.
  for (const [c, v] of scores) if (v < 90) {
    for (const ref of report.categories[c].auditRefs) {
      const a = report.audits[ref.id];
      if (ref.weight > 0 && a.score !== null && a.score < 0.9) lines.push(`      ${c}: ${a.title}${a.displayValue ? ` (${a.displayValue})` : ''}`);
    }
  }
}
server.close();
writeFileSync('.tmp/lighthouse-site.json', JSON.stringify(lowest, null, 2) + '\n');
console.log(lines.join('\n'));
const low = CATEGORIES.filter((c) => lowest[c] < 90);
console.log(low.length ? `lighthouse: FAIL (${low.map((c) => `${c} ${lowest[c]}`).join(', ')})` : `lighthouse: PASS (lowest: ${CATEGORIES.map((c) => `${c} ${lowest[c]}`).join(', ')})`);
process.exitCode = low.length ? 1 : 0;

