// The shared explanation is a normal, reusable stack. This exercise needs only one browser.
import { test, expect } from '@playwright/test';
import { settle, widget } from './helpers.mjs';

test('a class can start a paper bridge inquiry in French, revise its account and reopen it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByLabel('Language').selectOption('fr-CA');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr-CA');
  await page.getByRole('button', { name: 'Mes piles', exact: true }).first().click();
  await page.getByRole('button', { name: /Enquête sur un pont de papier/ }).first().click();
  await expect(widget(page, 'draw')).toBeVisible();
  await page.getByRole('button', { name: 'Revoir notre idée', exact: true }).press('Enter');
  const explanation = page.getByRole('textbox', { name: 'Notre idée révisée' });
  await expect(explanation).toHaveValue(/Après l’essai/);
  await explanation.fill('Nous voulons essayer un pli plus large.');
  await explanation.press('Tab');
  await settle(page);
  await page.getByRole('button', { name: 'Retour à toutes les piles' }).click();
  await page.reload();
  const resume = page.getByRole('region', { name: 'Reprendre là où vous étiez' });
  await expect(resume).toContainText('Revoir notre idée');
  await resume.getByRole('button', { name: 'Ouvrir' }).press('Enter');
  await expect(explanation).toHaveValue('Nous voulons essayer un pli plus large.');
});

test('Continue presents the saved screen while opening the stack card starts the lesson again', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Paper bridge inquiry/ }).first().click();
  const tabs = page.getByRole('navigation', { name: 'Screens', exact: true });
  const revisit = tabs.getByRole('button', { name: 'Revisit our idea', exact: true });
  await revisit.press('Space');
  await expect(revisit).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.reload();
  const resume = page.getByRole('region', { name: 'Continue where you left off' });
  await expect(resume).toContainText('Revisit our idea');
  await resume.getByRole('button', { name: 'Present' }).click();
  await expect(page.getByRole('textbox', { name: 'Our revised idea' })).toBeVisible();
  await page.getByRole('button', { name: 'Exit (Esc)' }).click();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.locator('.deck-card').getByRole('button', { name: 'Open Paper bridge inquiry' }).press('Enter');
  await expect(tabs.getByRole('button', { name: 'Build a bridge', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('a removed teaching screen falls back to the first remaining screen', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Paper bridge inquiry/ }).first().click();
  await page.getByRole('button', { name: 'Revisit our idea', exact: true }).click();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  const resume = page.getByRole('region', { name: 'Continue where you left off' });
  await expect(resume).toContainText('Revisit our idea');

  const editor = await context.newPage();
  await editor.goto('/');
  await editor.getByRole('region', { name: 'Continue where you left off' }).getByRole('button', { name: 'Open' }).click();
  await editor.getByRole('button', { name: 'Screen options for Revisit our idea' }).click();
  await editor.getByRole('button', { name: 'Delete screen', exact: true }).click();
  await expect(resume).toContainText('Build a bridge');
  await resume.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByRole('button', { name: 'Build a bridge', exact: true })).toHaveAttribute('aria-current', 'page');
});
