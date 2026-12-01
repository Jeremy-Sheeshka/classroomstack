// Wave 8 (everyday, not overwhelming; making things to print): the poster maker, bubble letters,
// certificates, step by step, the new ice breakers, and the teacher's own dock. Made-up names only.
import { test, expect } from '@playwright/test';
import { newStack, widget, settle, quietPrint, PNG } from './helpers.mjs';

async function addTool(page, name) {
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name, exact: true }).click();
}
async function reopen(page) {
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
}
async function addStudents(page, w, names = ['Ava', 'Ben', 'Chloé', 'Dev']) {
  await w.getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill(names.join('\n'));
  await page.getByRole('button', { name: 'Save students' }).click();
}

test('Poster maker: a picture across sheets, how big it comes out, a warning when it is too small, and the sheets to print', async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Poster maker');
  const w = widget(page, 'poster');
  await w.getByRole('button', { name: 'Choose a picture' }).click();
  await page.getByRole('dialog', { name: 'Choose a picture' }).getByLabel('From this computer').setInputFiles({ name: 'Mountains.png', mimeType: 'image/png', buffer: Buffer.from(PNG) });
  // a one-pixel square: 3 Letter sheets across makes 3 down, and it would look blocky
  await expect(w.locator('.size')).toHaveText('3 × 3 sheets, about 58 × 58 cm');
  await expect(w.getByRole('status')).toContainText('small for a poster this big');
  await w.getByLabel('Sheets across').selectOption('2');
  await expect(w.locator('.size')).toHaveText('2 × 2 sheets, about 39 × 39 cm');
  await expect(w.locator('svg.grid text')).toHaveText(['A1', 'B1', 'A2', 'B2']);
  await quietPrint(page);
  const popup = page.waitForEvent('popup');
  await w.getByRole('button', { name: /Print 4 sheets/ }).click();
  const sheets = await popup;
  await expect(sheets.locator('.page')).toHaveCount(5); // how to put it together, then the four
  await expect(sheets.locator('.guide h1')).toHaveText('Your poster: 2 × 2 sheets, about 39 × 39 cm');
  await expect(sheets.locator('.name').first()).toContainText('Sheet A1: column A, row 1');
  await expect(sheets.locator('.sheet img').first()).toHaveAttribute('src', /^blob:/);
  await sheets.close();
  await reopen(page);
  await expect(widget(page, 'poster').locator('.size')).toHaveText('2 × 2 sheets, about 39 × 39 cm');
});

test('Bubble letters: words as bubble letters, to colour in, and printed big across sheets', async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Bubble letters');
  const w = widget(page, 'bubble-letters');
  await expect(w.getByRole('img', { name: 'Welcome back!' })).toBeVisible();
  const words = w.getByLabel('Words');
  await words.fill('');
  await words.pressSequentially('Go team');
  await expect(w.getByRole('img', { name: 'Go team' })).toBeVisible();
  await w.getByRole('radio', { name: 'White, to colour in' }).click();
  await expect(w.getByRole('radio', { name: 'White, to colour in' })).toHaveAttribute('aria-checked', 'true');
  // the letters are drawn: dark outlines on the canvas
  await expect.poll(() => w.locator('canvas').evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let ink = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 80) ink++;
    return ink;
  })).toBeGreaterThan(200);
  await w.getByLabel('Sheets across').selectOption('3');
  await quietPrint(page);
  const popup = page.waitForEvent('popup');
  await w.getByRole('button', { name: /Print \d+ sheets/ }).click();
  const sheets = await popup;
  await expect(sheets.locator('.guide h1')).toContainText('Your poster: 3 ×');
  await expect(sheets.locator('.sheet img').first()).toHaveAttribute('src', /^blob:/);
  await sheets.close();
  await reopen(page);
  await expect(widget(page, 'bubble-letters').getByRole('img', { name: 'Go team' })).toBeVisible();
});

test('Certificates: a design, an award for each student, one on the board with a celebration, and the class printed at once', async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Certificates');
  const w = widget(page, 'certificates');
  const paper = w.locator('.paper svg');
  await expect(paper).toContainText("Student's name");
  await addStudents(page, w);
  await expect(paper).toContainText('Ava');
  await expect(paper).toContainText('Super reader');
  await w.getByRole('button', { name: 'Next student' }).click();
  await expect(paper).toContainText('Ben');
  await w.getByRole('button', { name: 'Set up' }).click();
  await w.getByRole('radio', { name: 'Stars' }).click();
  await w.getByLabel('Signed by').pressSequentially('Ms. Rivers');
  await w.getByRole('radio', { name: 'Choose one for each student' }).click();
  await w.getByRole('combobox', { name: 'Award for Ben' }).selectOption({ label: 'Kindness award' });
  await w.getByRole('combobox', { name: 'Award for Dev' }).selectOption({ label: 'No certificate' });
  await w.getByRole('button', { name: 'Done' }).click();
  await expect(paper).toContainText('Kindness award');
  await expect(paper).toContainText('for always helping others');
  await expect(paper).toContainText('Ms. Rivers');
  await w.getByRole('button', { name: /Award it/ }).click();
  await quietPrint(page);
  const popup = page.waitForEvent('popup');
  await w.getByRole('button', { name: /Print all \(3\)/ }).click();
  const sheets = await popup;
  await expect(sheets.locator('.page')).toHaveCount(3); // Dev gets none
  await expect(sheets.locator('.page').nth(1)).toContainText('Kindness award');
  await expect(sheets.locator('.page').nth(1)).toContainText('Ben');
  await sheets.close();
  await reopen(page);
  await expect(widget(page, 'certificates').locator('.paper svg')).toContainText('Ms. Rivers');
});

test('Step by step: one step at a time (tap, Next, the arrow keys, even while presenting), show all, and a story in speech bubbles', async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Step by step');
  const w = widget(page, 'step-by-step');
  const steps = w.locator('.steps li');
  await expect(steps).toHaveCount(1);
  await expect(w.getByRole('status')).toHaveText('1 of 5');
  await w.getByRole('button', { name: /^Next/ }).click();
  await expect(steps).toHaveCount(2);
  await w.locator('.body').click();
  await expect(steps).toHaveCount(3);
  await page.keyboard.press('ArrowRight');
  await expect(steps).toHaveCount(4);
  await page.keyboard.press('ArrowLeft');
  await expect(steps).toHaveCount(3);
  await w.getByRole('button', { name: 'Show all' }).click();
  await expect(steps).toHaveCount(5);
  await expect(steps.last()).toContainText('So 23 × 4 = 92!');
  // a story, told in speech bubbles
  await w.getByRole('button', { name: 'Edit' }).click();
  await w.getByRole('radio', { name: 'A story in speech bubbles' }).click();
  await w.getByLabel('Steps, one a line').fill('A fox found a map by the river.\n🦊 Fox: Where does it go?\n🦉 Owl: To the lake, I think!');
  await w.getByRole('button', { name: 'Save' }).click();
  const lines = w.locator('.story .line');
  await expect(lines).toHaveCount(1);
  await expect(lines.first()).toHaveClass(/tell/);
  // presenting: with the steps in focus, → shows the next step instead of moving to the next screen
  await page.getByRole('button', { name: 'Add screen', exact: true }).click();
  await page.locator('.stack-tab').first().click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await widget(page, 'step-by-step').locator('.body').click();
  await page.keyboard.press('ArrowRight');
  await expect(lines).toHaveCount(3);
  await expect(w.locator('.story .line.left .bubble')).toContainText('Where does it go?');
  await expect(w.locator('.story .line.right .bubble')).toContainText('To the lake, I think!');
  await page.keyboard.press('Escape');
  await reopen(page);
  await expect(widget(page, 'step-by-step').locator('.story .line')).toHaveCount(3);
});

test('Get to know you: speed friends with a minute each, emoji introductions, the hot seat and a snowball fight', async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Get to know you');
  const w = widget(page, 'get-to-know');
  const activity = w.getByLabel('Activity');
  await activity.selectOption({ label: 'Speed friends' });
  await expect(w.locator('.card')).toHaveText("What's the best snack?");
  await expect(w.locator('.how')).toContainText('find a new partner');
  await w.getByRole('button', { name: /1 minute/ }).click();
  await expect(w.getByRole('timer')).toHaveText(/^(1:00|0:5\d)$/);
  await w.getByRole('button', { name: /Next/ }).click();
  await expect(w.locator('.card')).toHaveText('What would you do with a whole free afternoon?');
  await activity.selectOption({ label: 'Emoji introductions' });
  await expect(w.locator('.card')).toHaveText('Three emoji that show your weekend.');
  await activity.selectOption({ label: 'Hot seat' });
  await expect(w.locator('.steps li')).toHaveCount(4);
  await expect(w.getByRole('button', { name: /2 minutes/ })).toBeVisible();
  await activity.selectOption({ label: 'Snowball fight' });
  await expect(w.locator('.steps li').first()).toContainText('No names!');
  await reopen(page);
  await expect(widget(page, 'get-to-know').getByLabel('Activity')).toHaveValue('snowball');
});

test('Your own dock: pin the tools you use every day, take one off, and go back to the usual ones', async ({ page }) => {
  await newStack(page);
  const dock = page.locator('.dock-row');
  await expect(dock.getByRole('button', { name: 'Add Participation tracker' })).toHaveCount(0);
  await page.getByRole('button', { name: 'All tools' }).click();
  const all = page.getByRole('dialog', { name: 'All tools' });
  await expect(all).toContainText('Pin the tools you use every day');
  await all.getByRole('button', { name: 'Pin Participation tracker to the dock' }).click();
  await expect(dock.getByRole('button', { name: 'Add Participation tracker' })).toBeVisible();
  await all.getByRole('button', { name: 'Take Sticker off the dock' }).click();
  await expect(dock.getByRole('button', { name: 'Add Sticker' })).toHaveCount(0);
  await expect(all.getByRole('button', { name: 'Take Participation tracker off the dock' })).toHaveAttribute('aria-pressed', 'true');
  await reopen(page);
  await expect(dock.getByRole('button', { name: 'Add Participation tracker' })).toBeVisible();
  await expect(dock.getByRole('button', { name: 'Add Sticker' })).toHaveCount(0);
  await dock.getByRole('button', { name: 'Add Participation tracker' }).click();
  await expect(widget(page, 'participation')).toBeVisible();
  await page.getByRole('button', { name: 'All tools' }).click();
  await all.getByRole('button', { name: 'Back to the usual tools' }).click();
  await expect(dock.getByRole('button', { name: 'Add Sticker' })).toBeVisible();
  await expect(dock.getByRole('button', { name: 'Add Participation tracker' })).toHaveCount(0);
});
