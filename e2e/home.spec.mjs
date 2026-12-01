// A17 tips and A12 the back-up reminder on the home page, and the preferences in Settings.
import { test, expect } from '@playwright/test';
import { newStack, settle, widget } from './helpers.mjs';

const tip = (page) => page.getByRole('complementary', { name: 'Tip' });
const nudge = (page) => page.getByRole('region', { name: 'Back up your stacks' });

test('a tip shows on the home page; Hide tips keeps it hidden, and Settings brings it back', async ({ page }) => {
  await page.goto('/');
  await expect(tip(page)).toBeVisible();
  const first = await tip(page).locator('.tip-text').textContent();
  await tip(page).getByRole('button', { name: 'Next tip' }).click();
  await expect(tip(page).locator('.tip-text')).not.toHaveText(first);
  await tip(page).getByRole('button', { name: 'Hide tips' }).click();
  await expect(tip(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Tips on the home page').check();
  await page.getByRole('button', { name: 'My stacks' }).click();
  await expect(tip(page)).toBeVisible();
});

test('asks for a backup once there is work a few days old; Back up now downloads one', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-01T16:00:00Z'));
  await newStack(page);
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await expect(nudge(page)).toHaveCount(0); // brand new work: no nagging yet

  await page.clock.setFixedTime(new Date('2026-10-04T16:00:00Z'));
  await page.reload();
  await expect(nudge(page)).toBeVisible();
  await expect(nudge(page)).toContainText("You haven't made a backup yet");
  const download = page.waitForEvent('download');
  await nudge(page).getByRole('button', { name: 'Back up now' }).click();
  expect((await download).suggestedFilename()).toMatch(/^classroom-stack-backup-.*\.zip$/);
  await expect(nudge(page)).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2026-10-12T16:00:00Z'));
  await page.reload();
  await expect(nudge(page)).toContainText('Last backup 8 days ago');
});

test('Not now snoozes the reminder for a week', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-01T16:00:00Z'));
  await newStack(page);
  await page.clock.setFixedTime(new Date('2026-10-05T16:00:00Z'));
  await page.goto('/');
  await nudge(page).getByRole('button', { name: 'Not now' }).click();
  await expect(nudge(page)).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-10-10T16:00:00Z'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await expect(nudge(page)).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-10-13T16:00:00Z'));
  await page.reload();
  await expect(nudge(page)).toBeVisible();
});

test('preferences: a 24-hour clock and sounds off are remembered', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 9, 14, 15, 30)); // 3:30 in the afternoon, local time
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Clock').selectOption('24h');
  await page.getByLabel('Sounds').uncheck();
  await settle(page); // both saved (they used to overwrite each other: packages/core/test/concurrent.test.ts)
  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByLabel('Clock')).toHaveValue('24h');
  await expect(page.getByLabel('Sounds')).not.toBeChecked();
  await newStack(page);
  await page.locator('.dock').getByTitle('Clock').click();
  await expect(widget(page, 'clock')).toContainText('15:30');
  await expect(widget(page, 'clock')).not.toContainText('PM');
});

test('the side panel lists classes and their stacks, and makes new ones', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  const panel = page.locator('.subnav');
  await expect(panel.getByRole('button', { name: /Morning meeting/ })).toBeVisible();
  await panel.getByRole('button', { name: 'New class' }).click();
  await panel.getByPlaceholder('Class name...').fill('Div 9');
  await panel.getByPlaceholder('Class name...').press('Enter');
  await expect(panel.getByRole('button', { name: /Div 9/ })).toBeVisible();
});

// W5-08: each address keeps its own work in the browser (the laptop copy at http://localhost:4173, and
// app.classroomstack.com, are two). A backup made at one restores at the other: here, the preview server
// and the test server, two addresses serving the same app.
test('a backup made at one address restores at another', async ({ page, browser }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(page.locator('.widget').first()).toBeVisible();
  await settle(page);
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await expect(page.getByText(/Moving to another computer, or to Classroom Stack at another address/)).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a backup' }).click();
  const file = await (await download).path();

  const other = await (await browser.newContext({ baseURL: 'http://127.0.0.1:4174' })).newPage();
  try {
    other.on('dialog', (d) => d.accept());
    await other.goto('/');
    await expect(other.locator('.deck-card')).toHaveCount(0); // nothing here yet: its own browser storage
    await other.getByRole('button', { name: 'Settings' }).first().click();
    const chooser = other.waitForEvent('filechooser');
    await other.getByRole('button', { name: 'Restore a backup' }).click();
    await (await chooser).setFiles(file);
    await expect(other.getByText(/Restored \d+ items from the backup/)).toBeVisible();
    await other.getByRole('button', { name: 'My stacks' }).first().click();
    await expect(other.locator('.deck-card').filter({ hasText: 'Morning meeting' })).toBeVisible();
  } finally {
    await other.context().close();
  }
});
