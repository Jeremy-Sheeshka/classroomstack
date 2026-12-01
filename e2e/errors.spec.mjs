// A20: failures stay small and are explained. Each test breaks something from the outside (the test
// patches the browser), so nothing test-only ships in the app.
import { test, expect } from '@playwright/test';
import { newStack, widget } from './helpers.mjs';

const toasts = (page) => page.locator('.toast');

test('a widget that breaks while drawing shows a note, and the rest of the screen keeps working', async ({ page }) => {
  await page.addInitScript(() => {
    const real = Date.prototype.toLocaleTimeString;
    Date.prototype.toLocaleTimeString = function (...args) {
      if (window.__breakClock) throw new Error('test: clock face failed');
      return real.apply(this, args);
    };
  });
  await newStack(page);
  await page.locator('.dock').getByTitle('Timer').click();
  await page.evaluate(() => { window.__breakClock = true; });
  await page.locator('.dock').getByTitle('Clock').click();
  const note = widget(page, 'clock').getByRole('alert');
  await expect(note).toContainText('Clock hit a problem');
  await widget(page, 'timer').getByRole('button', { name: 'Start' }).click();
  await expect(widget(page, 'timer').getByRole('button', { name: 'Pause' })).toBeVisible();

  await page.evaluate(() => { window.__breakClock = false; });
  await note.getByRole('button', { name: 'Try again' }).click();
  await expect(widget(page, 'clock').getByRole('alert')).toHaveCount(0);
  await expect(widget(page, 'clock')).toContainText(/\d:\d\d/);

  await page.evaluate(() => { window.__breakClock = true; });
  await page.locator('.dock').getByTitle('Clock').click();
  await widget(page, 'clock').getByRole('alert').first().getByRole('button', { name: 'Remove it' }).click();
  await expect(widget(page, 'clock')).toHaveCount(1);
});

test('running out of space says so plainly and offers a backup', async ({ page }) => {
  await page.addInitScript(() => {
    for (const m of ['put', 'add']) {
      const real = IDBObjectStore.prototype[m];
      IDBObjectStore.prototype[m] = function (...args) {
        if (window.__diskFull) throw new DOMException('test: disk full', 'QuotaExceededError');
        return real.apply(this, args);
      };
    }
  });
  await newStack(page);
  await page.evaluate(() => { window.__diskFull = true; });
  await page.locator('.dock').getByTitle('Dice').click();
  const t = toasts(page).filter({ hasText: 'out of space' });
  await expect(t).toBeVisible();
  await expect(t.getByRole('button', { name: 'Back up now' })).toBeVisible();
  await page.evaluate(() => { window.__diskFull = false; });
  const download = page.waitForEvent('download');
  await t.getByRole('button', { name: 'Back up now' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.zip$/);
});

test('a stray bug shows one calm message, not a pile of them', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await page.evaluate(() => {
    setTimeout(() => { throw new Error('test: stray bug 1'); }, 0);
    setTimeout(() => { Promise.reject(new Error('test: stray bug 2')); }, 10);
  });
  await expect(toasts(page).filter({ hasText: 'Something unexpected went wrong' })).toHaveCount(1);
  await page.waitForTimeout(300);
  await expect(toasts(page).filter({ hasText: 'Something unexpected went wrong' })).toHaveCount(1);
});

test('saved data of the wrong shape falls back to the widget defaults', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Classroom jobs', exact: true }).click();
  await expect(widget(page, 'classroom-jobs')).toBeVisible();
  await page.waitForTimeout(400); // let the first save land
  await page.evaluate(async () => {
    const db = await new Promise((ok, fail) => { const r = indexedDB.open('classroomstack'); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
    const tx = db.transaction('widgets', 'readwrite');
    const store = tx.objectStore('widgets');
    const all = await new Promise((ok) => { const r = store.getAll(); r.onsuccess = () => ok(r.result); });
    for (const w of all) if (w.type === 'classroom-jobs') store.put({ ...w, data: { ...w.data, names: ['Test A', 'Test B'], jobs: 7, rotation: 'two' } });
    await new Promise((ok) => { tx.oncomplete = ok; });
    db.close();
  });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(widget(page, 'classroom-jobs')).toBeVisible();
  await expect(widget(page, 'classroom-jobs').getByRole('alert')).toHaveCount(0);
  await expect(widget(page, 'classroom-jobs')).toContainText('Line leader'); // the default jobs
  await expect(widget(page, 'classroom-jobs')).toContainText('Test A'); // the good part of the data is kept
  expect(errors).toEqual([]);
});

test('emptying Recently deleted removes things for good', async ({ page }) => {
  await newStack(page);
  page.on('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Stack options' }).click();
  await page.getByRole('button', { name: 'Delete stack' }).click();
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await page.getByRole('button', { name: 'Recently deleted' }).click();
  const dialog = page.getByRole('dialog', { name: 'Recently deleted' });
  await expect(dialog.getByRole('listitem')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Empty now' }).click();
  await expect(toasts(page).filter({ hasText: 'Recently deleted is empty' })).toBeVisible();
  await expect(dialog.getByRole('listitem')).toHaveCount(0);
});
