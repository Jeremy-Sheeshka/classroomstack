import { test, expect } from '@playwright/test';
import { restoreWorkspaceBackup, newStack, underPresentBar } from './helpers.mjs';

test('an old scheduled routine cannot start a presentation or interrupt the toolbox', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 9, 28, 8, 44, 40) });
  await restoreWorkspaceBackup(page, async repo => {
    const cls = await repo.classes.create({ title: 'Division 4' });
    const { stack } = await repo.stacks.create({ title: 'Saved morning', classId: cls.id });
    await repo.routines.create(cls.id, { title: 'Morning reminder', start: { kind: 'time', time: '08:45' },
      steps: [{ action: 'open', stackId: stack.id }, { action: 'message', text: 'Old arrival message', minutes: 5 }] });
  });
  await page.goto('/?workspace');
  await page.clock.runFor(30000);
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await expect(page.locator('.rl-chip, .rl-message, .stack-view.presenting')).toHaveCount(0);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Classroom tools' })).toBeVisible();
  await expect(page.getByText('Old arrival message')).toHaveCount(0);
});

test('number keys start a timer over the board while presenting; 0 stops it', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await page.keyboard.press('3');
  const timer = page.getByRole('timer', { name: '3 minutes' });
  await expect(timer).toContainText(/0[23]:\d\d/);
  await timer.getByRole('button', { name: 'One minute more' }).click();
  await expect(timer).toContainText(/0[34]:\d\d/);
  // presenting's buttons move out from under the timer
  await page.mouse.move(600, 400);
  await expect.poll(() => underPresentBar(page, '[data-overlay]')).toBe(0);
  await page.keyboard.press('0');
  await expect(timer).toHaveCount(0);
});
