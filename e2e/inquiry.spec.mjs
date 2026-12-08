// The shared explanation is a normal, reusable stack. This exercise needs only one browser.
import { test, expect } from '@playwright/test';
import { openPaperBridge, settle, widget } from './helpers.mjs';

test('a class can start a paper bridge inquiry in French, revise its account and reopen it', async ({ page }) => {
  test.skip(true, 'The French starter lessons left the app with the December 2026 tool review; a restored lesson keeps the language it was made in.');
  await page.goto('/?workspace');
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByLabel('Language').selectOption('fr-CA');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr-CA');
  await page.getByRole('button', { name: 'Mes piles', exact: true }).first().click();
  await page.getByRole('button', { name: /Enquête sur un pont de papier/ }).first().click();
  await expect(widget(page, 'draw')).toBeVisible();
  await page.getByRole('button', { name: 'Revoir notre idée', exact: true }).press('Enter');
  const explanation = page.getByRole('textbox', { name: 'Notre idée révisée' });
  await expect(explanation).toHaveValue(/Un autre groupe a remarqué/);
  const first = page.getByRole('textbox', { name: 'Notre première idée' });
  await expect(first).toHaveValue(/Au départ/);
  const prediction = 'Avec un pli, le pont tiendra.';
  await first.fill(prediction);
  const accounts = 'Notre pont a tenu.\n\nLe nôtre a plié. Et si on déplaçait le jeton?';
  await explanation.fill(accounts);
  await explanation.press('Tab');
  await settle(page);
  await page.getByRole('button', { name: 'Retour à toutes les piles' }).click();
  await page.reload();
  const resume = page.getByRole('region', { name: 'Reprendre là où vous étiez' });
  await expect(resume).toContainText('Revoir notre idée');
  await resume.getByRole('button', { name: 'Ouvrir' }).press('Enter');
  await expect(explanation).toHaveValue(accounts);
  await expect(first).toHaveValue(prediction);
  await explanation.fill(accounts.replace('a plié', 'a cédé'));
  await explanation.press('Tab');
  await page.locator('.top-btn.present').click();
  const prompt = page.getByRole('textbox', { name: 'Comparer les essais des ponts' });
  await expect(prompt).toHaveValue(/Un autre groupe a-t-il obtenu un résultat différent/);
  expect(await prompt.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  if (process.env.CAPTURE_EVIDENCE && test.info().project.name === 'laptop') {
    await expect(page.locator('.stack-view')).toHaveClass(/idle/);
    await page.locator('.stack-canvas > .board').screenshot({ path: '.shots/evidence/bridge-revisit-fr.png' });
  }
  await explanation.fill('');
  await explanation.press('Tab');
  await settle(page);
  await page.reload();
  await page.getByRole('region', { name: 'Reprendre là où vous étiez' }).getByRole('button', { name: 'Ouvrir' }).click();
  await expect(explanation).toHaveValue('');
});

test('Continue presents the saved screen while opening the stack card starts the lesson again', async ({ page }) => {
  await openPaperBridge(page);
  const tabs = page.getByRole('navigation', { name: 'Screens', exact: true });
  const revisit = tabs.getByRole('button', { name: 'Revisit our idea', exact: true });
  await revisit.press('Space');
  await expect(revisit).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.reload();
  const resume = page.getByRole('region', { name: 'Continue where you left off' });
  await expect(resume).toContainText('Revisit our idea');
  await resume.getByRole('button', { name: 'Present' }).click();
  await expect(page.getByRole('textbox', { name: 'Compare bridge tests' })).toHaveValue(/Did another group get a different result/);
  await expect(page.getByRole('textbox', { name: 'Our revised idea' })).toBeVisible();
  await page.getByRole('button', { name: 'Exit (Esc)' }).click();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.locator('.deck-card').getByRole('button', { name: 'Open Paper bridge inquiry' }).press('Enter');
  await expect(tabs.getByRole('button', { name: 'Build a bridge', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('a removed teaching screen falls back to the first remaining screen', async ({ page, context }) => {
  await openPaperBridge(page);
  await page.getByRole('button', { name: 'Revisit our idea', exact: true }).click();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  const resume = page.getByRole('region', { name: 'Continue where you left off' });
  await expect(resume).toContainText('Revisit our idea');

  const editor = await context.newPage();
  await editor.goto('/?workspace');
  await editor.getByRole('region', { name: 'Continue where you left off' }).getByRole('button', { name: 'Open' }).click();
  await editor.getByRole('button', { name: 'Screen options for Revisit our idea' }).click();
  await editor.getByRole('button', { name: 'Delete screen', exact: true }).click();
  await expect(resume).toContainText('Build a bridge');
  await resume.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByRole('button', { name: 'Build a bridge', exact: true })).toHaveAttribute('aria-current', 'page');
});
