// @offline: after the first visit, Classroom Stack opens and works with no network (D11).
import { test, expect } from '@playwright/test';
import { widget } from './helpers.mjs';

test('@offline opens and works with no network after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Classroom tools' })).toBeVisible();
  // wait until the offline copy is installed, then reload so it's in charge of the page
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Classroom tools' })).toBeVisible();
  await page.getByRole('link', { name: 'Random number', exact: true }).click();
  await widget(page, 'random-number').getByRole('button', { name: 'Pick a number' }).click();
  await expect(widget(page, 'random-number').locator('.called')).toHaveCount(1);
  await page.getByRole('link', { name: /All classroom tools/ }).click();
  await page.getByRole('link', { name: 'Letter grid', exact: true }).click();
  await expect(widget(page, 'letter-grid').locator('.letters li')).toHaveCount(16);
  await context.setOffline(false);
});
