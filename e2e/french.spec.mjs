// The French interface (W3-23): choose it in Settings and the menus, tools, settings and widgets
// change, numbers follow French conventions, and switching back restores English.
import { test, expect } from '@playwright/test';
import { newStack, widget, settle } from './helpers.mjs';

test('switch to French and back', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add Teaching clock', exact: true }).click();
  await expect(widget(page, 'teaching-clock')).toBeVisible();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await page.getByLabel('Language').selectOption('fr-CA');
  await expect(page.getByRole('heading', { name: 'Paramètres' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr-CA');

  // the choice is remembered
  await settle(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mes piles' })).toBeVisible();
  await page.locator('.deck-card').first().click();

  // the tools and their names speak French
  await expect(widget(page, 'teaching-clock').getByRole('button', { name: 'Heure au hasard' })).toBeVisible();
  await page.getByRole('button', { name: 'Tous les outils' }).click();
  const tools = page.getByRole('dialog', { name: 'Tous les outils' });
  await expect(tools.locator('button[data-tool-type="letter-grid"]')).toContainText('Grille de lettres');
  await page.keyboard.press('Escape');

  // Quick find matches the French names
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Trouver' }).fill('grille');
  await expect(page.getByRole('option', { name: /Grille de lettres/ }).first()).toBeVisible();
  await page.keyboard.press('Escape');

  // and back to English
  await page.getByRole('button', { name: 'Retour à toutes les piles' }).click();
  await page.getByRole('button', { name: 'Paramètres' }).first().click();
  await page.getByLabel('Langue').selectOption('en-CA');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-CA');
});

test('a starter template in French', async ({ page }) => {
  test.skip(true, 'Starter templates left the app with the December 2026 tool review; templates-all.spec checks that saved ones still open.');
  await page.goto('/?workspace');
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await page.getByLabel('Language').selectOption('fr-CA');
  await page.getByRole('button', { name: 'Modèles' }).first().click();
  await page.locator('.tc-card', { hasText: 'Causerie du matin' }).first().click();
  await page.getByRole('button', { name: 'Utiliser le modèle', exact: true }).click();
  await expect(page.locator('.stack-tabs')).toContainText('Bienvenue');
  await expect(widget(page, 'text').first().getByRole('textbox')).toHaveValue(/^Bonjour tout le monde!/);
  await expect(widget(page, 'timer').first()).toContainText('Travail du matin');
});
