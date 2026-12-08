import { test, expect } from '@playwright/test';
import { restoreWorkspaceBackup } from './helpers.mjs';

test('a saved plan does not take over the home screen or the saved workspace', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-14T09:30:00'));
  await restoreWorkspaceBackup(page, async repo => {
    const cls = await repo.classes.create({ title: 'Division 4' });
    const { stack } = await repo.stacks.create({ title: 'Morning reading', classId: cls.id });
    await repo.plans.setCell(cls.id, '2026-10-14', '2:0', { stackId: stack.id, text: 'Time for reading' });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Classroom tools' })).toBeVisible();
  await expect(page.getByRole('region', { name: "Today's plan" })).toHaveCount(0);
  await page.getByRole('link', { name: 'Saved stacks' }).click();
  await expect(page.locator('.deck-card')).toContainText('Morning reading');
  await expect(page.getByRole('region', { name: "Today's plan" })).toHaveCount(0);
});
