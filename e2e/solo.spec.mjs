import { test, expect } from '@playwright/test';
import { widget, settle } from './helpers.mjs';

const databases = page => page.evaluate(async () => (await indexedDB.databases()).map(d => d.name));

test('one tool on its own keeps its round separate from the saved workspace', async ({ page }) => {
  await page.goto('/?solo=random-number');
  const w = widget(page, 'random-number');
  await w.getByRole('button', { name: 'Pick a number' }).click();
  await settle(page);
  expect(await databases(page)).toContain('classroomstack-solo');
  expect(await databases(page)).not.toContain('classroomstack');
  await page.reload();
  await expect(w.locator('.called')).toHaveCount(1);
  await page.getByRole('link', { name: 'Add it to a stack' }).click();
  await expect(page.getByRole('button', { name: 'Present', exact: true })).toBeVisible();
  // the stack gets a copy of the round so far; the tool on its own keeps its own
  await expect(widget(page, 'random-number').locator('.called')).toHaveCount(1);
  await expect(page).toHaveURL(/workspace/);
  await settle(page);
  await page.reload();
  await expect(page.locator('.deck-card')).toHaveCount(1);
  await page.goto('/?solo=participation');
  const tally = widget(page, 'participation');
  await tally.getByRole('button', { name: 'Class list', exact: true }).click();
  await tally.getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen\nChloé');
  await page.getByRole('button', { name: 'Save students' }).click();
  await expect(tally.getByRole('button', { name: 'Chloé', exact: true })).toBeVisible(); // the done list, by name
  await page.goto('/?solo=random-number&lang=fr-CA');
  await expect(page.getByRole('link', { name: "L'ajouter à une pile" })).toBeVisible();
  await page.goto('/?solo=no-such-tool');
  await expect(page.getByText("Cet outil n'est pas dans Classroom Stack.")).toBeVisible();
});

test('a bookmarked tool from an earlier release reopens its saved session', async ({ page }) => {
  await page.goto('/?solo=agenda');
  await expect(page.locator('.solo-missing')).toBeVisible();
  const { createMemoryStore, createRepo } = await import('@classroomstack/core');
  const store = createMemoryStore(), repo = createRepo(store);
  const { stack, screen } = await repo.stacks.create({ title: 'solo:agenda' });
  const agenda = await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'agenda', w: 480, h: 360, data: { title: 'Our reading afternoon' } });
  await page.evaluate(records => new Promise((resolve, reject) => {
    const open = indexedDB.open('classroomstack-solo');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(Object.keys(records), 'readwrite');
      for (const [table, doc] of Object.entries(records)) tx.objectStore(table).put(doc);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), { stacks: stack, screens: screen, widgets: agenda });
  await page.reload();
  await expect(widget(page, 'agenda')).toContainText('Our reading afternoon');
  await expect(page.getByRole('link', { name: 'Add it to a stack' })).toHaveCount(0);
});

test('two tabs opening the same bingo caller share one round', async ({ page, context }) => {
  const other = await context.newPage();
  await Promise.all([page.goto('/?solo=random-number'), other.goto('/?solo=random-number')]);
  const first = widget(page, 'random-number'), second = widget(other, 'random-number');
  await expect(first.locator('.number-board li')).toHaveCount(100);
  await expect(second.locator('.number-board li')).toHaveCount(100);
  await first.getByRole('button', { name: 'Pick a number' }).click();
  await expect(second.locator('li.called')).toHaveCount(1);
  await second.getByRole('button', { name: 'Pick a number' }).click();
  await expect(first.locator('li.called')).toHaveCount(2);
  expect(await first.locator('.ball').textContent()).toBe(await second.locator('.ball').textContent());
});
