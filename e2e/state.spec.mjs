// Widgets keep what you did to them after a reload (regression: lists in saved data broke widgets).
import { test, expect } from '@playwright/test';
import { addSaved, openSavedWidgetStack, widget, drag, settle } from './helpers.mjs';

async function reopen(page) {
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
}

test('scoreboard, dice, groups and drawing all survive a reload', async ({ page }, testInfo) => {
  // saved tools from an earlier release: their state still survives a reload
  await openSavedWidgetStack(page);
  await addSaved(page, 'Scoreboard');
  await widget(page, 'scoreboard').getByRole('button', { name: 'Give a point to Team 1' }).click();
  await widget(page, 'scoreboard').getByRole('button', { name: 'Give a point to Team 1' }).click();
  await addSaved(page, 'Dice');
  await widget(page, 'dice').getByRole('button', { name: 'More dice' }).click();
  await addSaved(page, 'Drawing pad');
  const pad = widget(page, 'draw').locator('canvas');
  const b = await pad.boundingBox();
  await drag(page, testInfo, { x: b.x + 20, y: b.y + 20 }, { x: b.x + b.width - 30, y: b.y + b.height - 30 });
  await expect(widget(page, 'draw').getByRole('button', { name: 'Undo' })).toBeEnabled();

  await reopen(page);
  await expect(widget(page, 'scoreboard').getByRole('button', { name: /Team 1: 2 points/ })).toBeVisible();
  await expect(widget(page, 'dice').locator('.die')).toHaveCount(2);
  await expect(widget(page, 'draw').getByRole('button', { name: 'Undo' })).toBeEnabled();
});

test('a template with lists in its data renders after a reload', async ({ page }) => {
  test.skip(true, 'Starter templates left the app with the December 2026 tool review; templates-all.spec checks that saved ones still open.');
  await page.goto('/?workspace');
  await page.getByRole('button', { name: 'Templates' }).click();
  await page.locator('.tc-card', { hasText: 'Feelings check-in' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Use template' }).click();
  await expect(widget(page, 'journal')).toContainText('smile');
  await reopen(page);
  await expect(widget(page, 'journal')).toContainText('smile');
  const empty = await page.locator('.widget .widget-body').evaluateAll((els) => els.filter((e) => e.children.length === 0).length);
  expect(empty).toBe(0);
});

test('the site\'s "Try it" link opens a new stack with that tool', async ({ page }) => {
  await page.goto('/apple-touch-icon.png');
  await page.goto('/?add=fraction-strips');
  await expect(widget(page, 'fraction-strips')).toBeVisible();
  await expect(page.locator('.stack-tabs')).toBeVisible();
  expect([...new URL(page.url()).searchParams.keys()]).toEqual(['workspace']); // the link is gone from the address
  await page.goBack();
  await expect(page).toHaveURL(/\/apple-touch-icon\.png$/);
  await page.goForward();
  await expect(widget(page, 'fraction-strips')).toBeVisible();
  // an unknown tool does nothing
  await page.goto('/?add=not-a-tool');
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await expect(page.locator('.deck-card')).toHaveCount(1);
});
