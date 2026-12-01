import { test, expect } from '@playwright/test';
import { newStack, widget, drag } from './helpers.mjs';

test('add a timer, move it, and it stays put after a reload', async ({ page }, testInfo) => {
  await newStack(page);
  await page.locator('.dock').getByTitle('Timer').click();
  const timer = widget(page, 'timer');
  await expect(timer).toBeVisible();

  const box = await timer.boundingBox();
  // grab the widget near its top edge (the body may hold buttons)
  const from = { x: box.x + box.width / 2, y: box.y + 8 };
  await drag(page, testInfo, from, { x: from.x + 160, y: from.y + 90 });
  await expect.poll(async () => (await timer.boundingBox()).x).toBeGreaterThan(box.x + 100);
  const moved = await timer.evaluate((el) => ({ left: el.style.left, top: el.style.top }));

  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(widget(page, 'timer')).toBeVisible();
  expect(await widget(page, 'timer').evaluate((el) => ({ left: el.style.left, top: el.style.top }))).toEqual(moved);
});

test('delete a widget and bring it back with Undo', async ({ page }) => {
  await newStack(page);
  await page.locator('.dock').getByTitle('Dice').click();
  await expect(widget(page, 'dice')).toBeVisible();
  await widget(page, 'dice').hover();
  await page.getByRole('button', { name: 'Delete Dice' }).click();
  await expect(widget(page, 'dice')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(widget(page, 'dice')).toBeVisible();
});

test('screens: add one, switch between them, and widgets stay on their own screen', async ({ page }) => {
  await newStack(page);
  await page.locator('.dock').getByTitle('Clock').click();
  await expect(widget(page, 'clock')).toBeVisible();
  await page.getByRole('button', { name: 'Add screen', exact: true }).click();
  await expect(page.locator('.stack-tab')).toHaveCount(3); // two screens + the add button
  await expect(widget(page, 'clock')).toHaveCount(0);
  await page.locator('.stack-tab').first().click();
  await expect(widget(page, 'clock')).toBeVisible();
});

test('delete a stack, then restore it from Recently deleted', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Stack options' }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Delete stack' }).click();
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await expect(page.locator('.deck-card')).toHaveCount(0);
  await page.getByRole('button', { name: 'Recently deleted' }).click();
  await page.getByRole('dialog', { name: 'Recently deleted' }).getByRole('button', { name: 'Restore' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('.deck-card')).toHaveCount(1);
});

test('save a stack as a template and start a new stack from it', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add Dice', exact: true }).click();
  await page.getByRole('button', { name: 'Stack options' }).click();
  page.once('dialog', (d) => d.accept('Dice day'));
  await page.getByRole('button', { name: 'Save as template' }).click();
  await expect(page.getByText('Saved "Dice day" to your templates')).toBeVisible();
  await page.getByRole('button', { name: 'Templates' }).click();
  await page.locator('.tc-card', { hasText: 'Dice day' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Use template' }).click();
  await expect(widget(page, 'dice')).toBeVisible();
});

test('changing a widget in Settings shows straight away', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add Timer', exact: true }).click();
  await widget(page, 'timer').hover();
  await page.getByRole('button', { name: 'Settings for Timer' }).click();
  await page.getByRole('dialog', { name: 'Tool settings' }).getByLabel('Label').fill('Clean-up time');
  await page.getByRole('dialog', { name: 'Tool settings' }).getByRole('button', { name: 'Save' }).click();
  await expect(widget(page, 'timer')).toContainText('Clean-up time');
});

test('Lock freezes the screen, stays locked after a reload, and unlocks', async ({ page }, testInfo) => {
  await newStack(page);
  await page.locator('.dock').getByTitle('Timer').click();
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Lock screen', exact: true }).click();
  await widget(page, 'lock').getByRole('button', { name: 'Tap to lock the screen' }).click();
  await expect(widget(page, 'lock').locator('button[aria-pressed]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.dock')).toHaveCount(0);

  const timer = widget(page, 'timer');
  const box = await timer.boundingBox();
  const from = { x: box.x + box.width / 2, y: box.y + 8 };
  await drag(page, testInfo, from, { x: from.x + 160, y: from.y + 90 });
  expect((await timer.boundingBox()).x).toBeCloseTo(box.x, 0);
  await timer.getByRole('button', { name: 'Start' }).click({ force: true }); // lands on the lock cover
  await expect(timer.getByRole('button', { name: 'Start' })).toBeVisible();

  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(widget(page, 'lock').locator('button[aria-pressed]')).toHaveAttribute('aria-pressed', 'true');
  await widget(page, 'lock').getByRole('button', { name: /Tap to unlock/ }).click();
  await expect(page.locator('.dock')).toBeVisible();
  await drag(page, testInfo, from, { x: from.x + 160, y: from.y + 90 });
  await expect.poll(async () => (await widget(page, 'timer').boundingBox()).x).toBeGreaterThan(box.x + 100);
});
