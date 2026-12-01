// One test per view; each saves the view at every width. Demo data uses made-up names only.
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const OUT = '.shots';
const WIDTHS = [[1024, 768], [1366, 768], [1920, 1080]];
mkdirSync(`${OUT}/catalog`, { recursive: true });

const quiet = (page) => page.addStyleTag({ content: '.toast-host, .toasts { display: none !important; }' });
async function shoot(page, name, setup, { fullPage = false } = {}) {
  for (const [width, height] of WIDTHS) {
    await page.setViewportSize({ width, height });
    if (setup) await setup();
    await page.waitForTimeout(500); // fonts, transitions
    await page.screenshot({ path: `${OUT}/${name}-${width}x${height}.png`, fullPage });
  }
}
async function seed(page) {
  await page.goto('/');
  await quiet(page);
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(page.locator('.widget').first()).toBeVisible();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.getByRole('button', { name: 'New class' }).first().click();
  await page.goto('/');
  await quiet(page);
}

test('home-first-run', async ({ page }) => {
  await page.goto('/');
  await quiet(page);
  await shoot(page, 'home-first-run');
});

test('home', async ({ page }) => {
  await seed(page);
  await shoot(page, 'home');
});

test('stack', async ({ page }) => {
  await seed(page);
  await page.locator('.deck-card').first().click();
  await shoot(page, 'stack');
});

test('presenting', async ({ page }) => {
  await seed(page);
  await page.locator('.deck-card').first().click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await shoot(page, 'presenting');
});

test('quick-find', async ({ page }) => {
  await seed(page);
  await page.locator('.deck-card').first().click();
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Find' }).fill('time');
  await shoot(page, 'quick-find');
});

test('all-tools', async ({ page }) => {
  await seed(page);
  await page.locator('.deck-card').first().click();
  await page.getByRole('button', { name: 'All tools' }).click();
  await shoot(page, 'all-tools');
});

test('templates', async ({ page }) => {
  await seed(page);
  await page.getByRole('button', { name: 'Templates' }).click();
  await shoot(page, 'templates');
});

test('settings', async ({ page }) => {
  await seed(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await shoot(page, 'settings', null, { fullPage: true });
});

// Routines (W6-02): a Wednesday morning, with three routines made from the starting ideas.
async function routinesSeed(page, { clock = true } = {}) {
  if (clock) await page.clock.install({ time: new Date(2026, 9, 28, 8, 30) });
  page.on('dialog', (d) => d.accept());
  await seed(page);
  await page.getByRole('button', { name: 'My class' }).first().click();
  const make = page.getByRole('button', { name: 'Make a class' });
  await expect(make.or(page.getByRole('tab', { name: 'Routines' }))).toBeVisible(); // whichever shows first: no race
  if (await make.isVisible()) await make.click();
  await page.getByRole('tab', { name: 'Routines' }).click();
  for (const [i, idea] of ['Morning arrival', 'Tidy-up before a break', 'Home time'].entries()) {
    if (i === 0) await page.getByRole('button', { name: idea }).first().click(); // the cards shown with no routines yet
    else { await page.getByRole('button', { name: /Start from an idea/ }).click(); await page.getByRole('menuitem', { name: new RegExp('^' + idea) }).click(); }
    await page.getByRole('button', { name: 'Save routine' }).click();
    await expect(page.locator('.card').filter({ hasText: idea })).toBeVisible();
  }
}

test('routines', async ({ page }) => {
  await routinesSeed(page);
  await shoot(page, 'routines', null, { fullPage: true });
});

test('routine-editor', async ({ page }) => {
  await routinesSeed(page);
  await page.locator('.card').filter({ hasText: 'Tidy-up before a break' }).getByRole('button', { name: 'Edit' }).click();
  await shoot(page, 'routine-editor');
});

// The real clock here (Try it now works at any time): a routine's message, its music, and a quick timer.
test('routine-overlays', async ({ page }) => {
  await routinesSeed(page, { clock: false });
  await page.locator('.card').filter({ hasText: 'Morning arrival' }).getByRole('button', { name: /Try it now/ }).click();
  await page.getByRole('button', { name: 'My stacks' }).first().click();
  await page.locator('.deck-card').first().click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await page.keyboard.press('5');
  await expect(page.getByRole('timer')).toBeVisible();
  await shoot(page, 'routine-overlays');
});

/** Every tool alone on a screen at its default size, cropped to the widget, in English or French. */
async function catalog(page, { dir, french = false }) {
  const L = french ? { newStack: 'Nouvelle pile', allTools: 'Tous les outils', del: 'Supprimer' } : { newStack: 'New stack', allTools: 'All tools', del: 'Delete' };
  mkdirSync(`${OUT}/${dir}`, { recursive: true });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await quiet(page);
  if (french) {
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await page.getByLabel('Language').selectOption('fr-CA');
    await page.getByRole('button', { name: 'Mes piles' }).first().click();
  }
  await page.getByRole('button', { name: L.newStack }).first().click();
  await page.getByRole('button', { name: L.allTools }).click();
  const names = await page.getByRole('dialog', { name: L.allTools }).locator('button[data-tool-type]').evaluateAll((els) => els.map((e) => [e.dataset.toolType, e.querySelector('span:not(.icon)').textContent.trim()]));
  await page.keyboard.press('Escape');
  const dialog = page.getByRole('dialog', { name: L.allTools });
  for (const [type, label] of new Map(names)) {
    if (!(await dialog.isVisible())) await page.getByRole('button', { name: L.allTools }).click();
    await dialog.locator(`button[data-tool-type="${type}"]`).first().click({ timeout: 5000 });
    const w = page.locator(`.widget[data-widget-type="${type}"]`).first();
    await expect(w).toBeVisible();
    await page.waitForTimeout(400);
    await w.screenshot({ path: `${OUT}/${dir}/${type}.png` });
    // the hovered tool's own toolbar, and make sure it went: a quiet miss used to leave tools piling up
    await w.hover();
    await page.locator('.widget-toolbar').getByRole('button', { name: `${L.del} ${label}` }).click({ timeout: 3000 });
    await expect(w).toHaveCount(0);
    if (await dialog.isVisible()) await page.keyboard.press('Escape');
  }
}

test('catalog', async ({ page }) => {
  test.setTimeout(10 * 60_000); // a picture of every tool
  await catalog(page, { dir: 'catalog' });
});

test('catalog-fr', async ({ page }) => {
  test.setTimeout(10 * 60_000);
  await catalog(page, { dir: 'catalog-fr', french: true });
});
