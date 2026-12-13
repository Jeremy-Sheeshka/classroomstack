// From the tool launcher to the board. Use real finger taps on the touch project.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { widget, settle, newStack } from './helpers.mjs';

const tap = (info, target) => info.project.use.hasTouch ? target.tap() : target.click();
const button = (area, name) => area.getByRole('button', { name, exact: true });

test('filters work together on the launcher, with an empty state and unaccented French', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Compact view').click();
  await expect(button(page, 'Compact view')).toHaveAttribute('aria-pressed', 'true');
  await settle(page);
  await page.reload();
  await expect(button(page, 'Compact view')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('a.tool img')).toHaveCount(0);
  await page.getByLabel('Tool group').selectOption('math');
  await page.getByLabel('Find a tool', { exact: true }).last().fill('fraction');
  await expect(page.getByRole('link', { name: 'Fraction strips' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Timer', exact: true })).toHaveCount(0);
  await page.getByRole('textbox').fill('no such tool');
  await expect(page.getByText(/No tool matches/)).toBeVisible();
  await button(page, 'Clear filters').first().click();
  await expect(page.getByRole('link', { name: 'Timer', exact: true })).toBeVisible();
  await button(page, 'Français').click();
  await expect(page.getByRole('heading', { name: 'Outils de classe' })).toBeVisible();
  await page.getByRole('textbox').fill('geoplan');
  await expect(page.locator('a[href*="solo=geoboard"]')).toBeVisible();
});

test('build, pair, rearrange, jump, type and resume without crossing lessons', async ({ page }, info) => {
  await newStack(page);
  await page.goto('/');
  const press = target => tap(info, target);
  await press(page.getByRole('link', { name: 'Build a stack' }));
  const dialog = page.getByRole('dialog', { name: 'Build a stack' });
  await expect(button(dialog, 'Create stack')).toBeDisabled();
  await dialog.getByLabel('Stack name (optional)').fill('Write and share');
  await press(button(dialog, 'Timer'));
  await press(button(dialog, 'Add a tool beside Timer'));
  await dialog.getByRole('textbox', { name: 'Find a tool' }).fill('Text');
  await press(button(dialog, 'Text'));
  await press(button(dialog, 'Clear filters'));
  await press(button(dialog, 'Dice'));
  await press(button(dialog, 'Groups'));
  await press(button(dialog, 'Remove Groups from screen 3'));
  await press(button(dialog, 'Move screen 2 earlier'));
  await press(button(dialog, 'Create stack'));
  await expect(widget(page, 'dice')).toBeVisible();
  await press(button(page, 'Present'));
  await expect(button(page, 'Previous screen')).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await expect(widget(page, 'dice')).toBeVisible();
  await press(button(page, 'Choose a screen, 1 of 2'));
  await press(page.getByRole('dialog', { name: 'Screens' }).getByRole('button', { name: /Timer \+ Text/ }));
  const text = widget(page, 'text').locator('textarea');
  await text.pressSequentially('Write a sentence about birds.');
  await text.press('ArrowLeft');
  await expect(text).toHaveValue('Write a sentence about birds.');
  await expect(widget(page, 'timer')).toBeVisible();
  const left = await widget(page, 'timer').boundingBox(), right = await widget(page, 'text').boundingBox();
  expect(left.x + left.width).toBeLessThan(right.x);
  await page.keyboard.press('Escape');
  await settle(page);
  await page.reload();
  await press(button(page.getByRole('region', { name: 'Continue where you left off' }), 'Open'));
  await expect(text).toHaveValue('Write a sentence about birds.');
});

test('@a11y an editable sample fits its text on the board, including after resizing', async ({ page }, info) => {
  await page.goto('/?workspace&build');
  await button(page.getByRole('dialog', { name: 'Build a stack' }), 'Try a fractions lesson').click();
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(audit.violations.filter(v => ['critical', 'serious'].includes(v.impact))).toEqual([]);
  await button(page, 'Create stack').click();
  await expect(widget(page, 'fraction-strips')).toBeVisible();
  await tap(info, button(page, 'Present'));
  const text = widget(page, 'text').locator('textarea');
  await expect(text).toHaveValue(/one half/);
  const fits = () => text.evaluate(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth);
  await expect.poll(fits).toBe(true);
  // Chromium cannot resize a native full-screen window. Switch displays
  // between presentations and verify the same lesson at the second size.
  await tap(info, button(page, 'Exit (Esc)'));
  await expect(button(page, 'Present')).toBeVisible();
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.setViewportSize({ width: 1024, height: 768 });
  await tap(info, button(page, 'Present'));
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await expect.poll(fits).toBe(true);
  await tap(info, button(page, 'Next screen'));
  await expect(widget(page, 'fraction-circles')).toBeVisible();
  await tap(info, button(page, 'Next screen'));
  await expect(text).toHaveValue(/partner/);
  await expect.poll(fits).toBe(true);
  await expect(widget(page, 'timer')).toContainText('02:00');
});

test('a teacher can fit two tools without dragging and undo the arrangement', async ({ page }) => {
  await newStack(page);
  await button(page, 'Add Timer').click();
  await button(page, 'Add Teaching clock').click();
  const timer = widget(page, 'timer');
  const initial = await timer.evaluate(el => el.style.width);
  await page.locator('.stack-tab.active .tab-more').click();
  await button(page, 'Fit tools to screen').click();
  await expect.poll(() => timer.evaluate(el => el.style.width)).toBe('752px');
  await button(page, 'Undo').click();
  await expect.poll(() => timer.evaluate(el => el.style.width)).toBe(initial);
});

test('narrow French builder can be cancelled without creating anything', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await button(page, 'Français').click();
  await page.getByRole('link', { name: 'Composer une pile' }).click();
  const dialog = page.getByRole('dialog', { name: 'Composer une pile' });
  await button(dialog, 'Essayer une leçon sur les fractions').click();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.deck-card')).toHaveCount(0);
});

test('@offline build, teach and resume a new stack after disconnecting', async ({ page, context }) => {
  test.setTimeout(75000); // install the offline copy first
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Classroom tools' })).toBeVisible();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  try {
    await page.getByRole('link', { name: 'Build a stack' }).click();
    const dialog = page.getByRole('dialog', { name: 'Build a stack' });
    await button(dialog, 'Try a fractions lesson').click();
    await button(dialog, 'Create stack').click();
    await button(page, 'Present').click();
    await button(page, 'Next screen').click();
    await expect(widget(page, 'fraction-circles')).toBeVisible();
    await page.keyboard.press('Escape');
    await settle(page);
    await page.reload();
    const resume = page.getByRole('region', { name: 'Continue where you left off' });
    await expect(resume).toContainText('Fraction circles');
    await button(resume, 'Present').click();
    await expect(widget(page, 'fraction-circles')).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});
