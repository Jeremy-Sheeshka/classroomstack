// Every earlier starter can reopen as a teacher's own saved template, and every widget on its first screen renders (no errors, no unknown
// tools). With SHOTS=1 it also saves .shots/templates/<id>.png for a visual review. Laptop only: a
// template's layout doesn't change with touch, and this walks through all of them.
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { restoreWorkspaceBackup } from './helpers.mjs';
import { STARTER_TEMPLATES } from '@classroomstack/templates';

test.describe.configure({ timeout: 300_000 });

test('saved templates from earlier releases reopen with all their widgets', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'layout is the same on touch');
  if (process.env.SHOTS) mkdirSync('.shots/templates', { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await restoreWorkspaceBackup(page, async repo => {
    for (const tpl of STARTER_TEMPLATES) {
      const stack = await repo.templates.apply(tpl.payload);
      await repo.templates.save(stack.id, { name: tpl.name, category: tpl.category });
    }
  });
  for (const tpl of STARTER_TEMPLATES) {
    await page.getByRole('button', { name: 'Templates' }).first().click();
    await page.getByPlaceholder('Search templates').fill(tpl.name);
    await page.locator('.tc-card').filter({ has: page.getByText(tpl.name, { exact: true }) }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Use template' }).click();
    const expected = tpl.payload.screens[0].widgets.length + tpl.payload.stackWidgets.length;
    await expect(page.locator('.board .widget'), tpl.id).toHaveCount(expected);
    await expect(page.locator('.widget-failed, .missing-widget'), tpl.id).toHaveCount(0);
    await page.waitForTimeout(300); // tools draw
    if (process.env.SHOTS) await page.screenshot({ path: `.shots/templates/${tpl.id}.png` });
    await page.getByRole('button', { name: 'Back to all stacks' }).click();
  }
  expect(errors).toEqual([]);
});
