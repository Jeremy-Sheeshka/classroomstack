// A16 Quick find (Ctrl/Cmd+K): one box to add a tool, jump to anything you've made, or do a common task.
import { test, expect } from '@playwright/test';
import { newStack, widget } from './helpers.mjs';

const finder = (page) => page.getByRole('dialog', { name: 'Quick find' });

test('Ctrl+K adds a tool to the screen you are on', async ({ page }) => {
  await newStack(page);
  await page.keyboard.press('Control+k');
  await expect(finder(page)).toBeVisible();
  await page.keyboard.type('stopw');
  await page.keyboard.press('Enter');
  await expect(widget(page, 'stopwatch')).toBeVisible();
  await expect(finder(page)).toHaveCount(0);
});

test('finds words on a screen in another stack and jumps straight to it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(widget(page, 'timer').first()).toBeVisible();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();

  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Find' }).fill('outer space');
  const first = finder(page).getByRole('option').first();
  await expect(first).toContainText('Question of the day');
  await page.keyboard.press('Enter');
  await expect(page.locator('.stack-tab.active')).toContainText('Question of the day');
  await expect(page.locator('.widget.selected')).toHaveCount(1);
});

test('arrow keys move through results, Esc closes, and actions run', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox', { name: 'Find' });
  await input.fill('settings');
  await expect(finder(page).getByRole('option', { selected: true })).toContainText('Settings');
  await page.keyboard.press('Escape');
  await expect(finder(page)).toHaveCount(0);

  await page.getByRole('button', { name: /Find anything/ }).click();
  await input.fill('new stack');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await expect(finder(page).getByRole('option', { selected: true })).toContainText('New stack');
  await page.keyboard.press('Enter');
  await expect(page.locator('.stack-tabs')).toBeVisible();
});

test('nothing typed yet: recent stacks and handy actions are ready', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(widget(page, 'timer').first()).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(finder(page).getByRole('group', { name: 'Add a tool' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.keyboard.press('Control+k');
  await expect(finder(page).getByRole('group', { name: 'Recent stacks' }).getByRole('option').first()).toContainText('Morning meeting');
});
