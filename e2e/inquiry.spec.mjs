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
  await page.locator('.stack-tab').filter({ hasText: 'Revoir notre idée' }).click();
  const explanation = page.getByRole('textbox', { name: 'Notre idée révisée' });
  await expect(explanation).toHaveValue(/Après l’essai/);
  await explanation.fill('Nous voulons essayer un pli plus large.');
  await explanation.press('Tab');
  await settle(page);
  await page.getByRole('button', { name: 'Retour à toutes les piles' }).click();
  await page.reload();
  await page.locator('.deck-card').first().click();
  await page.locator('.stack-tab').filter({ hasText: 'Revoir notre idée' }).click();
  await expect(explanation).toHaveValue('Nous voulons essayer un pli plus large.');
});
