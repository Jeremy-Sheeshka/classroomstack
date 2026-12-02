// Widgets keep what you did to them after a reload (regression: lists in saved data broke widgets).
import { test, expect } from '@playwright/test';
import { newStack, widget, drag, settle } from './helpers.mjs';

async function reopen(page) {
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
}

test('scoreboard, dice, groups and drawing all survive a reload', async ({ page }, testInfo) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add Scoreboard', exact: true }).click();
  await widget(page, 'scoreboard').getByRole('button', { name: 'Give a point to Team 1' }).click();
  await widget(page, 'scoreboard').getByRole('button', { name: 'Give a point to Team 1' }).click();
  await page.getByRole('button', { name: 'Add Dice', exact: true }).click();
  await widget(page, 'dice').getByRole('button', { name: 'More dice' }).click();
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Draw', exact: true }).click();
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
  await page.goto('/');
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
  expect(new URL(page.url()).search).toBe('');
  await page.goBack();
  await expect(page).toHaveURL(/\/apple-touch-icon\.png$/);
  await page.goForward();
  await expect(widget(page, 'fraction-strips')).toBeVisible();
  // an unknown tool does nothing
  await page.goto('/?add=not-a-tool');
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await expect(page.locator('.deck-card')).toHaveCount(1);
});
