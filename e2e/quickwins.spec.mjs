// Small things that save a teacher time (W4-04): paste a picture onto a screen, pin a stack, pictures
// in the timetable, the attention chime key, and a way to send feedback.
import { test, expect } from '@playwright/test';
import { newStack, widget, settle, PNG, addSaved, openSavedWidgetStack } from './helpers.mjs';

test('paste a picture onto the screen: it shows, and it is kept in the Library', async ({ page }) => {
  await newStack(page);
  await page.evaluate((bytes) => {
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(bytes)], 'image.png', { type: 'image/png' })); // how a screenshot arrives
    // A page can't put data in a paste event it makes itself (Firefox hands listeners an empty one, so a
    // site can't fake a paste); a real paste carries it. So the data goes on the event the app reads.
    const paste = new ClipboardEvent('paste', { bubbles: true });
    Object.defineProperty(paste, 'clipboardData', { value: dt });
    window.dispatchEvent(paste);
  }, PNG);
  await expect(widget(page, 'image').locator('img')).toBeVisible();
  await settle(page);
  await page.getByRole('button', { name: 'Library' }).first().click();
  await expect(page.getByText(/^Pasted picture \d{4}-\d{2}-\d{2}\.png$/)).toBeVisible();
});

test('a pinned stack comes first on the home screen, with a pin', async ({ page }) => {
  const name = async (title) => {
    await page.getByRole('button', { name: 'Stack options' }).click();
    await page.getByRole('button', { name: 'Rename stack', exact: true }).click();
    await page.getByRole('textbox', { name: 'Name this stack' }).fill(title);
    await page.keyboard.press('Enter');
    await expect(page.locator('.stack-name')).toHaveText(title);
    await settle(page);
    await page.getByRole('button', { name: 'Back to all stacks' }).click();
  };
  await newStack(page);
  await name('Art');
  await page.getByRole('button', { name: 'New stack' }).first().click();
  await name('Science');
  const titles = async () => (await page.locator('.deck-card h3').allInnerTexts()).map((x) => x.replace('📌', '').trim());
  await expect.poll(titles).toHaveLength(2);
  const second = (await titles())[1];
  await page.locator('.deck-card', { hasText: second }).click();
  await page.getByRole('button', { name: 'Stack options' }).click();
  await page.getByRole('button', { name: 'Pin to the top of My stacks' }).click();
  await settle(page);
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await expect.poll(async () => (await titles())[0]).toBe(second);
  await expect(page.locator('.deck-card').first().getByLabel('Pinned to the top')).toBeVisible();
  await expect(page.locator('.deck-card').nth(1).getByLabel('Pinned to the top')).toHaveCount(0);
});

test('a timetable block gets a picture for a visual schedule', async ({ page }) => {
  // Timetable is a saved tool from an earlier release now; its pictures still work.
  await openSavedWidgetStack(page);
  await addSaved(page, 'Timetable');
  const w = widget(page, 'timetable');
  await w.getByRole('button', { name: 'Edit' }).click();
  await w.getByRole('button', { name: 'Picture for Math' }).click();
  await w.getByRole('button', { name: '🧮' }).click();
  await w.getByRole('button', { name: 'Done' }).click();
  await expect(w.locator('li', { hasText: 'Math' }).locator('.pic')).toHaveText('🧮');
});

test('the chime key is listed, and feedback is one click away in More', async ({ page }) => {
  await page.goto('/?workspace');
  await page.keyboard.press('?');
  await expect(page.getByText('Ring the attention chime')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'More' }).click();
  await expect(page.getByRole('button', { name: 'Send feedback' })).toBeVisible();
});
