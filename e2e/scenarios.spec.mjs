// @scenario: busy-teacher scenarios with interaction budgets (progress.md, D08).
// Each counted action is one click, tap or key press a teacher would make.
import { test, expect } from '@playwright/test';
import { addFromCatalog, newStack, widget, teachingFolder, tinyPdf } from './helpers.mjs';

function counter() {
  let n = 0;
  return { tap: async (locator) => { n++; await locator.click(); }, key: async (page, k) => { n++; await page.keyboard.press(k); }, type: async (locator, text) => { n++; await locator.fill(text); }, get count() { return n; } };
}

test('@scenario S1 first visit: a working morning screen in at most 6 interactions', async ({ page }) => {
  const c = counter();
  await page.goto('/');
  await c.tap(page.getByRole('button', { name: /Morning meeting/ }));
  await expect(widget(page, 'timer')).toBeVisible();
  await expect(widget(page, 'text')).toBeVisible();
  await expect(widget(page, 'timetable')).toBeVisible();
  await c.tap(widget(page, 'timer').getByRole('button', { name: 'Start' }));
  await expect(widget(page, 'timer').getByRole('button', { name: 'Pause' })).toBeVisible();
  expect(c.count).toBeLessThanOrEqual(6);
});

test('@scenario S2 next day: open the last stack and present in at most 2 interactions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(widget(page, 'timer')).toBeVisible();
  await page.reload(); // "the next day"
  const c = counter();
  await c.tap(page.getByRole('button', { name: 'Present', exact: true }));
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await expect(widget(page, 'clock')).toBeVisible();
  expect(c.count).toBeLessThanOrEqual(2);
});

test('@scenario S3 start a 5-minute timer in at most 3 interactions', async ({ page }) => {
  await newStack(page);
  const c = counter();
  await c.tap(page.getByRole('button', { name: 'Add Timer', exact: true }));
  await c.tap(widget(page, 'timer').getByRole('button', { name: 'Start' }));
  await expect(widget(page, 'timer').getByRole('button', { name: /Time left 0[45]:/ })).toBeVisible();
  expect(c.count).toBeLessThanOrEqual(3);
});

test('@scenario S4 pick a random student (no repeats) in at most 2 interactions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await newStack(page);
  // set-up (not counted): add the name picker and a class list
  await page.getByRole('button', { name: 'Add Name picker', exact: true }).click();
  await widget(page, 'name-picker').getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen\nChloé');
  await page.getByRole('button', { name: 'Save students' }).click();
  const c = counter();
  await c.tap(widget(page, 'name-picker').getByRole('button', { name: 'Spin' }));
  await expect(widget(page, 'name-picker').locator('.result')).toHaveText(/^(Ava|Ben|Chloé)$/);
  await expect(widget(page, 'name-picker')).toContainText('1 of 3 picked');
  expect(c.count).toBeLessThanOrEqual(2);
});

test('@scenario S7 present a stack with the keyboard only', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add Clock', exact: true }).click();
  await page.getByRole('button', { name: 'Add screen', exact: true }).click();
  await addFromCatalog(page, 'dice');
  await page.locator('.stack-tab').first().click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await expect(widget(page, 'clock')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(widget(page, 'dice')).toBeVisible();
  await expect(widget(page, 'clock')).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await expect(widget(page, 'clock')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.stack-view.presenting')).toHaveCount(0);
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

test('@scenario S8 start a station rotation with groups from the class list in at most 5 interactions', async ({ page }) => {
  await newStack(page);
  // set-up (not counted): the class list exists
  await page.getByRole('button', { name: 'Add Name picker', exact: true }).click();
  await widget(page, 'name-picker').getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen\nChloé\nDev\nEli\nFay\nGus\nHana');
  await page.getByRole('button', { name: 'Save students' }).click();
  const c = counter();
  await c.tap(page.getByRole('button', { name: 'All tools' }));
  await c.tap(page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Station rotation', exact: true }));
  await c.tap(widget(page, 'stations').getByRole('button', { name: 'Make groups' }));
  await c.tap(widget(page, 'stations').getByRole('button', { name: 'Start' }));
  await expect(widget(page, 'stations').getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(widget(page, 'stations').locator('.col').first()).toContainText('Group 1');
  expect(c.count).toBeLessThanOrEqual(5);
});

// S5 needs a Classroom Stack server: the e2e server on port 4174.
test.describe('on a server', () => {
  const SERVER = 'http://127.0.0.1:4174';
  test.use({ baseURL: SERVER });
  test.describe.configure({ timeout: 60_000 }); // two devices

  test('@scenario S5 run a live poll and see a vote from a second device in at most 5 interactions', async ({ page, browser }) => {
    // signed in already (not counted): the teacher's account exists
    const made = await page.request.post('/api/v1/auth/signup', { headers: { origin: SERVER }, data: { email: `s5-${Date.now()}@school.example`, password: 'correct horse battery' } });
    expect(made.status()).toBe(201);
    await newStack(page);
    const c = counter();
    await c.tap(page.getByRole('button', { name: 'All tools', exact: true }));
    await c.tap(page.getByRole('dialog', { name: 'All tools' }).locator('button[data-tool-type="poll"]'));
    const w = widget(page, 'poll');
    await c.tap(w.getByRole('button', { name: 'Yes or no?' }));
    await c.tap(w.getByRole('button', { name: 'Start voting' }));
    await c.tap(w.getByRole('button', { name: /Students vote on their devices/ }));
    await expect(w.locator('.pw-code')).toHaveText(/^\d{6}$/);
    const code = (await w.locator('.pw-code').textContent()).trim();
    // a student's phone (its taps aren't the teacher's)
    const phone = await (await browser.newContext({ baseURL: SERVER })).newPage();
    try {
      await phone.goto(`/join/?code=${code}`); // the QR code: joins straight away
      await phone.getByRole('button', { name: 'Yes', exact: true }).click();
      await expect(phone.getByRole('heading', { name: 'Thanks for voting!' })).toBeVisible();
    } finally {
      await phone.context().close();
    }
    await expect(w).toContainText('1 device voted');
    expect(c.count).toBeLessThanOrEqual(5);
  });
});
