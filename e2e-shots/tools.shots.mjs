// Refresh the public tool pictures from the running app: the site's (960 × 600) and the home page's (480 × 300).
import { test, expect } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { tools } from '../apps/site/src/site.js';
import { siteWebp, SITE_STYLE } from './webp.mjs';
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
test('site-tools', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 750 });
  // the noise meter's picture has its own test (it listens to a stand-in microphone)
  for (const tool of tools.filter(t => t.type !== 'noise-meter' && (!selected || selected.includes(t.type)))) {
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
      await body.getByRole('button', { name: 'Add students' }).click();
      await page.getByLabel('Student names, one per line').fill(['Ava', 'Ben', 'Chloé', 'Dev', 'Eli', 'Farah', 'Gus', 'Hana', 'Isla', 'Jonah', 'Kai', 'Leah', 'Mateo', 'Nora', 'Owen', 'Priya'].join('\n'));
      await page.getByRole('button', { name: 'Save students' }).click();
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
    if (tool.type === 'grow-tree') {
      // a class of eight who have all finished: the tree in blossom
      await body.getByLabel('Class size').fill('8');
      await body.getByLabel('Class size').press('Tab');
      for (let i = 0; i < 8; i++) {
        await body.getByRole('button', { name: 'Water the tree' }).click();
        await page.waitForTimeout(6200); // past the rest between taps
      }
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
    await page.mouse.move(1, 1);
    const picture = await siteWebp(page);
    writeFileSync(`apps/site/public/tools/${tool.type}.webp`, picture);
    writeFileSync(`apps/web/public/tools/${tool.type}.webp`, await siteWebp(page, { width: 480, height: 300, quality: 0.78 }));
  }
});
