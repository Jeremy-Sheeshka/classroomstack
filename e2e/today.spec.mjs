// Today on the home screen (W4-03): the planner's stacks for today, what's on now, one tap to present.
// Without a plan for today, the home screen is as it was (Continue where you left off).
import { test, expect } from '@playwright/test';
import { settle } from './helpers.mjs';

test('Today shows the plan for today and presents what is on now', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.clock.setFixedTime(new Date('2026-10-14T09:30:00')); // a Wednesday, in Period 1 (9:05 to 10:00)
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click(); // a stack to plan with
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  // no plan yet: the home screen is as it was
  await expect(page.getByRole('region', { name: 'Continue where you left off' })).toBeVisible();
  await expect(page.getByRole('region', { name: "Today's plan" })).toHaveCount(0);

  // plan it: Wednesday, Period 1
  await page.getByRole('button', { name: 'My class' }).first().click();
  await page.getByRole('button', { name: 'Make a class' }).click();
  await page.getByRole('tab', { name: 'Planner' }).click();
  await page.getByRole('button', { name: 'Edit Wednesday, Period 1' }).click();
  const cell = page.getByRole('dialog', { name: 'Wednesday, Period 1' });
  await cell.getByLabel('Stack').selectOption({ label: 'Morning meeting' });
  await cell.getByRole('button', { name: 'Save' }).click();
  await settle(page);

  await page.getByRole('button', { name: 'My stacks' }).first().click();
  const todayPlan = page.getByRole('region', { name: "Today's plan" });
  await expect(todayPlan).toBeVisible();
  await expect(page.getByRole('region', { name: 'Continue where you left off' })).toHaveCount(0);
  const row = todayPlan.getByRole('listitem').filter({ hasText: 'Morning meeting' });
  await expect(row).toContainText('Period 1');
  await expect(row).toContainText('Now');
  await expect(todayPlan.getByRole('button', { name: /^Resume / })).toHaveCount(0);
  if (process.env.SHOTS) await page.screenshot({ path: '.shots/today-home.png' });
  await row.getByRole('button', { name: 'Present' }).click();
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await page.getByRole('button', { name: 'Exit (Esc)' }).click();
  const question = page.getByRole('button', { name: 'Question of the day', exact: true });
  await question.press('Enter');
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await todayPlan.getByRole('button', { name: 'Resume “Question of the day” in “Morning meeting”' }).press('Enter');
  await expect(question).toHaveAttribute('aria-current', 'page');
});
