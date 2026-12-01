// A tool on its own (?solo=<type>, W4-09): the site's tool pages open it. It fills the screen, keeps its
// state in its own database, never touches the teacher's saved stacks, and "Add it to a stack" brings it
// into the app.
import { test, expect } from '@playwright/test';
import { widget, settle } from './helpers.mjs';

const databases = (page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));

test('one tool on its own: its own storage and settings, and onto a stack when asked', async ({ page }) => {
  await page.goto('/?solo=class-points');
  await expect(page).toHaveTitle('Class points jar · Classroom Stack');
  const w = widget(page, 'class-points');
  for (let i = 0; i < 2; i++) await w.getByRole('button', { name: /Add a marble/ }).click();
  await expect(w.locator('.big')).toContainText('2/20');
  await settle(page);
  // the teacher's own saved work isn't touched: only the tool's own database exists
  expect(await databases(page)).toContain('classroomstack-solo');
  expect(await databases(page)).not.toContain('classroomstack');

  // it keeps its state, and its settings work
  await page.reload();
  await expect(widget(page, 'class-points').locator('.big')).toContainText('2/20');
  await page.getByRole('button', { name: 'Settings for Class points jar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Tool settings' });
  await dialog.getByLabel('Marbles to fill the jar').fill('5');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(widget(page, 'class-points').locator('.big')).toContainText('2/5');

  // onto a new stack in the app, when the teacher asks
  await page.getByRole('link', { name: 'Add it to a stack' }).click();
  await expect(page.getByRole('button', { name: 'Present', exact: true })).toBeVisible();
  await expect(widget(page, 'class-points')).toBeVisible();
  await settle(page);
  expect(await databases(page)).toContain('classroomstack');

  // a people tool asks for the class: the names are kept with the tool, not in the teacher's classes
  await page.goto('/?solo=name-picker');
  await widget(page, 'name-picker').getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen\nChloé');
  await page.getByRole('button', { name: 'Save students' }).click();
  await expect(widget(page, 'name-picker')).toContainText('0 of 3 picked');

  // in French, from a shared link; and a tool that isn't there
  await page.goto('/?solo=class-points&lang=fr-CA');
  await expect(page.getByRole('link', { name: "L'ajouter à une pile" })).toBeVisible();
  await page.goto('/?solo=no-such-tool');
  await expect(page.getByText("Cet outil n'est pas dans Classroom Stack.")).toBeVisible();
});
