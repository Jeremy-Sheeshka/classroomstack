// My class: students and profiles, attendance, behaviour and points, the prize store, the planner,
// lessons and progress, all for one class (W3-01 to W3-06).
import { test, expect } from '@playwright/test';
import { settle, quietPrint } from './helpers.mjs';

/** A class with a made-up class list (CLAUDE.md rule 7), open in My class. */
async function myClass(page, names = ['Ava', 'Ben', 'Chloé', 'Dev']) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My class' }).first().click();
  await page.getByRole('button', { name: 'Make a class' }).click();
  await page.getByRole('button', { name: 'Add the class list' }).first().click();
  await page.getByLabel('Student names, one per line').fill(names.join('\n'));
  await page.getByRole('button', { name: 'Save students' }).click();
  await expect(page.getByRole('button', { name: 'Open the profile for Ava' })).toBeVisible();
}
const tab = (page, name) => page.getByRole('tab', { name, exact: true }).click();
/** Reload, then come back to My class (the app opens on My stacks; the tab is remembered). */
async function reload(page) { await settle(page); await page.reload(); await page.getByRole('button', { name: 'My class' }).first().click(); }

test('students: profiles keep groups and notes', async ({ page }) => {
  await myClass(page);
  await page.getByRole('button', { name: 'Open the profile for Ava' }).click();
  await page.getByLabel('Add a group or label').fill('Reading group B');
  await page.getByLabel('Add a group or label').press('Enter');
  await page.getByLabel('Notes').fill('Loves maps');
  await page.getByLabel('Notes').blur();
  await reload(page);
  await page.getByRole('button', { name: 'Open the profile for Ava' }).click();
  await expect(page.getByLabel('Notes')).toHaveValue('Loves maps');
  await expect(page.locator('.p-tags .chip')).toContainText('Reading group B');
  await page.getByRole('button', { name: 'Reading group B', exact: true }).click(); // the filter
  await expect(page.locator('.cards .card')).toHaveCount(1);
});

// What's being typed in a student's notes survives the panel redrawing before it's saved: here, a change
// made in another tab (the projector window, or another computer, does the same).
test('notes being typed survive a change made elsewhere before they are saved', async ({ page, context }) => {
  await myClass(page);
  await page.getByRole('button', { name: 'Open the profile for Ava' }).click();
  await page.getByLabel('Notes').fill('Loves maps');
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: 'My class' }).first().click();
  await other.getByRole('button', { name: 'Open the profile for Ben' }).click();
  await other.getByLabel('Add a group or label').fill('Blue table');
  await other.getByLabel('Add a group or label').press('Enter');
  // the first tab redraws with Ben's new group, and Ava's notes are still as typed
  await expect(page.getByRole('button', { name: 'Blue table', exact: true })).toBeVisible();
  await expect(page.getByLabel('Notes')).toHaveValue('Loves maps');
  await page.getByLabel('Notes').blur();
  await other.close();
  await reload(page);
  await page.getByRole('button', { name: 'Open the profile for Ava' }).click();
  await expect(page.getByLabel('Notes')).toHaveValue('Loves maps');
});

test('attendance: everyone present, one away with a note, and the month as a CSV', async ({ page }) => {
  await myClass(page);
  await tab(page, 'Attendance');
  await page.getByRole('button', { name: 'Mark everyone present' }).click();
  await expect(page.locator('.summary')).toHaveText('4 present · 0 late · 0 absent · 0 excused · 0 not marked');
  await page.getByRole('button', { name: 'Absent: Ben' }).click();
  await page.getByLabel('Note for Ben').fill('Dentist');
  await page.getByLabel('Note for Ben').press('Tab');
  await expect(page.locator('.summary')).toHaveText('3 present · 0 late · 1 absent · 0 excused · 0 not marked');
  await reload(page);
  await expect(page.getByRole('button', { name: 'Absent: Ben' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Note for Ben')).toHaveValue('Dentist');
  await page.getByRole('button', { name: 'The month' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).click()]);
  const text = await (await file.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks).toString('utf8'));
  expect(file.suggestedFilename()).toMatch(/^attendance-My-class-\d{4}-\d{2}\.csv$/);
  expect(text).toMatch(/Ben,.*A/);
});

test('behaviour: notice a few students, see their points, print and download the log', async ({ page }) => {
  await myClass(page);
  await tab(page, 'Behaviour and points');
  await page.getByRole('button', { name: 'Ava', exact: true }).click();
  await page.getByRole('button', { name: 'Ben', exact: true }).click();
  await page.getByRole('button', { name: /Helpful/ }).click();
  await expect(page.getByText('Logged "Helpful" for Ava, Ben')).toBeVisible();
  await expect(page.locator('.log li')).toHaveCount(2);
  await quietPrint(page);
  const popup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Print a report' }).click();
  const report = await popup;
  await expect(report.locator('h1')).toHaveText('Behaviour report: My class');
  await report.close();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).click()]);
  expect(file.suggestedFilename()).toMatch(/^behaviour-My-class-/);
  await tab(page, 'Students');
  await expect(page.getByRole('button', { name: 'Open the profile for Ava' })).toContainText('1 point');
});

test('prize store: spend points on a reward, only with enough of them', async ({ page }) => {
  await myClass(page);
  await tab(page, 'Behaviour and points');
  await page.getByRole('button', { name: 'Ava', exact: true }).click();
  await page.getByRole('button', { name: /Leadership/ }).click();
  await tab(page, 'Prize store');
  await page.getByRole('button', { name: 'Add some starter rewards' }).click();
  await page.getByLabel('Reward', { exact: true }).fill('Sticker');
  await page.getByLabel('Cost in points').fill('2');
  await page.getByRole('button', { name: 'Add a reward' }).click();
  await page.locator('.who', { hasText: 'Ava' }).click();
  const sticker = page.locator('.item', { hasText: 'Sticker' });
  const game = page.locator('.item', { hasText: 'Choose the class game' });
  await expect(game.getByRole('button', { name: 'Spend points' })).toBeDisabled();
  page.once('dialog', (d) => d.accept());
  await sticker.getByRole('button', { name: 'Spend points' }).click();
  await expect(page.getByText('Ava spent 2 points on "Sticker"')).toBeVisible();
  await expect(page.locator('.who', { hasText: 'Ava' })).toContainText('0');
});

test('planner and lessons: a week of notes linked to a lesson', async ({ page }) => {
  await myClass(page);
  await tab(page, 'Lessons');
  await page.getByRole('button', { name: '+ New lesson' }).click();
  await page.getByLabel('Lesson title').fill('Equivalent fractions');
  await page.getByLabel('Learning goals').fill('Find fractions that are equal');
  await reload(page);
  await expect(page.locator('.item', { hasText: 'Equivalent fractions' })).toBeVisible();
  await page.locator('.item', { hasText: 'Equivalent fractions' }).click();
  await expect(page.getByLabel('Learning goals')).toHaveValue('Find fractions that are equal');
  await tab(page, 'Planner');
  await page.getByRole('button', { name: 'Edit Monday, Period 1' }).click();
  const dialog = page.getByRole('dialog', { name: 'Monday, Period 1' });
  await dialog.getByLabel('Notes').fill('Fractions with strips');
  await dialog.getByLabel('Lesson').selectOption({ label: 'Equivalent fractions' });
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Edit Monday, Period 1' })).toContainText('Fractions with strips');
  await expect(page.getByRole('button', { name: 'Edit Monday, Period 1' })).toContainText('Equivalent fractions');
  await page.getByRole('button', { name: 'Next week' }).click();
  await page.getByRole('button', { name: 'Copy last week' }).click();
  await expect(page.getByRole('button', { name: 'Edit Monday, Period 1' })).toContainText('Fractions with strips');
  // open the lesson from the planner
  await page.getByRole('button', { name: 'Edit Monday, Period 1' }).click();
  await page.getByRole('button', { name: 'Open the lesson' }).click();
  await expect(page.getByLabel('Lesson title')).toHaveValue('Equivalent fractions');
});

test('progress lives in My class', async ({ page }) => {
  await myClass(page);
  await tab(page, 'Progress');
  await expect(page.getByRole('tab', { name: 'Progress', exact: true })).toHaveAttribute('aria-selected', 'true');
});
