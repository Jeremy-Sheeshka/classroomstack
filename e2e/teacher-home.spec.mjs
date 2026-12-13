import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { newStack, widget, settle, restoreWorkspaceBackup } from './helpers.mjs';

const button = (area, name) => area.getByRole('button', { name, exact: true });
const tap = (info, target) => info.project.use.hasTouch ? target.tap() : target.click();
async function audit(page) {
  const report = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(report.violations.filter(v => ['critical','serious'].includes(v.impact)).map(v => [v.id, v.nodes[0].target])).toEqual([]);
}

test('choose favourite tools and start in the workspace without trapping the teacher there', async ({ page }, info) => {
  await page.goto('/?workspace');
  await tap(info, button(page, 'Customize home'));
  const d = page.getByRole('dialog', { name: 'Customize home' });
  await d.getByRole('checkbox').check();
  await button(d, 'Remove Timer').click();
  await d.getByRole('textbox').fill('dice');
  await button(d, 'Dice').click();
  await audit(page);
  await button(d, 'Save changes').click();
  await expect(d).toHaveCount(0);
  await page.goto('/');
  const fav = page.getByRole('region', { name: 'Favourite tools' });
  await expect(fav.getByRole('link', { name: 'Timer' })).toHaveCount(0);
  await tap(info, fav.getByRole('link', { name: 'Dice' }));
  await expect(widget(page, 'dice')).toBeVisible();
  await page.getByRole('link', { name: /All classroom tools/ }).click();
  await expect(page.getByRole('heading', { name: 'Brain breaks' })).toBeVisible();
});

test('Teach again clears selected tools for a second class and resumes both copies independently', async ({ page }, info) => {
  await restoreWorkspaceBackup(page, async repo => { await repo.classes.create({ title: 'Division 4' }); });
  await page.goto('/?workspace&build');
  await button(page.getByRole('dialog', { name: 'Build a stack' }), 'Try a fractions lesson').click();
  await button(page, 'Create stack').click();
  await expect(page.locator('.piece.on')).toHaveCount(1);
  await widget(page, 'text').locator('textarea').fill('Compare the two models.');
  await button(page, 'Stack options').click();
  await tap(info, button(page, 'Teach again'));
  const d = page.getByRole('dialog', { name: 'Teach again' });
  await d.getByRole('combobox', { name: 'Class', exact: true }).selectOption({ label: 'Division 4' });
  await d.getByLabel('Session name').fill('Tuesday');
  await d.getByLabel('Fraction circles').uncheck();
  await audit(page);
  await button(d, 'Start new session').click();
  await expect(d).toHaveCount(0);
  await expect(page.locator('.piece.on')).toHaveCount(0);
  await expect(widget(page, 'text').locator('textarea')).toHaveValue('Compare the two models.');
  await button(page, 'Present').click();
  await button(page, 'Next screen').click();
  await expect(widget(page, 'fraction-circles')).toBeVisible();
  await page.keyboard.press('Escape');
  await settle(page);
  await button(page, 'Back to all stacks').click();
  await expect(page.locator('.deck-card')).toHaveCount(2);
  await page.locator('.deck-card').filter({ hasText: 'Equivalent fractions' }).click();
  await expect(page.locator('.piece.on')).toHaveCount(1);
  await button(page, 'Stack options').click();
  await button(page, 'Teach again').click();
  await d.getByText('Open a previous session').click();
  await d.locator('.resume', { hasText: 'Tuesday' }).click();
  await expect(widget(page, 'fraction-circles')).toBeVisible();
});

test('named forests keep targets and support quick watering for a shared goal', async ({ page }, info) => {
  await page.goto('/?solo=grow-tree');
  const tree = widget(page, 'grow-tree');
  await tree.getByLabel('Class size').fill('2');
  await button(tree, 'Tree settings').click();
  await tree.getByLabel('Between taps').selectOption('1');
  await tree.getByRole('combobox', { name: 'Count', exact: true }).selectOption('shared');
  await button(tree, 'Tree settings').click();
  const water = button(tree, 'Water the tree');
  await tap(info, water);
  await expect(water).toBeDisabled();
  await expect(water).toBeEnabled({ timeout: 4000 });
  await tap(info, water);
  await expect(tree.locator('.gt-count')).toHaveText('We reached our goal!');
  await button(tree, 'New tree').click();
  await tree.getByLabel('Target').fill('12');
  await button(tree, 'Graph').click();
  await expect(tree.locator('.gt-bar-count')).toHaveText(['2 of 2', '0 of 12']);
  await button(tree, 'Tree settings').click();
  await tree.getByLabel('New forest name').fill('Friday');
  await button(tree, 'Create').click();
  await expect(water).toBeEnabled();
  await tap(info, water);
  await settle(page);
  await page.reload();
  await button(tree, 'Graph').click();
  await expect(tree.locator('.gt-bar-count')).toHaveText(['1 of 12']);
  await button(tree, 'Tree settings').click();
  await tree.getByLabel('Class forest').selectOption({ label: 'My forest' });
  await button(tree, 'Graph').click();
  await expect(tree.locator('.gt-bar-count')).toHaveText(['2 of 2', '0 of 12']);
});

test('six plans in Templates can be adapted before teaching with the class tree', async ({ page }) => {
  await page.goto('/?workspace');
  await button(page, 'Templates').first().click();
  await expect(page.locator('.starter-grid button')).toHaveCount(6);
  await button(page, 'Independent work').click();
  await button(page, 'Create stack').click();
  await expect(widget(page, 'step-by-step')).toBeVisible();
  await button(page, 'Present').click();
  await button(page, 'Next screen').click();
  await expect(button(page, 'Water the tree')).toBeVisible();
  await expect(button(page, 'Tree settings')).toHaveCount(0);
  await button(page, 'Next screen').click();
  await expect(widget(page, 'exit-ticket')).toContainText('What did you figure out');
});

test('the learning stations starter runs without a roster', async ({ page }) => {
  await page.goto('/?workspace&build');
  await button(page, 'Learning stations').click();
  await button(page, 'Create stack').click();
  await button(page, 'Present').click();
  await button(page, 'Next screen').click();
  const stations = widget(page, 'stations');
  await expect(stations.locator('.col').first()).toContainText('Group 1');
  await button(stations, 'Start').click();
  await stations.getByRole('button', { name: /Next rotation/ }).click();
  await expect(stations.locator('.col').first()).toContainText('Group 3');
});

test('document camera is off until a teacher activates it, including after reloading', async ({ page }) => {
  await newStack(page);
  await button(page, 'Add resource').click();
  await button(page, 'Document camera').click();
  const w = widget(page, 'webcam');
  await button(w, 'Turn on the camera').click();
  await expect(w.locator('video')).toBeVisible();
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(button(w, 'Turn on the camera')).toBeVisible();
});
