// Screenshots for the marketing site (npm run shots -- site site-math), saved straight into apps/site/public/shots/.
// Starter templates only, so there are no names in them; the clock is pinned to a school morning so the
// timetable's "Now" lands on Morning meeting.
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const OUT = 'apps/site/public/shots';
mkdirSync(OUT, { recursive: true });
const MORNING = new Date('2026-10-14T08:47:00');

async function start(page, template, time = MORNING) {
  await page.clock.setFixedTime(time);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await page.addStyleTag({ content: '.toast-host, .toasts { display: none !important; }' });
  if (template) {
    await page.getByRole('button', { name: template }).click();
    await expect(page.locator('.widget').first()).toBeVisible();
  }
}
const save = async (page, name) => {
  await page.mouse.move(1, 1);
  await page.waitForTimeout(700); // fonts, transitions
  await page.screenshot({ path: `${OUT}/${name}.png` });
};

test('site', async ({ page }) => {
  await start(page, /Morning meeting/);
  await save(page, 'stack');

  await page.getByRole('button', { name: 'All tools' }).click();
  await save(page, 'all-tools');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.getByRole('button', { name: 'Templates' }).click();
  await save(page, 'templates');
});

test('site-math', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'New stack' }).first().click();
  for (const type of ['fraction-strips', 'hundreds-chart']) {
    await page.getByRole('button', { name: 'All tools' }).click();
    await page.getByRole('dialog', { name: 'All tools' }).locator(`button[data-tool-type="${type}"]`).first().click();
    await expect(page.locator(`.widget[data-widget-type="${type}"]`)).toBeVisible();
  }
  // A lesson in progress: 1/2 = 2/4 = 4/8 shaded, and counting by fours on the chart.
  const strips = page.locator('.widget[data-widget-type="fraction-strips"] button.piece');
  for (const [n, count] of [[2, 1], [4, 2], [8, 4]]) {
    for (let i = 1; i <= count; i++) await strips.and(page.locator(`[aria-label="1/${n} piece ${i} of ${n}"]`)).click();
  }
  const chart = page.locator('.widget[data-widget-type="hundreds-chart"] button.cell');
  for (let n = 4; n <= 100; n += 4) await chart.nth(n - 1).click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await save(page, 'math');
});

// Routines (npm run shots -- site-routines): two minutes before recess, the tidy-up routine running over
// the morning stack all by itself (its message, countdown and music).
test('site-routines', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await start(page, /Morning meeting/, new Date('2026-10-14T10:13:00'));
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.getByRole('button', { name: 'New class' }).first().click();
  await page.getByRole('button', { name: 'My class' }).first().click();
  const make = page.getByRole('button', { name: 'Make a class' });
  await expect(make.or(page.getByRole('tab', { name: 'Routines' }))).toBeVisible(); // whichever shows first: no race
  if (await make.isVisible()) await make.click();
  await page.getByRole('tab', { name: 'Routines' }).click();
  await page.getByRole('button', { name: 'Tidy-up before a break' }).first().click();
  await page.getByRole('button', { name: 'Save routine' }).click();
  await page.locator('.card').filter({ hasText: 'Tidy-up before a break' }).getByRole('button', { name: /Try it now/ }).click();
  await page.getByRole('button', { name: 'My stacks' }).first().click();
  await page.locator('.deck-card').first().click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  await save(page, 'routines');
});
