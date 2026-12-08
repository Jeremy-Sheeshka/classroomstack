import { test, expect } from '@playwright/test';
import { openPaperBridge, tinyPdf, widget } from './helpers.mjs';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });

async function openInquiry(page) {
  await openPaperBridge(page);
  await button(page, 'Revisit our idea').press('Enter');
  await expect(button(page, 'Revisit our idea')).toHaveAttribute('aria-current', 'page');
}

test('Back returns to the filtered handout and Forward reopens the edited lesson exactly once', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.text().includes('[classroomstack] unexpected error')) errors.push(message.text()); });
  await page.goto('/apple-touch-icon.png'); // a real document before the app in both browsers
  await openInquiry(page);
  await button(page, 'Library').click();
  const fileName = 'Fold trial sheet.pdf';
  await page.getByLabel('Add files').setInputFiles({ name: fileName, mimeType: 'application/pdf', buffer: Buffer.from(tinyPdf()) });
  const search = page.getByRole('searchbox', { name: 'Search files' });
  await search.fill('Fold trial');
  await button(page, 'PDFs').click();
  await button(page, 'Favourite: ' + fileName).click();
  const favourites = page.getByRole('button', { name: /★ Favourites/ });
  await favourites.click();
  const file = button(page, 'Show on screen: ' + fileName);
  await file.press('Enter');
  await expect(widget(page, 'pdf').locator('canvas.page')).toBeVisible();
  const explanation = page.getByRole('textbox', { name: 'Our revised idea' });
  await explanation.fill('The wider fold supported the counter.');
  await page.goBack(); // no blur or explicit save
  await expect(search).toHaveValue('Fold trial');
  await expect(button(page, 'PDFs')).toHaveAttribute('aria-pressed', 'true');
  await expect(favourites).toHaveAttribute('aria-pressed', 'true');
  await expect(file).toBeFocused();
  const stored = await page.evaluate(() => JSON.stringify(history.state) + location.href);
  expect(stored).not.toMatch(/Fold trial|Paper bridge|Revisit our idea/);
  await page.goForward();
  await expect(button(page, 'Revisit our idea')).toHaveAttribute('aria-current', 'page');
  await expect(explanation).toHaveValue('The wider fold supported the counter.');
  await expect(widget(page, 'pdf')).toHaveCount(1);
  await page.goBack();
  await expect(file).toBeFocused();
  await page.goBack();
  await expect(button(page, 'Revisit our idea')).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(heading(page, 'My stacks')).toBeVisible();
  // before it, the steps that restored the lesson from a backup (Settings): Back passes them on the way out
  for (let i = 0; i < 4 && !/\/apple-touch-icon\.png$/.test(page.url()); i++) await page.goBack();
  await expect(page).toHaveURL(/\/apple-touch-icon\.png$/);
  expect(errors).toEqual([]);
});

test('each Library visit remembers its own search and teaching screen across two lessons', async ({ page }) => {
  await openInquiry(page);
  const library = button(page, 'Library');
  const settings = button(page, 'Settings').first();
  const search = page.getByRole('searchbox', { name: 'Search files' });
  await library.click();
  await search.fill('bridge folds');
  await page.getByLabel('Add files').setInputFiles({ name: 'Bridge folds.pdf', mimeType: 'application/pdf', buffer: Buffer.from(tinyPdf()) });
  await button(page, 'My stacks').first().click();
  await button(page, 'New stack').first().click();
  await expect(button(page, 'Screen 1')).toHaveAttribute('aria-current', 'page');
  await library.click();
  await expect(search).toHaveValue('');
  await expect(page.locator('.library-view .tc-sub')).toContainText('Untitled stack');
  await search.fill('shadows');
  await settings.click();
  await page.goBack();
  await expect(search).toHaveValue('shadows');
  await page.evaluate(() => history.go(-3)); // Library to a different Library entry
  await expect(search).toHaveValue('bridge folds');
  await expect(page.locator('.library-view .tc-sub')).toContainText('Revisit our idea');
  await button(page, 'Show on screen: Bridge folds.pdf').press('Enter'); // replace the forward branch
  await expect(button(page, 'Revisit our idea')).toHaveAttribute('aria-current', 'page');
  await expect(widget(page, 'pdf')).toHaveCount(1);
  await library.click();
  await expect(search).toHaveValue('');
});

test('a lesson or screen removed in a second tab has a usable history destination', async ({ page, context }) => {
  await openInquiry(page);
  await button(page, 'Library').click();
  const other = await context.newPage();
  await other.goto('/?workspace');
  await other.getByRole('region', { name: 'Continue where you left off' }).getByRole('button', { name: 'Open' }).click();
  await button(other, 'Screen options for Revisit our idea').click();
  await button(other, 'Delete screen').click();
  await page.goBack();
  await expect(button(page, 'Build a bridge')).toHaveAttribute('aria-current', 'page');
  await page.goForward();
  await expect(heading(page, 'Library')).toBeVisible();
  await button(other, 'Stack options').click();
  other.once('dialog', (dialog) => dialog.accept());
  await button(other, 'Delete stack').click();
  await expect(heading(other, 'My stacks')).toBeVisible();
  await page.goBack();
  await expect(heading(page, 'My stacks')).toBeVisible();
  await expect(page.locator('.stack-view')).toHaveCount(0);
});

test('teacher history exits presentation and the separate projector keeps the lesson', async ({ page, context }) => {
  await openInquiry(page);
  const popup = context.waitForEvent('page');
  await button(page, 'Presenter view').click();
  const projector = await popup;
  await expect(projector.getByRole('textbox', { name: 'Our revised idea' })).toBeVisible();
  const length = await projector.evaluate(() => history.length);
  await button(page, 'Build a bridge').click();
  await expect(widget(projector, 'draw')).toBeVisible();
  await button(page, 'Revisit our idea').click();
  await expect(projector.getByRole('textbox', { name: 'Our revised idea' })).toBeVisible();
  await button(page, 'Present').click();
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  const nativeArrow = await page.locator('.present-bar button').first().evaluate((el) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true })));
  expect(nativeArrow).toBe(true);
  await expect(page.getByRole('textbox', { name: 'Our revised idea' })).toBeVisible();
  await page.goBack();
  await expect(heading(page, 'My stacks')).toBeVisible();
  await expect(projector.getByRole('textbox', { name: 'Our revised idea' })).toBeVisible();
  expect(await projector.evaluate(() => history.length)).toBe(length);
  await page.goForward();
  await expect(button(page, 'Revisit our idea')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.stack-view.presenting')).toHaveCount(0);
});
