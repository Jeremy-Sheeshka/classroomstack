// Refresh the public tool pictures from the running app: the site's (960 × 600) and the home page's (480 × 300).
import { test, expect } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { tools } from '../apps/site/src/site.js';
import { siteWebp, SITE_STYLE } from './webp.mjs';

const selected = process.env.TOOLS?.split(',');
test('site-tools', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 750 });
  for (const tool of tools.filter(t => !selected || selected.includes(t.type))) {
    await page.goto(`/?solo=${tool.type}`);
    const body = page.locator('.solo-widget .widget-body');
    await expect(body.locator(':scope > :not(.wl)').first()).toBeVisible();
    if (tool.type === 'random-number') {
      const draw = body.getByRole('button', { name: 'Pick a number' });
      for (let i = 0; i < 16; i++) await draw.click();
    }
    if (tool.type === 'participation') {
      for (const seat of [2, 4, 7]) await body.getByRole('button', { name: `Seat ${seat} shared`, exact: true }).click();
    }
    if (tool.type === 'grow-tree') {
      // a class of eight who have all finished: the tree in blossom
      await body.getByLabel('Class size').fill('8');
      await body.getByLabel('Class size').press('Tab');
      for (let i = 0; i < 8; i++) {
        await body.getByRole('button', { name: 'I’ve finished' }).click();
        await page.waitForTimeout(1300); // past the pause between taps
      }
    }
    if (tool.type === 'dice') await body.getByRole('button', { name: 'More dice' }).click();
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
