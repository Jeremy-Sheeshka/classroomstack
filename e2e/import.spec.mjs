import { test, expect } from '@playwright/test';
import { zipSync, strToU8 } from 'fflate';
import { newStack, widget } from './helpers.mjs';

const T = '2026-08-21T10:00:00.000Z';
function oldBackup() {
  const j = (o) => strToU8(JSON.stringify(o));
  return Buffer.from(zipSync({
    'data/folders.json': j({ f1: { id: 'f1', title: 'Div 9', color: '#00C875', order: 0, created: T, updated: T, trashed: null } }),
    'data/decks.json': j({ d1: { id: 'd1', title: 'Science lab', folderId: 'f1', created: T, updated: T, trashed: null } }),
    'data/stacks.json': j({ s1: { id: 's1', title: 'Safety first', stackDeckId: 'd1', order: 0, created: T, updated: T, trashed: null } }),
    'data/widgets.json': j({
      w1: { id: 'w1', type: 'WIDGET_TIMER_V1', stackId: 's1', stackDeckId: 'd1', x: 40, y: 40, width: 300, height: 220, z: 1, trashed: null, intervals: [{ title: 'Clean-up', milliseconds: 120000 }] },
      w2: { id: 'w2', type: 'WIDGET_STICKER_V1', stackId: 's1', stackDeckId: 'd1', x: 0, y: 0, width: 100, height: 100, z: 2, trashed: null, stickerId: 'x' },
    }),
    'data/materials.json': j({}),
  }));
}

test('bring in data from the old Classroom Stack', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Old Classroom Stack backup file').setInputFiles({ name: 'old-backup.zip', mimeType: 'application/zip', buffer: oldBackup() });
  await expect(page.getByRole('status').filter({ hasText: 'Brought in' })).toContainText('stacks: 1');
  await expect(page.getByRole('status').filter({ hasText: 'Left out' })).toContainText('captured stickers: 1');
  await page.getByRole('button', { name: 'My stacks' }).click();
  await page.locator('.deck-card', { hasText: 'Science lab' }).click();
  await expect(widget(page, 'timer')).toContainText('Clean-up');
});

test('add a picture from the computer to an image widget', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Image', exact: true }).click();
  // a 1x1 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await widget(page, 'image').getByRole('button', { name: 'Choose a picture' }).click();
  await page.getByRole('dialog', { name: 'Choose a picture' }).getByLabel('From this computer').setInputFiles({ name: 'dot.png', mimeType: 'image/png', buffer: png });
  await expect(widget(page, 'image').locator('img')).toHaveAttribute('src', /^blob:/);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(widget(page, 'image').locator('img')).toHaveAttribute('src', /^blob:/);
});
