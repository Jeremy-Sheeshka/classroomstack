// @offline: after the first visit, Classroom Stack opens and works with no network (D11).
import { test, expect } from '@playwright/test';
import { widget } from './helpers.mjs';

test('@offline opens and works with no network after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  // wait until the offline copy is installed, then reload so it's in charge of the page
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(widget(page, 'timer')).toBeVisible();
  await page.getByRole('button', { name: 'Add Dice', exact: true }).click();
  await expect(widget(page, 'dice')).toBeVisible();
  await context.setOffline(false);
});
