// The French interface (W3-23): choose it in Settings and the menus, tools, settings and widgets
// change, numbers follow French conventions, and switching back restores English.
import { test, expect } from '@playwright/test';
import { newStack, widget, settle } from './helpers.mjs';

test('switch to French and back', async ({ page }) => {
  await newStack(page);
  await page.getByRole('button', { name: 'Add Timer', exact: true }).click();
  await expect(widget(page, 'timer')).toBeVisible();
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

  // widgets and tools speak French; numbers use a decimal comma
  await expect(widget(page, 'timer').getByRole('button', { name: 'Démarrer' })).toBeVisible();
  await page.getByRole('button', { name: 'Tous les outils' }).click();
  const tools = page.getByRole('dialog', { name: 'Tous les outils' });
  await expect(tools.locator('button[data-tool-type="visual-timer"]')).toContainText('Minuterie visuelle');
  await tools.locator('button[data-tool-type="ruler"]').click();
  await page.keyboard.press('Escape');
  await expect(widget(page, 'ruler').locator('.read')).toHaveText('Mesure : 7,4 cm (74 mm)');

  // a widget's settings: the labels and choices come from the tool's data
  await widget(page, 'timer').hover();
  await page.getByRole('button', { name: 'Paramètres de Minuterie' }).click();
  const panel = page.getByRole('dialog', { name: "Paramètres de l'outil" });
  await expect(panel.getByText('Son à la fin')).toBeVisible();
  await panel.getByRole('button', { name: 'Annuler' }).click();

  // Quick find matches French names without their accents
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Trouver' }).fill('regle');
  await expect(page.getByRole('option', { name: /Règle/ }).first()).toBeVisible();
  await page.keyboard.press('Escape');

  // and back to English
  await page.getByRole('button', { name: 'Retour à toutes les piles' }).click();
  await page.getByRole('button', { name: 'Paramètres' }).first().click();
  await page.getByLabel('Langue').selectOption('en-CA');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-CA');
});

test('a starter template in French', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await page.getByLabel('Language').selectOption('fr-CA');
  await page.getByRole('button', { name: 'Mes piles' }).first().click();
  await page.getByRole('button', { name: /Causerie du matin/ }).click();
  await expect(page.locator('.stack-tabs')).toContainText('Bienvenue');
  await expect(widget(page, 'text').first().getByRole('textbox')).toHaveValue(/^Bonjour tout le monde!/);
  await expect(widget(page, 'timer').first()).toContainText('Travail du matin');
});
