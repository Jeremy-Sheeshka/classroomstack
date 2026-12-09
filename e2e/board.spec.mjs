// The board's own tools, from the dock: the pen (its ink stays on the PDF page it was drawn on), and a
// link pasted into Add resource (a YouTube link plays as a video; any other website shows inside the screen).
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { restoreWorkspaceBackup, settle, widget } from './helpers.mjs';

const handout = fileURLToPath(new URL('../docs/examples/two-gardens.pdf', import.meta.url));

async function openStack(page) {
  await restoreWorkspaceBackup(page, async (repo) => { await repo.stacks.create({ title: 'Science notes' }); });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card').filter({ hasText: 'Science notes' }).first().click();
  await expect(page.locator('.dock')).toBeVisible();
}
async function stroke(page, [x1, y1], [x2, y2]) {
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(x1 + ((x2 - x1) * i) / 10, y1 + ((y2 - y1) * i) / 10);
  await page.mouse.up();
}

test('the pen writes on a PDF page: the ink saves with the page, and Undo and Clear take ink back', async ({ page }) => {
  await openStack(page);
  await page.getByRole('button', { name: 'Add resource' }).click();
  await page.getByRole('dialog').locator('input[type=file]').setInputFiles(handout);
  const pdf = widget(page, 'pdf');
  await expect(pdf.locator('canvas.page')).toBeVisible();

  await page.getByRole('button', { name: 'Draw', exact: true }).click();
  const bar = page.getByRole('toolbar', { name: 'Pen tools' });
  await expect(bar).toBeVisible();
  await expect(page.locator('.dock')).toHaveCount(0); // the pen's tools take the dock's place
  const sheet = await pdf.locator('.page-box').boundingBox();
  const at = (fx, fy) => [sheet.x + sheet.width * fx, sheet.y + sheet.height * fy];
  await stroke(page, at(0.2, 0.3), at(0.8, 0.32));
  await expect(pdf.locator('svg.ink path')).toHaveCount(1);
  // the highlighter, also on the page
  await bar.getByRole('button', { name: 'Highlighter' }).click();
  await stroke(page, at(0.15, 0.5), at(0.85, 0.5));
  await expect(pdf.locator('svg.ink path')).toHaveCount(2);
  await expect(pdf.locator('svg.ink path').nth(1)).toHaveAttribute('stroke-opacity', /^0\.3/);
  // and on the board itself, away from the page
  const board = await page.locator('.board').boundingBox();
  await bar.getByRole('button', { name: 'Pen', exact: true }).click();
  await stroke(page, [board.x + board.width - 160, board.y + 60], [board.x + board.width - 60, board.y + 140]);
  await expect(pdf.locator('svg.ink path')).toHaveCount(2);
  // Undo takes back the newest ink first, wherever it is
  await bar.getByRole('button', { name: 'Undo' }).click();
  await expect(pdf.locator('svg.ink path')).toHaveCount(2);
  await page.keyboard.press('Control+z');
  await expect(pdf.locator('svg.ink path')).toHaveCount(1);
  // the eraser takes a stroke it touches
  await bar.getByRole('button', { name: 'Eraser' }).click();
  await stroke(page, at(0.5, 0.2), at(0.5, 0.4));
  await expect(pdf.locator('svg.ink path')).toHaveCount(0);
  await bar.getByRole('button', { name: 'Undo' }).click();
  await expect(pdf.locator('svg.ink path')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(bar).toHaveCount(0);
  await expect(page.locator('.dock')).toBeVisible();

  // the page's ink is there next time
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').filter({ hasText: 'Science notes' }).first().click();
  await expect(widget(page, 'pdf').locator('svg.ink path')).toHaveCount(1);
  // Clear takes the ink off the screen, and Undo brings it back
  await page.getByRole('button', { name: 'Draw', exact: true }).click();
  await bar.getByRole('button', { name: 'Clear' }).click();
  await expect(widget(page, 'pdf').locator('svg.ink path')).toHaveCount(0);
  await bar.getByRole('button', { name: 'Undo' }).click();
  await expect(widget(page, 'pdf').locator('svg.ink path')).toHaveCount(1);
  await bar.getByRole('button', { name: 'Done' }).click();
  // the PDF's own button clears its page, after asking
  page.once('dialog', (d) => d.accept());
  await widget(page, 'pdf').getByRole('button', { name: 'Clear the ink on this page' }).click();
  await expect(widget(page, 'pdf').locator('svg.ink path')).toHaveCount(0);
});

test('Add resource takes a pasted link: a YouTube link plays as a video, and a website shows inside the screen', async ({ page }) => {
  await openStack(page);
  await page.getByRole('button', { name: 'Add resource' }).click();
  await page.getByLabel('Or paste a link:').fill('https://youtu.be/abcdefghijk');
  await page.getByRole('button', { name: 'Show it' }).click();
  await expect(widget(page, 'video').locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/abcdefghijk/);

  await page.getByRole('button', { name: 'Add resource' }).click();
  await page.getByLabel('Or paste a link:').fill('not a web address');
  await page.getByRole('button', { name: 'Show it' }).click();
  await expect(page.getByRole('alert')).toContainText('doesn’t look like a web address');
  await page.getByLabel('Or paste a link:').fill('example.org/science');
  await page.getByRole('button', { name: 'Show it' }).click();
  const site = widget(page, 'embed');
  await expect(site.locator('iframe')).toHaveAttribute('src', 'https://example.org/science');
  await expect(site.getByRole('link', { name: /New tab/ })).toHaveAttribute('href', 'https://example.org/science');
  // presenting, the website and the video have their whole widgets: their buttons are for the desk
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(site.locator('.bar')).toHaveCount(0);
  await expect(widget(page, 'video').getByRole('button', { name: 'Change video' })).toHaveCount(0);
});

test('a file dropped on the board shows where it lands, and a link pasted on the board plays as a video', async ({ page }) => {
  await openStack(page);
  const bytes = (await readFile(handout)).toString('base64');
  const files = await page.evaluateHandle((b64) => {
    const data = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([data], 'two-gardens.pdf', { type: 'application/pdf' }));
    return dt;
  }, bytes);
  const canvas = page.locator('.stack-canvas');
  const box = await canvas.boundingBox();
  const spot = { clientX: box.x + box.width * 0.72, clientY: box.y + box.height * 0.5 };
  await canvas.dispatchEvent('dragover', { dataTransfer: files, ...spot });
  await expect(page.locator('.drop-hint')).toBeVisible();
  await canvas.dispatchEvent('drop', { dataTransfer: files, ...spot });
  await expect(page.locator('.drop-hint')).toHaveCount(0);
  const pdf = widget(page, 'pdf');
  await expect(pdf.locator('canvas.page')).toBeVisible();
  const placed = await pdf.boundingBox();
  expect(placed.x + placed.width / 2).toBeGreaterThan(box.x + box.width * 0.5); // on the right, where it was dropped
  // a link pasted on the board (not into a box)
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData('text/plain', 'https://youtu.be/abcdefghijk');
    window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt }));
  });
  await expect(widget(page, 'video').locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/abcdefghijk/);
});

test('presenting, the buttons stay off a video (it keeps the mouse to itself, so they could never come back there)', async ({ page }) => {
  await restoreWorkspaceBackup(page, async (repo) => {
    const { stack, screen } = await repo.stacks.create({ title: 'Every corner taken' });
    // a small video in one corner, bigger tools in the other three: by area alone, the video's corner is the clearest
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'video', x: 0, y: 0, w: 320, h: 180, data: { url: 'https://youtu.be/abcdefghijk' } });
    for (const [x, y] of [[1080, 0], [0, 560], [1080, 560]]) {
      await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'text', x, y, w: 520, h: 340, data: { text: 'Corner' } });
    }
  });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card').filter({ hasText: 'Every corner taken' }).first().click();
  await expect(widget(page, 'video').locator('iframe')).toBeVisible();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  const apart = async () => {
    const bar = await page.locator('.present-bar').boundingBox();
    const video = await widget(page, 'video').boundingBox();
    return bar.x >= video.x + video.width || bar.x + bar.width <= video.x || bar.y >= video.y + video.height || bar.y + bar.height <= video.y;
  };
  await expect.poll(apart).toBe(true);
});
