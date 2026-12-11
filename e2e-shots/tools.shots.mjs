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
import { wordsOnGrid } from '../apps/web/src/kit/data/letterGrid.js';
import englishWords from '../apps/web/src/kit/data/letterGridWords/en.js';

const selected = process.env.TOOLS?.split(',');
// what a Math Champion question works out to: "7 + 5 = ?", "9 − 4 = ?"
function worked(text) {
  const sum = text.replace(' = ?', '');
  if (sum.includes('−')) { const [a, b] = sum.split(' − ').map(Number); return a - b; }
  return sum.split(' + ').map(Number).reduce((x, y) => x + y, 0);
}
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
  for (const tool of tools.filter(t => !selected || selected.includes(t.type))) {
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
      // the words the class found: a few longer words of the tool's list on this grid, then the planted everyday ones
      const word = body.getByRole('textbox', { name: 'A word the class found' });
      const listed = wordsOnGrid(await body.locator('.letters li').allTextContents(), new Set(englishWords.split(' ')));
      const planted = ['LEAF', 'FROG', 'NEST', 'RAIN', 'FISH', 'MINT', 'SAND', 'ROPE', 'WIND', 'CAMP', 'BARK', 'TIDE'].filter((w) => listed.includes(w));
      const longer = listed.filter((w) => w.length >= 4 && !planted.includes(w));
      for (const w of [...longer.filter((_, i) => i % Math.ceil(longer.length / 7) === 0), ...planted]) { // from across the alphabet
        await word.fill(w);
        await word.press('Enter');
      }
      await expect(body.locator('.found li').first()).toBeVisible();
      await word.blur();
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
    if (tool.type === 'stations') {
      await addClass(page, body);
      await body.getByRole('button', { name: 'Make groups' }).click();
    }
    if (tool.type === 'math-champion') {
      // a game under way: Player 2 won the first round and is the champion
      await body.getByRole('button', { name: 'Start the game' }).click();
      await body.locator('.mc-ans').first().waitFor({ timeout: 8000 });
      const answer = worked(await body.locator('.mc-question').textContent());
      await body.locator('.mc-zone.p1 .mc-ans', { hasText: new RegExp('^' + answer + '$') }).click();
      const ready = body.getByRole('button', { name: 'Tap when ready' });
      await ready.first().waitFor({ timeout: 8000 });
      while (await ready.count()) await ready.first().click(); // a tapped one says Ready! instead
      await expect(body.locator('.mc-q')).toHaveText('Question 2', { timeout: 8000 });
      await page.waitForTimeout(300);
    }
    if (tool.type === 'problem-generator') await body.getByRole('button', { name: 'A set for the class' }).click();
    if (tool.type === 'tic-tac-toe') for (const i of [4, 0, 2, 6, 3]) await body.locator('.cell').nth(i).click();
    if (tool.type === 'connect-four') for (const n of [4, 4, 3, 3, 5, 6, 4]) await body.getByLabel('Drop in column ' + n, { exact: true }).click();
    if (tool.type === 'dots-boxes') {
      const lines = body.getByRole('button', { name: /^Draw a line from dot/ });
      for (const i of [0, 1, 5, 6, 2, 12, 13, 17]) await lines.nth(i).click();
    }
    if (tool.type === 'money') {
      const add = body.getByRole('button', { name: /^Add / });
      for (const i of [5, 4, 4, 3, 2, 2, 1]) await add.nth(i).click(); // $5, two toonies, a loonie, two quarters, a dime
    }
    if (tool.type === 'calculator') for (const k of ['1', '2', '5', '×', '4', '=']) await body.locator('.key', { hasText: new RegExp('^' + k + '$') }).click();
    if (tool.type === 'geoboard') {
      for (const [x, y] of [[1, 1], [4, 1], [4, 3], [1, 4], [1, 1]]) await body.getByRole('button', { name: `Peg ${x}, ${y}`, exact: true }).click();
      await body.getByRole('button', { name: 'Show area and perimeter' }).click();
    }
    if (tool.type === 'pattern-blocks') {
      // a few shapes dragged out onto the mat, each in its own place
      const add = body.getByRole('button', { name: /^Add a / });
      const mat = await body.locator('svg.mat').boundingBox();
      for (const [i, x, y] of [[0, 0.3, 0.32], [1, 0.52, 0.22], [2, 0.7, 0.36], [3, 0.46, 0.5], [4, 0.62, 0.6], [1, 0.3, 0.62]]) {
        const from = await add.nth(i).boundingBox();
        await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(mat.x + x * mat.width, mat.y + y * mat.height, { steps: 10 });
        await page.mouse.up();
      }
    }
    if (tool.type === 'coordinate-grid') {
      const point = body.getByRole('textbox', { name: 'Type a point' });
      for (const at of ['2, 2', '5, 8', '8, 2']) { await point.fill(at); await point.press('Enter'); }
      await body.getByLabel('Join the points').check();
    }
    if (tool.type === 'word-builder') for (const ch of ['f', 'r', 'o', 'g']) await body.getByRole('button', { name: 'Add ' + ch, exact: true }).click();
    if (tool.type === 'draw') {
      // 3 groups of 4, drawn the way a class would
      const pad = await body.locator('canvas.pad').boundingBox();
      const stroke = async (points) => {
        await page.mouse.move(pad.x + points[0][0] * pad.width, pad.y + points[0][1] * pad.height);
        await page.mouse.down();
        for (const [x, y] of points.slice(1)) await page.mouse.move(pad.x + x * pad.width, pad.y + y * pad.height, { steps: 6 });
        await page.mouse.up();
      };
      for (const cx of [0.22, 0.5, 0.78]) {
        const ring = [...Array(25).keys()].map((i) => [cx + 0.11 * Math.cos((i / 24) * 2 * Math.PI), 0.45 + 0.24 * Math.sin((i / 24) * 2 * Math.PI)]);
        await stroke(ring);
        for (const [dx, dy] of [[-0.04, -0.08], [0.04, -0.08], [-0.04, 0.08], [0.04, 0.08]]) await stroke([[cx + dx, 0.45 + dy], [cx + dx + 0.004, 0.45 + dy + 0.006]]);
      }
    }
    if (tool.type === 'pixel-art') {
      // a heart
      const grid = await body.locator('canvas.grid').boundingBox();
      const HEART = ['..XX...XX..', '.XXXX.XXXX.', 'XXXXXXXXXXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....'];
      await body.getByRole('button', { name: 'Colour #DF2F4A', exact: true }).click();
      const cell = grid.width / 16;
      for (const [r, row] of HEART.entries()) for (const [c, ch] of [...row].entries()) {
        if (ch === 'X') await page.mouse.click(grid.x + (c + 2.5) * cell, grid.y + (r + 3.5) * cell);
      }
    }
    if (tool.type === 'link') {
      await body.getByRole('textbox', { name: 'Link to a website' }).fill(CLASS_PAGE_URL);
      await body.getByRole('button', { name: 'Show' }).click();
    }
    if (tool.type === 'lock') await body.locator('button.lock').click();
    await page.addStyleTag({ content: SITE_STYLE });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => document.activeElement?.blur?.()); // no typing outline
    await page.mouse.move(1, 1);
    await page.waitForTimeout(200);
    await save(page, tool);
  }
});
