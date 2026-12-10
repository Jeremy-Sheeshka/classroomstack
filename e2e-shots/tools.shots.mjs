// Refresh the public tool pictures from the running app: the site's (960 × 600) and the app's home page's (480 × 300).
//   npm run shots -- site-tools                  every tool
//   TOOLS=grow-tree,poster npm run shots -- site-tools    only those
// The Video tool's picture needs our own clip: node tools/gen-matter-video.mjs
import { test, expect } from '@playwright/test';
import { existsSync, writeFileSync } from 'node:fs';
import { tools } from '../apps/site/src/site.js';
import { siteWebp, SITE_STYLE } from './webp.mjs';
import { backup, restore } from './seed.mjs';
import { CLASS_PAGE, CLASS_PAGE_URL, COLOURING_SHEET } from './examples.mjs';
import { allWays } from '../apps/web/src/kit/data/numberGrid.js';

const selected = process.env.TOOLS?.split(',');
// a made-up class for the tools that use the class list
const CLASS = ['Ava', 'Ben', 'Chloé', 'Dev', 'Eli', 'Farah', 'Gus', 'Hana', 'Isla', 'Jonah', 'Kai', 'Leah', 'Mateo', 'Nora', 'Owen', 'Priya'];
async function addClass(page, body) {
  const add = body.getByRole('button', { name: 'Add students' });
  if (!(await add.isVisible())) return;
  await add.click();
  await page.getByLabel('Student names, one per line').fill(CLASS.join('\n'));
  await page.getByRole('button', { name: 'Save students' }).click();
}
const MOVIE = '.tmp/heating-matter.webm';
/** A drawing (SVG) as a PNG file, for a tool that takes a picture. */
async function drawing(page, svg, width, height) {
  const tab = await page.context().newPage();
  await tab.setViewportSize({ width, height });
  await tab.setContent('<body style="margin:0">' + svg + '</body>');
  const png = await tab.screenshot({ clip: { x: 0, y: 0, width, height } });
  await tab.close();
  return png;
}
/** Grow a tree partway through a class, with the trees of earlier weeks behind it, on the board. */
async function growTree(page) {
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const trees = [[8, 28, 22, 4021], [9, 21, 22, 9187], [10, 14, 22, 2234], [11, 7, 19, 7751], [12, 0, 17, 6309]]
    .map(([week, ago, done, seed]) => ({ id: 'w' + week, title: 'Spelling, week ' + week, planted: day(ago), done, seed }));
  await restore(page, await backup(async (repo) => {
    const { stack, screen } = await repo.stacks.create({ title: 'Spelling' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'grow-tree', x: 400, y: 200, w: 800, h: 500, data: { classSize: 22, trees, currentId: 'w12', view: 'tree' } });
  }));
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.locator('.deck-card').first().click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  const tree = page.locator('[data-widget-type="grow-tree"]');
  await tree.locator('.gt-3d .forest.ready').waitFor({ timeout: 20_000 });
  await page.mouse.move(1, 1);
  await page.waitForTimeout(6000); // the presenting buttons fade, and the trees finish drawing
  const box = await tree.boundingBox();
  return { clip: { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.width * 5 / 8) } };
}

/** The picture, at the site's size and at the app's. */
async function save(page, tool, shot = {}) {
  writeFileSync(`apps/site/public/tools/${tool.type}.webp`, await siteWebp(page, shot));
  writeFileSync(`apps/web/public/tools/${tool.type}.webp`, await siteWebp(page, { ...shot, width: 480, height: 300, quality: 0.78 }));
}

// A tool about as big as it sits on the board, so its words can be read at the size the pictures are shown.
test.use({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 2 });

test('site-tools', async ({ page }) => {
  // the noise meter's picture has its own test (it listens to a stand-in microphone)
  for (const tool of tools.filter(t => t.type !== 'noise-meter' && (!selected || selected.includes(t.type)))) {
    // (the ones with rows of buttons over a picture or a list get a little more room)
    const roomy = ['group-maker', 'canada-map', 'world-map'].includes(tool.type);
    await page.setViewportSize(roomy ? { width: 1040, height: 650 } : { width: 800, height: 500 });
    if (tool.type === 'grow-tree') { await save(page, tool, await growTree(page)); continue; }
    await page.goto(`/?solo=${tool.type}`);
    const body = page.locator('.solo-widget .widget-body');
    await expect(body.locator(':scope > :not(.wl)').first()).toBeVisible();
    if (tool.type === 'random-number') {
      const draw = body.getByRole('button', { name: 'Pick a number' });
      for (let i = 0; i < 16; i++) await draw.click();
    }
    if (tool.type === 'participation') {
      // the done list, with a made-up class: a list for spelling, four students finished
      await body.getByRole('button', { name: 'Class list', exact: true }).click();
      await page.waitForTimeout(400);
      await addClass(page, body); // unless the name picker has already made it
      await body.getByRole('textbox', { name: 'List name' }).fill('Finished spelling');
      await body.getByRole('button', { name: 'Start list' }).click();
      for (const name of ['Ben', 'Eli', 'Hana', 'Owen']) await body.getByRole('button', { name, exact: true }).click();
    }
    if (tool.type === 'letter-grid') {
      // the words the class found: each planted everyday word that's on this grid
      const word = body.getByRole('textbox', { name: 'A word the class found' });
      for (const w of ['leaf', 'frog', 'nest', 'rain', 'fish', 'mint', 'sand', 'rope', 'wind', 'camp', 'bark', 'tide']) {
        await word.fill(w);
        await word.press('Enter');
      }
      await expect(body.locator('.found li').first()).toBeVisible();
      await word.fill('a'); // a word that wasn't on the grid stays to be corrected: clear it and its message
      await word.fill('');
      await page.waitForTimeout(2400); // the last word's tiles go back to plain
    }
    if (tool.type === 'video') {
      // our own short video, playing
      if (!existsSync(MOVIE)) throw new Error('Make the video first: node tools/gen-matter-video.mjs');
      await body.getByRole('button', { name: 'or choose a video file' }).click();
      await page.getByRole('dialog').locator('input[type=file]').setInputFiles(MOVIE);
      const movie = body.locator('video');
      await movie.evaluate(async (v) => { v.muted = true; v.currentTime = 6; await v.play().catch(() => {}); });
      await page.mouse.move(1, 1);
      await page.waitForTimeout(4500); // the player's own buttons fade while it plays
    }
    if (tool.type === 'embed') {
      // a made-up class's own page
      await page.route('https://ourclass.example/**', (route) => route.fulfill({ contentType: 'text/html', body: CLASS_PAGE }));
      await body.getByLabel('Show a website, slides or a doc').fill(CLASS_PAGE_URL);
      await body.getByRole('button', { name: 'Show' }).click();
      await page.frameLocator('iframe').getByRole('heading', { name: 'Salmon in our classroom' }).waitFor();
    }
    if (tool.type === 'poster') {
      // a sheet to colour in, across six pages
      await body.getByRole('button', { name: 'Choose a picture' }).click();
      await page.getByRole('dialog').locator('input[type=file]').setInputFiles({ name: 'Salmon.png', mimeType: 'image/png', buffer: await drawing(page, COLOURING_SHEET, 1600, 1200) });
      await body.locator('svg.grid image').waitFor();
      await page.waitForTimeout(600);
    }
    if (tool.type === 'dice') await body.getByRole('button', { name: 'More dice' }).click();
    if (tool.type === 'name-picker') {
      await addClass(page, body);
      await body.getByRole('button', { name: 'Spin' }).click();
      await page.waitForTimeout(4800); // the wheel slows to a stop
    }
    if (tool.type === 'group-maker') {
      await addClass(page, body);
      await body.getByRole('button', { name: /^(Make groups|New groups)$/ }).click();
      await page.waitForTimeout(600);
    }
    if (tool.type === 'word-guess') {
      // a word under way: a few letters found and the snowman started
      await body.getByRole('button', { name: 'Type a secret word' }).click();
      await body.getByLabel('Secret word (hidden as you type)').fill('caribou');
      await body.getByRole('button', { name: 'Start' }).click();
      for (const ch of 'AEOZQ') await body.getByRole('button', { name: 'Guess ' + ch }).click();
      await page.waitForTimeout(700);
    }
    if (tool.type === 'scoreboard') {
      for (let i = 0; i < 3; i++) await body.getByRole('button', { name: 'Give a point to Team 1' }).click();
      for (let i = 0; i < 5; i++) await body.getByRole('button', { name: 'Give a point to Team 2' }).click();
    }
    if (tool.type === 'hundreds-chart') await body.getByLabel('Count by').selectOption('5');
    if (tool.type === 'number-grid') {
      // a few ways to make 10 on the list, the simplest kinds first, as a class would find them
      const numbers = (await body.locator('.numbers li').allTextContents()).map(Number);
      const ways = allWays(numbers, 10, 3).sort((a, b) => a.tiles.length - b.tiles.length || /[÷−]/.test(a.text) - /[÷−]/.test(b.text));
      const typed = body.getByRole('textbox', { name: 'The numbers in a way the class found, in order' });
      for (const way of ways.slice(0, 4)) { await typed.fill(way.tiles.map((i) => numbers[i]).join(' ')); await typed.press('Enter'); }
      await typed.blur();
      await page.waitForTimeout(2400); // the last way's tiles go back to plain
    }
    if (tool.type === 'text') await body.getByLabel('Text').fill('Which garden has more room to plant?');
    if (tool.type === 'base-ten') {
      // 234: two hundreds, three tens and four ones on the mat
      for (const [kind, n] of [[1, 2], [2, 3], [3, 4]]) for (let i = 0; i < n; i++) await body.locator('.tray-item').nth(kind).click();
    }
    if (tool.type === 'number-line') {
      // a jump of five, from 2 to 7
      await body.locator('g.mark').nth(2).click();
      await body.locator('g.mark').nth(7).click();
    }
    await page.addStyleTag({ content: SITE_STYLE });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => document.activeElement?.blur?.()); // no typing outline
    await page.mouse.move(1, 1);
    await page.waitForTimeout(200);
    await save(page, tool);
  }
});
