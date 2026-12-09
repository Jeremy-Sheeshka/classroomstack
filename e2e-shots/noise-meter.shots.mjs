// The noise meter's picture for the site (part of npm run shots -- site-tools): it listens to Chromium's
// stand-in microphone (a test beep; playwright.config.mjs starts Chromium with it), on the real clock,
// so the picture shows a reading and a few seconds of its graph.
import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { tools } from '../apps/site/src/site.js';
import { siteWebp, SITE_STYLE } from './webp.mjs';

const ONLY = process.env.TOOLS ? new Set(process.env.TOOLS.split(',')) : null;
test.use({ permissions: ['microphone'] });

test('noise meter site-tools', async ({ page }) => {
  test.skip(!tools.some(tool => tool.type === 'noise-meter') || (!!ONLY && !ONLY.has('noise-meter')), 'Only generate pictures for tools in the public directory.');
  await page.setViewportSize({ width: 1200, height: 750 });
  await page.goto('/?solo=noise-meter');
  const w = page.locator('.solo-widget[data-widget-type="noise-meter"]');
  await w.getByRole('button', { name: 'Start listening' }).click();
  await page.addStyleTag({ content: SITE_STYLE });
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(1, 1);
  await page.waitForTimeout(12_000); // a stretch of graph
  writeFileSync('apps/site/public/tools/noise-meter.webp', await siteWebp(page));
  writeFileSync('apps/web/public/tools/noise-meter.webp', await siteWebp(page, { width: 480, height: 300, quality: 0.78 }));
});
