// The first Classroom Stack's data folder comes over through Settings (W4-01, W4-02), with made-up data:
// stacks and widgets, saved widgets, and the owner's own wallpapers and stickers, ready to use.
import { test, expect } from '@playwright/test';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { widget, settle, PNG } from './helpers.mjs';

const T = '2026-08-21T10:00:00.000Z';
function oldDataFolder() {
  const dir = join(mkdtempSync(join(tmpdir(), 'cs-old-')), 'data-local');
  const put = (rel, body) => { mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), body); };
  put('decks.json', JSON.stringify({ d1: { id: 'd1', title: 'Monday morning', created: T, updated: T } }));
  put('stacks.json', JSON.stringify({ s1: { id: 's1', title: 'Welcome', stackDeckId: 'd1', order: 0, created: T, updated: T } }));
  put('widgets.json', JSON.stringify({ w1: { id: 'w1', type: 'WIDGET_TEXT_V1', stackId: 's1', stackDeckId: 'd1', x: 40, y: 40, width: 520, height: 200, z: 1, text: 'Good morning, Div 3!' } }));
  put('widget-library.json', JSON.stringify([{ id: 'lib1', type: 'WIDGET_TIMER_V1', title: 'Tidy-up timer', width: 320, height: 240, intervals: [{ title: 'Tidy up', milliseconds: 120000 }] }]));
  put('wallpapers/sunset-glow.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#FFD9C9"/></svg>');
  put('stickers/gold-star.png', Buffer.from(PNG));
  put('media/chime.wav', Buffer.from([82, 73, 70, 70, 0, 0, 0, 0]));
  put('sessions.json', '{}');
  return dir;
}

test('the old data folder comes over, and its wallpapers, stickers and saved widgets are ready to use', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await page.getByLabel('Old Classroom Stack data folder').setInputFiles(oldDataFolder());
  const report = page.locator('.legacy-report');
  await expect(report).toContainText('stacks: 1');
  await expect(report).toContainText('saved tools: 1');
  await expect(report).toContainText('files (pictures, wallpapers, PDFs, sounds): 3');

  // the stack, as it was
  await page.getByRole('button', { name: 'My stacks' }).first().click();
  await page.locator('.deck-card', { hasText: 'Monday morning' }).click();
  await expect(widget(page, 'text').getByRole('textbox')).toHaveValue('Good morning, Div 3!');

  // the saved widget is in All tools, under Saved tools
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Tidy-up timer', exact: true }).click();
  await expect(widget(page, 'timer')).toContainText('Tidy up');

  // the wallpaper, built in and as a picture in Backgrounds
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Background', exact: true }).click();
  await widget(page, 'background').getByRole('radio', { name: 'Sunset glow' }).click();
  await expect(widget(page, 'background').getByRole('radio', { name: 'Sunset glow' })).toHaveAttribute('aria-checked', 'true');
  await widget(page, 'background').getByRole('button', { name: 'Choose a picture' }).click();
  await expect(page.getByRole('dialog', { name: 'Choose a picture' }).getByRole('button', { name: 'Choose: sunset-glow.svg' })).toBeVisible();
  await page.keyboard.press('Escape');

  // the sticker: a picture of the teacher's own
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Sticker', exact: true }).click();
  await widget(page, 'sticker').getByRole('button', { name: 'Change sticker' }).click();
  await widget(page, 'sticker').getByRole('button', { name: 'Use a picture of your own' }).click();
  await page.getByRole('dialog', { name: 'Choose a picture' }).getByRole('button', { name: 'Choose: gold-star.png' }).click();
  await expect(widget(page, 'sticker').locator('img.pic')).toBeVisible();
  await settle(page);
});
