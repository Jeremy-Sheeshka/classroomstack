#!/usr/bin/env node
// The site's share picture (apps/site/public/og.png, 1200 × 630): the home page's hero, as a link preview
// shows it. node scripts/og-image.mjs [--no-build]. Redo it when the hero, its fonts or the tool count change.
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { chromium } from '@playwright/test';

const DIST = 'apps/site/dist';
const OUT = 'apps/site/public/og.png';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

if (!process.argv.includes('--no-build')) {
  const b = spawnSync('npm', ['run', 'build', '-w', 'apps/site', '--silent'], { stdio: 'inherit' });
  if (b.status !== 0) process.exit(1);
}

const server = createServer((req, res) => {
  let file = join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'networkidle' });
  // the picture is the hero's words alone: no menu bar, and no buttons (a link preview can't be pressed)
  await page.addStyleTag({ content: '.site-nav, .skip-link, .hero-ctas { display: none !important; }' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: OUT });
  console.log(`og-image: wrote ${OUT}`);
} finally {
  await browser.close();
  server.close();
}
