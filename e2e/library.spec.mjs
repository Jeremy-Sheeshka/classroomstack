// The Library: link a Teaching folder (the test stands in an in-browser folder for the native
// picker), browse and filter it, show a PDF on a screen, add files, and choose files from widgets.
import { test, expect } from '@playwright/test';
import { newStack, widget, settle, PNG, teachingFolder } from './helpers.mjs';

test('a file from an empty second screen returns there, including through Recent files', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add screen' }).click();
  const second = page.getByRole('button', { name: 'Screen 2', exact: true });
  await expect(second).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Library', exact: true }).press('Enter');
  await expect(page.locator('.library-view .tc-sub')).toHaveText('Choose a file to show on “Screen 2” in “Untitled stack”.');
  const originalSize = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator('.library-view').evaluate((view) => view.scrollWidth - view.clientWidth)).toBeLessThanOrEqual(1);
  await page.setViewportSize(originalSize);
  await page.getByLabel('Add files').setInputFiles({ name: 'Bridge-fold.png', mimeType: 'image/png', buffer: Buffer.from(PNG) });
  await page.getByRole('button', { name: 'Show on screen: Bridge-fold.png' }).press('Enter');
  await expect(second).toHaveAttribute('aria-current', 'page');
  await expect(widget(page, 'image').locator('img')).toBeVisible();
  const change = widget(page, 'image').getByRole('button', { name: 'Change', exact: true });
  await expect(change).toBeVisible();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(widget(page, 'image').locator('img')).toBeVisible();
  await expect(change).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(change).toBeVisible();
  const first = page.getByRole('button', { name: 'Screen 1', exact: true });
  await first.press('Enter');
  await expect(widget(page, 'image')).toHaveCount(0);
  await second.press('Enter');
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('button', { name: 'Bridge-fold.png', exact: true }).press('Enter');
  await expect(second).toHaveAttribute('aria-current', 'page');
  await expect(widget(page, 'image')).toHaveCount(2);
});

test('link a folder, browse it, and show a PDF on a screen', async ({ page }) => {
  await teachingFolder(page);
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('button', { name: 'Link a folder' }).click();
  const lib = page.locator('.lib');
  await expect(lib.getByRole('button', { name: /Teaching 5/ })).toBeVisible(); // .DS_Store is skipped
  await lib.getByRole('button', { name: /Teaching 5/ }).click();
  await expect(lib.locator('.card.folder', { hasText: 'Pictures' })).toBeVisible();
  await lib.locator('.card.folder', { hasText: 'Pictures' }).click();
  await expect(lib.locator('.card[data-file="Lighthouse.png"] img')).toBeVisible();
  await lib.getByRole('button', { name: 'Up one folder' }).click();
  await lib.getByRole('searchbox', { name: 'Search files' }).fill('sight');
  await expect(lib.locator('.card[data-file]')).toHaveCount(1);
  await lib.getByRole('searchbox', { name: 'Search files' }).fill('');
  await lib.getByRole('button', { name: 'PDFs', exact: true }).click();
  await lib.getByRole('button', { name: 'Show on screen: Welcome.pdf' }).click();
  await expect(widget(page, 'pdf').locator('canvas.page')).toBeVisible();
  await expect(widget(page, 'pdf')).toContainText('Page 1 of 1');
});

test('a word list becomes flashcards, and a shortcut becomes a link', async ({ page }) => {
  await teachingFolder(page);
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('button', { name: 'Link a folder' }).click();
  const lib = page.locator('.lib');
  await lib.getByRole('searchbox', { name: 'Search files' }).fill('sight');
  await lib.getByRole('button', { name: 'Show on screen: Sight words.txt' }).click();
  await expect(widget(page, 'flashcards').locator('.flip-card')).toHaveAttribute('aria-label', /^the\./);
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.locator('.lib').getByRole('searchbox', { name: 'Search files' }).fill('blog');
  await page.locator('.lib').getByRole('button', { name: 'Show on screen: Class blog.url' }).click();
  await expect(widget(page, 'link')).toContainText('example.org');
});

test('widgets choose files from the Library or straight from the computer', async ({ page }) => {
  await teachingFolder(page);
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('button', { name: 'Link a folder' }).click();
  await expect(page.locator('.lib').getByRole('button', { name: /Teaching 5/ })).toBeVisible();
  await newStack(page);
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Image', exact: true }).click();
  await widget(page, 'image').getByRole('button', { name: 'Choose a picture' }).click();
  const picker = page.getByRole('dialog', { name: 'Choose a picture' });
  await expect(picker.locator('.card[data-file]')).toHaveCount(1); // only pictures are offered
  await picker.getByRole('button', { name: 'Choose: Lighthouse.png' }).click();
  await expect(widget(page, 'image').locator('img[src^="blob:"]')).toBeVisible();
  // the music widget, from this computer
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Music', exact: true }).click();
  await widget(page, 'music').getByRole('button', { name: 'Choose music or a sound' }).click();
  await page.getByRole('dialog', { name: 'Choose music or a sound' }).getByLabel('From this computer').setInputFiles({ name: 'Clean-up song.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from([0, 0, 0, 0]) });
  await expect(widget(page, 'music')).toContainText('Clean-up song');
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(widget(page, 'image').locator('img[src^="blob:"]')).toBeVisible();
  await expect(widget(page, 'music')).toContainText('Clean-up song');
});

test('files added into Classroom Stack, a slideshow of a folder, and favourites', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByLabel('Add files').setInputFiles([
    { name: 'One.png', mimeType: 'image/png', buffer: Buffer.from(PNG) },
    { name: 'Two.png', mimeType: 'image/png', buffer: Buffer.from(PNG) },
  ]);
  const lib = page.locator('.lib');
  await expect(lib.locator('.card[data-file]')).toHaveCount(2);
  await lib.getByRole('button', { name: 'Favourite: Two.png' }).click();
  await lib.getByRole('button', { name: /Favourites/ }).click();
  await expect(lib.locator('.card[data-file]')).toHaveCount(1);
  await newStack(page);
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Slideshow', exact: true }).click();
  await widget(page, 'gallery').getByRole('button', { name: 'Choose a picture' }).click();
  await page.getByRole('dialog', { name: 'Choose a picture' }).getByRole('button', { name: 'Choose: One.png' }).click();
  await expect(widget(page, 'gallery')).toContainText('1 of 2');
});

test('after the browser forgets permission, one tap on Reconnect brings the folder back', async ({ page }) => {
  // Stand in for a browser that asks again on each visit: permission lasts until the page reloads.
  await page.addInitScript(() => {
    FileSystemHandle.prototype.queryPermission = async () => (sessionStorage.getItem('granted') ? 'granted' : 'prompt');
    FileSystemHandle.prototype.requestPermission = async () => { sessionStorage.setItem('granted', '1'); return 'granted'; };
    sessionStorage.setItem('granted', '1');
  });
  await teachingFolder(page);
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('button', { name: 'Link a folder' }).click();
  await page.locator('.lib').getByRole('searchbox', { name: 'Search files' }).fill('lighthouse');
  await page.locator('.lib').getByRole('button', { name: 'Show on screen: Lighthouse.png' }).click();
  await expect(widget(page, 'image').locator('img[src^="blob:"]')).toBeVisible();
  await settle(page);
  // a new visit: the browser hasn't been asked yet
  await page.addInitScript(() => sessionStorage.removeItem('granted'));
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(widget(page, 'image')).toContainText('Reconnect your folder to show this file');
  await widget(page, 'image').getByRole('button', { name: 'Reconnect' }).click();
  await expect(widget(page, 'image').locator('img[src^="blob:"]')).toBeVisible();
});

test('automatic backups go into the chosen folder once a day, newest 7 kept', async ({ page }) => {
  test.setTimeout(90_000); // nine days of visits
  await page.addInitScript(() => {
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Backups', { create: true });
  });
  const zips = () => page.evaluate(async () => {
    const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Backups', { create: true });
    const names = [];
    for await (const e of d.values()) names.push(e.name);
    return names.sort();
  });
  await page.clock.setFixedTime(new Date(2026, 9, 1, 9, 0));
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Choose a folder' }).click();
  await expect(page.getByText('Backing up to "Backups" once a day.')).toBeVisible();
  await expect.poll(zips).toEqual(['classroom-stack-backup-2026-10-01.zip']);
  for (let day = 2; day <= 9; day++) {
    await page.clock.setFixedTime(new Date(2026, 9, day, 9, 0));
    await page.reload();
    await expect.poll(zips, { timeout: 10000 }).toContain(`classroom-stack-backup-2026-10-0${day}.zip`);
  }
  expect(await zips()).toEqual([3, 4, 5, 6, 7, 8, 9].map((d) => `classroom-stack-backup-2026-10-0${d}.zip`));
});

test('a picture from the computer becomes the screen background', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Background', exact: true }).click();
  await widget(page, 'background').getByRole('button', { name: 'Choose a picture' }).click();
  await page.getByRole('dialog', { name: 'Choose a picture' }).getByLabel('From this computer').setInputFiles({ name: 'Mountains.png', mimeType: 'image/png', buffer: Buffer.from(PNG) });
  await expect(page.locator('.board').first()).toHaveAttribute('style', /background-image: url\("blob:/);
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(page.locator('.board').first()).toHaveAttribute('style', /background-image: url\("blob:/);
});
