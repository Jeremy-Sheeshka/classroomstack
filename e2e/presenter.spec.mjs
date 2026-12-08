// Presenter view (W3-22): the board in a projector window that follows this one, shows widget
// changes as they happen, and can be blacked out. Also: two tabs stay in step.
import { test, expect } from '@playwright/test';
import { newStack, widget } from './helpers.mjs';

test('presenter view: the projector follows screens, mirrors widgets, and blacks out', async ({ page, context }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add Teaching clock', exact: true }).click();
  await expect(widget(page, 'teaching-clock')).toBeVisible();
  const [projector] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Presenter view' }).click()]);
  await projector.waitForLoadState();
  await expect(projector.locator('.stack-view.presenting')).toBeVisible();
  await expect(widget(projector, 'teaching-clock')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'On the projector' })).toBeVisible();
  // a widget added here appears there
  await page.getByRole('button', { name: 'Add Letter grid', exact: true }).click();
  await expect(widget(projector, 'letter-grid')).toBeVisible();
  // a new screen here: the projector follows to it
  await page.getByRole('button', { name: 'Add screen', exact: true }).click();
  await expect(widget(projector, 'teaching-clock')).toHaveCount(0);
  await page.locator('.stack-tab').first().click();
  await expect(widget(projector, 'teaching-clock')).toBeVisible();
  // black out and back
  await page.getByRole('button', { name: 'Black out' }).click();
  await expect(projector.locator('.blackout')).toBeVisible();
  await page.getByRole('button', { name: 'Show the board' }).click();
  await expect(projector.locator('.blackout')).toHaveCount(0);
  // the projector has no Exit button, only Full screen
  await expect(projector.getByRole('button', { name: 'Exit' })).toHaveCount(0);
  await expect(projector.getByRole('button', { name: 'Full screen' })).toBeVisible();
  await page.getByRole('button', { name: 'Close the projector window' }).click();
  await expect.poll(() => projector.isClosed()).toBe(true);
  await expect(page.getByRole('button', { name: 'Presenter view' })).toBeVisible();
});

test('two tabs of the app stay in step', async ({ page, context }) => {
  await newStack(page);
  const other = await context.newPage();
  await other.goto('/?workspace');
  await other.locator('.deck-card').first().click();
  await page.getByRole('button', { name: 'Add Teaching clock', exact: true }).click();
  await expect(widget(other, 'teaching-clock')).toBeVisible();
});
