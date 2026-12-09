// The demos on the site's home page (npm run shots -- site-demos): short clips of the app in a lesson,
// recorded from the running app with made-up names and our own materials only. The science demo needs
// docs/examples/states-of-matter-notes.pdf and .tmp/heating-matter.webm (node tools/gen-matter-video.mjs).
// The map demo uses a made-up class of first names. Each clip is recorded in a window of its own, presenting at 1280 × 720, then trimmed to the demo and saved as
// apps/site/public/demos/<name>.mp4, with a still from it for the poster (<name>.webp).
// Chromium runs with the graphics chip here (the tree is drawn in three dimensions); it needs a computer with one.
import { test, chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const APP = 'http://127.0.0.1:4183';
const OUT = 'apps/site/public/demos';
const NOTES = 'docs/examples/states-of-matter-notes.pdf';
const MOVIE = '.tmp/heating-matter.webm';
const GRID = ['R', 'O', 'P', 'E', 'A', 'Qu', 'I', 'N', 'T', 'S', 'L', 'D', 'M', 'E', 'C', 'K'];
const ONLY = process.env.DEMOS ? new Set(process.env.DEMOS.split(',')) : null;

async function backup(prepare) {
  const { createMemoryStore, createRepo } = await import('@classroomstack/core');
  const { exportBackup } = await import('@classroomstack/core/backup');
  const store = createMemoryStore();
  await prepare(createRepo(store));
  return Buffer.from(await exportBackup(store));
}

// A window that records itself; `begin()` marks where the clip starts (after the setup), `finish()` saves it.
async function recorder(browser, name) {
  const raw = `.tmp/demo-raw-${name}`;
  rmSync(raw, { recursive: true, force: true });
  mkdirSync(raw, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: raw, size: { width: 1280, height: 720 } } });
  const opened = Date.now();
  const page = await context.newPage();
  let from = 0, poster = 0;
  return {
    page,
    begin() { from = (Date.now() - opened) / 1000; },
    still() { poster = (Date.now() - opened) / 1000; },
    async finish() {
      const to = (Date.now() - opened) / 1000;
      await context.close();
      const [file] = readdirSync(raw).filter((f) => f.endsWith('.webm'));
      mkdirSync(OUT, { recursive: true });
      const clip = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', from.toFixed(2), '-to', to.toFixed(2), '-i', `${raw}/${file}`,
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '27', '-preset', 'slow', '-movflags', '+faststart', '-an', `${OUT}/${name}.mp4`]);
      if (clip.status !== 0) throw new Error(String(clip.stderr));
      spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', (poster || from + 1).toFixed(2), '-i', `${raw}/${file}`, '-frames:v', '1',
        '-vf', 'scale=960:540', '-c:v', 'libwebp', '-quality', '80', `${OUT}/${name}.webp`]);
      rmSync(raw, { recursive: true, force: true });
    },
  };
}

async function restore(page, zip) {
  await page.goto(APP + '/?workspace&lang=en-CA');
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByLabel('Backup file', { exact: true }).setInputFiles({ name: 'demo.zip', mimeType: 'application/zip', buffer: zip });
  await page.getByText(/Added \d+ and updated \d+ items from the backup/).waitFor();
  await page.goto(APP + '/?workspace&lang=en-CA');
}
async function openAndPresent(page, title) {
  await page.locator('.deck-card').filter({ hasText: title }).first().click();
  await page.locator('.stack-tabs').waitFor();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await page.mouse.move(640, 700);
}
// a hand moving across the board: a few points a frame, so it looks drawn rather than jumped
async function stroke(page, points, pause = 12) {
  await page.mouse.move(...points[0]);
  await page.mouse.down();
  for (const p of points.slice(1)) { await page.mouse.move(...p, { steps: 2 }); await page.waitForTimeout(pause); }
  await page.mouse.up();
}
const circle = (cx, cy, r, n = 14) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)]);

test('site-demos', async () => {
  test.setTimeout(300_000);
  const browser = await chromium.launch({ executablePath: process.env.CS_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=gl-egl'] });

  // ---- a video beside the notes, filled in with the pen while it plays
  if (!ONLY || ONLY.has('science')) {
    if (!existsSync(MOVIE)) throw new Error('Make the video first: node tools/gen-matter-video.mjs');
    const zip = await backup(async (repo) => {
      const { stack, screen } = await repo.stacks.create({ title: 'Changing states' });
      const notes = await repo.files.add({ name: 'states-of-matter-notes.pdf', mime: 'application/pdf', bytes: new Uint8Array(readFileSync(NOTES)), folder: '/PDFs' });
      const movie = await repo.files.add({ name: 'heating-matter.webm', mime: 'video/webm', bytes: new Uint8Array(readFileSync(MOVIE)), folder: '/Videos' });
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'video', x: 24, y: 40, w: 880, h: 495, data: { fileId: movie.id, url: '' } });
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'text', x: 24, y: 560, w: 880, h: 300, data: { text: 'What happens to the particles as matter heats up?' } });
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'pdf', x: 932, y: 12, w: 648, h: 876, data: { fileId: notes.id } });
    });
    const r = await recorder(browser, 'science');
    const { page } = r;
    await restore(page, zip);
    await openAndPresent(page, 'Changing states');
    await page.locator('[data-widget-type="pdf"] canvas.page').waitFor();
    await page.waitForTimeout(1200);
    r.begin();
    await page.locator('[data-widget-type="video"] video').evaluate((v) => { v.muted = true; return v.play(); });
    await page.waitForTimeout(2600);
    await page.mouse.move(640, 600);
    await page.getByRole('button', { name: 'Draw', exact: true }).click();
    const sheet = await page.locator('[data-widget-type="pdf"] .page-box').boundingBox();
    const at = (fx, fy) => [sheet.x + sheet.width * fx, sheet.y + sheet.height * fy];
    // the highlighter along the first sentence, then the particles drawn in each box
    await page.getByRole('button', { name: 'Highlighter' }).click();
    await stroke(page, [at(0.12, 0.196), at(0.45, 0.196), at(0.8, 0.196)], 40);
    await page.getByRole('button', { name: 'Pen', exact: true }).click();
    await page.getByRole('button', { name: 'Pen colour blue' }).click();
    const box = (k) => ({ x: 0.115 + k * 0.29, y: 0.585 });
    // a solid: packed in rows
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) await stroke(page, circle(...at(box(0).x + 0.04 + col * 0.05, box(0).y + 0.135 - row * 0.042), 5.5, 10), 6);
    await page.waitForTimeout(500);
    // a liquid: close, but jumbled
    for (const [dx, dy] of [[0.03, 0.13], [0.08, 0.128], [0.13, 0.135], [0.18, 0.126], [0.05, 0.09], [0.1, 0.095], [0.155, 0.088], [0.075, 0.055]]) await stroke(page, circle(...at(box(1).x + dx, box(1).y + dy), 5.5, 10), 6);
    r.still();
    await page.waitForTimeout(500);
    // a gas: spread out
    for (const [dx, dy] of [[0.03, 0.03], [0.16, 0.05], [0.09, 0.09], [0.04, 0.14], [0.18, 0.13]]) await stroke(page, circle(...at(box(2).x + dx, box(2).y + dy), 5.5, 10), 6);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await page.waitForTimeout(2500);
    await r.finish();
  }

  // ---- a word game against the clock: swiped words, then time's up and a new class best
  if (!ONLY || ONLY.has('words')) {
    const zip = await backup(async (repo) => {
      const { stack, screen } = await repo.stacks.create({ title: 'Word hunt' });
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'letter-grid', x: 260, y: 40, w: 1080, h: 820, data: { letters: GRID, durationMs: 60000 } });
    });
    const r = await recorder(browser, 'words');
    const { page } = r;
    await page.clock.install();
    await restore(page, zip);
    await openAndPresent(page, 'Word hunt');
    const grid = page.locator('[data-widget-type="letter-grid"]');
    await grid.locator('.letters li').first().waitFor();
    await page.waitForTimeout(800);
    r.begin();
    await grid.getByRole('button', { name: 'Start 1-minute timer' }).click();
    const tiles = await grid.locator('.letters li').evaluateAll((els) => els.map((el) => { const b = el.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }));
    for (const word of [[0, 1, 2, 3], [1, 2, 3, 7], [2, 6, 7, 3], [9, 5, 6, 11], [10, 6, 9, 8], [0, 4, 8]]) {
      await stroke(page, word.map((i) => tiles[i]), 90);
      await page.waitForTimeout(700);
    }
    await page.clock.fastForward('00:58');
    await page.waitForTimeout(1500);
    r.still();
    await page.waitForTimeout(2600);
    await r.finish();
  }

  // ---- watering the class's tree: it rains, and the tree grows into its new size
  if (!ONLY || ONLY.has('tree')) {
    const zip = await backup(async (repo) => {
      const { stack, screen } = await repo.stacks.create({ title: 'Spelling, week 12' });
      const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
      const trees = [
        { id: 'w8', title: 'Spelling, week 8', planted: day(28), done: 22, seed: 4021 },
        { id: 'w9', title: 'Spelling, week 9', planted: day(21), done: 22, seed: 9187 },
        { id: 'w10', title: 'Spelling, week 10', planted: day(14), done: 22, seed: 2234 },
        { id: 'w11', title: 'Spelling, week 11', planted: day(7), done: 19, seed: 7751 },
        { id: 'w12', title: 'Spelling, week 12', planted: day(0), done: 11, seed: 6309 },
      ];
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'grow-tree', x: 300, y: 30, w: 1000, h: 840, data: { classSize: 22, trees, currentId: 'w12', view: 'tree' } });
    });
    const r = await recorder(browser, 'tree');
    const { page } = r;
    await restore(page, zip);
    await openAndPresent(page, 'Spelling, week 12');
    const tree = page.locator('[data-widget-type="grow-tree"]');
    await tree.locator('.gt-3d .forest.ready').waitFor({ timeout: 20000 });
    await page.waitForTimeout(1500);
    r.begin();
    for (let i = 0; i < 2; i++) {
      await tree.getByRole('button', { name: 'Water the tree' }).click();
      if (i === 0) { await page.waitForTimeout(2600); r.still(); await page.waitForTimeout(3700); } else await page.waitForTimeout(6000);
    }
    // the picture for the site's Grow a tree section: the tool on the board, as it is now
    const shot = await tree.screenshot();
    const png = '.tmp/grow-a-tree.png';
    (await import('node:fs')).writeFileSync(png, shot);
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=800:-2', '-c:v', 'libwebp', '-quality', '82', 'apps/site/public/grow-a-tree.webp']);
    await r.finish();
  }
  // ---- a map quiz for the class: the name picker chooses who answers, and they find the province on the board
  if (!ONLY || ONLY.has('map')) {
    const NAMES = ['Amara', 'Arjun', 'Ava', 'Eli', 'Ethan', 'Felix', 'Hana', 'Isla', 'Jasper', 'Kai', 'Leah', 'Liam', 'Mateo', 'Maya', 'Noah', 'Nora', 'Owen', 'Priya', 'Ruby', 'Sofia', 'Theo', 'Zoe'];
    const zip = await backup(async (repo) => {
      const cls = await repo.classes.create({ title: 'Division 3' });
      await repo.classLists.create({ classId: cls.id, title: 'Division 3', names: NAMES });
      const { stack, screen } = await repo.stacks.create({ title: 'Provinces and territories', classId: cls.id });
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'canada-map', x: 24, y: 24, w: 1000, h: 852, data: { mode: 'quiz', kind: 'names', target: 'BC', asked: [], right: 0 } });
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'name-picker', x: 1048, y: 24, w: 528, h: 560 });
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'text', x: 1048, y: 608, w: 528, h: 268, data: { text: 'Spin, then find it on the map!' } });
    });
    // the regions are drawn in this order (kit/data/maps/canada.js)
    const ORDER = ['British Columbia', 'Alberta', 'Saskatchewan', 'Manitoba', 'Ontario', 'Quebec', 'New Brunswick', 'Nova Scotia', 'Prince Edward Island', 'Newfoundland and Labrador', 'Yukon', 'Northwest Territories', 'Nunavut'];
    const r = await recorder(browser, 'map');
    const { page } = r;
    await restore(page, zip);
    await openAndPresent(page, 'Provinces and territories');
    const map = page.locator('[data-widget-type="canada-map"]');
    const picker = page.locator('[data-widget-type="name-picker"]');
    await map.locator('path.region').first().waitFor();
    await picker.getByRole('button', { name: 'Spin' }).waitFor();
    await page.waitForTimeout(900);
    r.begin();
    for (let round = 0; round < 2; round++) {
      await picker.getByRole('button', { name: 'Spin' }).click();
      await page.waitForTimeout(4700); // the wheel slows to a name
      const asked = (await map.getByText(/^Find: /).textContent()).replace('Find: ', '').trim();
      const region = map.locator('path.region').nth(ORDER.indexOf(asked));
      const box = await region.boundingBox();
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.55, { steps: 12 });
      await page.waitForTimeout(300);
      await region.click({ position: { x: box.width * 0.5, y: box.height * 0.55 } });
      if (round === 0) r.still();
      await page.waitForTimeout(1600);
    }
    await page.waitForTimeout(800);
    await r.finish();
  }
  await browser.close();
});
