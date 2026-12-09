#!/usr/bin/env node
// Screenshots for visual review: npm run shots -- [view ...]   (no views = all of them)
// Views: home-first-run home stack presenting quick-find all-tools templates settings catalog catalog-fr.
// site-tools (the pictures on the site's tool pages) and site-demos (the home page's clips) run only when
// named: npm run shots -- site-tools, npm run shots -- site-demos.
// Checks: overflow-en-CA overflow-fr-CA (every tool's content stays inside its widget; a list of spills
// goes to .shots/overflow-<language>.txt and the run fails).
// Saves .shots/<view>-<width>x<height>.png, then contact sheets (with ImageMagick, if installed):
// .shots/sheet-<width>x<height>.png per width, and .shots/catalog-sheet.png (catalog-fr-sheet.png in French).
// Look at them and fix what's wrong.
import { spawnSync } from 'node:child_process';
import { readdirSync, existsSync } from 'node:fs';

const views = process.argv.slice(2);
const args = ['playwright', 'test', '-c', 'playwright.shots.config.mjs'];
if (views.length) args.push('--grep', views.map((v) => `\\s${v.replace(/[^a-z0-9-]/gi, '')}$`).join('|')); // grep sees "project file title"
else args.push('--grep-invert', '\\ssite-(tools|demos)$');
const run = spawnSync('npx', args, { stdio: 'inherit' });
if (run.status !== 0) process.exit(run.status ?? 1);

const has = (cmd) => spawnSync('which', [cmd]).status === 0;
if (!has('montage')) { console.log('ImageMagick montage not found: skipping contact sheets.'); process.exit(0); }
const shots = readdirSync('.shots').filter((f) => /-\d+x\d+\.png$/.test(f) && !f.startsWith('sheet-'));
for (const size of [...new Set(shots.map((f) => f.match(/-(\d+x\d+)\.png$/)[1]))]) {
  const files = shots.filter((f) => f.endsWith(`-${size}.png`)).map((f) => `.shots/${f}`);
  spawnSync('montage', ['-label', '%t', ...files, '-tile', '3x', '-geometry', '640x+10+10', '-pointsize', '14', `.shots/sheet-${size}.png`], { stdio: 'inherit' });
  console.log(`.shots/sheet-${size}.png (${files.length} views)`);
}
for (const dir of ['catalog', 'catalog-fr']) {
  if (!existsSync(`.shots/${dir}`)) continue;
  const tools = readdirSync(`.shots/${dir}`).filter((f) => f.endsWith('.png')).map((f) => `.shots/${dir}/${f}`);
  if (tools.length) {
    spawnSync('montage', ['-label', '%t', ...tools, '-tile', '6x', '-geometry', '300x220+8+8', '-background', '#e9e9ee', '-pointsize', '13', `.shots/${dir}-sheet.png`], { stdio: 'inherit' });
    console.log(`.shots/${dir}-sheet.png (${tools.length} tools)`);
  }
}
