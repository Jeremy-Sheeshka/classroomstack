// @scenario: busy-teacher scenarios with interaction budgets (progress.md, D08).
// Each counted action is one click, tap or key press a teacher would make. Since the classroom tool
// review (December 2026) they start where a teacher starts: the four tools on the home page, or a stack.
import { test, expect } from '@playwright/test';
import { newStack, settle, widget, teachingFolder, tinyPdf } from './helpers.mjs';

function counter() {
  let n = 0;
  return { tap: async (locator) => { n++; await locator.click(); }, key: async (page, k) => { n++; await page.keyboard.press(k); }, type: async (locator, text) => { n++; await locator.fill(text); }, get count() { return n; } };
}
const tool = (page, name) => page.getByRole('link', { name, exact: true });

test('@scenario S1 first visit: the first bingo number is called in at most 2 interactions', async ({ page }) => {
  await page.goto('/');
  const c = counter();
  await c.tap(tool(page, 'Random number'));
  await c.tap(widget(page, 'random-number').getByRole('button', { name: 'Pick a number' }));
  await expect(widget(page, 'random-number').locator('.called')).toHaveCount(1);
  expect(c.count).toBeLessThanOrEqual(2);
});

test('@scenario S2 next day: open the last stack and present in at most 2 interactions', async ({ page }) => {
  // the day before (not counted): a lesson with a clock on it
  await newStack(page);
  await page.getByRole('button', { name: 'Add Teaching clock', exact: true }).click();
  await expect(widget(page, 'teaching-clock')).toBeVisible();
  await settle(page);
  await page.goto('/'); // "the next day", at the home page
  const c = counter();
  await c.tap(page.getByRole('link', { name: 'Open my stacks' }));
  await c.tap(page.getByRole('region', { name: 'Continue where you left off' }).getByRole('button', { name: 'Present', exact: true }));
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await expect(widget(page, 'teaching-clock')).toBeVisible();
  expect(c.count).toBeLessThanOrEqual(2);
});

test('@scenario S3 telling time: a random time with the answer hidden in at most 2 interactions', async ({ page }) => {
  await page.goto('/');
  const c = counter();
  await c.tap(tool(page, 'Teaching clock'));
  const clock = widget(page, 'teaching-clock');
  await c.tap(clock.getByRole('button', { name: 'Random time', exact: true })); // a random time comes hidden
  await expect(clock.locator('.digital')).toHaveCount(0);
  await expect(clock.getByRole('button', { name: 'Show the time', exact: true })).toBeVisible();
  expect(c.count).toBeLessThanOrEqual(2);
});

test('@scenario S4 number talk: record a contribution in at most 2 interactions', async ({ page }) => {
  await page.goto('/');
  const c = counter();
  await c.tap(tool(page, 'Participation tracker'));
  const tracker = widget(page, 'participation');
  await c.tap(tracker.getByRole('button', { name: 'Seat 3 shared', exact: true }));
  await expect(tracker.locator('.pt-sum')).toHaveText(/^Contributions recorded for 1 of \d+$/);
  expect(c.count).toBeLessThanOrEqual(2);
});

test('@scenario S5 daily tasks: check off finished spelling work in at most 5 interactions', async ({ page }) => {
  await page.goto('/');
  const c = counter();
  await c.tap(tool(page, 'Participation tracker'));
  const tracker = widget(page, 'participation');
  await c.tap(tracker.getByRole('button', { name: 'Daily tasks', exact: true }));
  await c.type(tracker.getByRole('textbox', { name: 'Task name' }), 'Spelling');
  await c.tap(tracker.getByRole('button', { name: 'Add task', exact: true }));
  await c.tap(tracker.getByRole('checkbox', { name: 'Seat 3', exact: true }));
  await expect(tracker.getByRole('status')).toHaveText(/^Work checked for 1 of \d+$/);
  expect(c.count).toBeLessThanOrEqual(5);
});

test('@scenario S6 find a PDF in the Teaching folder and show it in at most 4 interactions', async ({ page }) => {
  await teachingFolder(page, [['Math/Unit 3 - Fractions.pdf', tinyPdf()]]);
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('button', { name: 'Link a folder' }).click(); // done once, on the first day
  await expect(page.locator('.lib').getByRole('button', { name: /Teaching 6/ })).toBeVisible();
  await page.getByRole('button', { name: 'My stacks', exact: true }).click();
  const c = counter();
  await c.tap(page.getByRole('button', { name: 'Library', exact: true }));
  await c.type(page.locator('.lib').getByRole('searchbox', { name: 'Search files' }), 'fractions');
  await c.tap(page.locator('.lib').getByRole('button', { name: 'Show on screen: Unit 3 - Fractions.pdf' }));
  await expect(widget(page, 'pdf').locator('canvas.page')).toBeVisible();
  expect(c.count).toBeLessThanOrEqual(4);
});

test('@scenario S7 present a stack with the keyboard only', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add Teaching clock', exact: true }).click();
  await page.getByRole('button', { name: 'Add screen', exact: true }).click();
  await page.getByRole('button', { name: 'Add Letter grid', exact: true }).click();
  await page.locator('.stack-tab').first().click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await expect(widget(page, 'teaching-clock')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(widget(page, 'letter-grid')).toBeVisible();
  await expect(widget(page, 'teaching-clock')).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await expect(widget(page, 'teaching-clock')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.stack-view.presenting')).toHaveCount(0);
});

test('@scenario S8 word game: letters up and a three-minute round started in at most 2 interactions', async ({ page }) => {
  await page.goto('/');
  const c = counter();
  await c.tap(tool(page, 'Letter grid'));
  const grid = widget(page, 'letter-grid');
  await expect(grid.locator('.letters li')).toHaveCount(16);
  await c.tap(grid.getByRole('button', { name: 'Start 3-minute timer', exact: true }));
  await expect(grid.getByRole('button', { name: 'Pause timer', exact: true })).toBeVisible();
  expect(c.count).toBeLessThanOrEqual(2);
});
