#!/usr/bin/env node
// Records tools/matter-video.html (our own heating-matter animation) to .tmp/heating-matter.webm, for the site's
// science demo: a video file in the Video tool, beside docs/examples/states-of-matter-notes.pdf. Not committed;
// run it again to make it. Needs the system Chromium (or CS_CHROMIUM) and ffmpeg.
//   node tools/gen-matter-video.mjs
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const page = fileURLToPath(new URL('./matter-video.html', import.meta.url));
const out = '.tmp/heating-matter.webm';
const raw = '.tmp/matter-raw';
rmSync(raw, { recursive: true, force: true });
mkdirSync(raw, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CS_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: raw, size: { width: 1280, height: 720 } } });
const tab = await context.newPage();
await tab.goto('file://' + page);
await tab.waitForFunction(() => document.title === 'done', null, { timeout: 60_000 });
await context.close();
await browser.close();

const [recorded] = readdirSync(raw).filter((f) => f.endsWith('.webm'));
// trim the blank moment before the page drew, and keep a steady 30 pictures a second
const made = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.4', '-i', `${raw}/${recorded}`, '-r', '30', '-c:v', 'libvpx-vp9', '-b:v', '1.4M', '-an', out]);
if (made.status !== 0) { renameSync(`${raw}/${recorded}`, out); console.log('(ffmpeg failed: kept the raw recording)'); }
rmSync(raw, { recursive: true, force: true });
console.log(out);
