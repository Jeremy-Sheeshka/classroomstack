// One test per view; each saves the view at every width. Demo data uses made-up names only.
import { test, expect } from '@playwright/test';
import { restoreWorkspaceBackup } from '../e2e/helpers.mjs';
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
  await restoreWorkspaceBackup(page, async repo => {
    const cls = await repo.classes.create({ title: 'Division 4' });
    const { stack, screen } = await repo.stacks.create({ title: 'Telling time', classId: cls.id });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'teaching-clock', w: 660, h: 400 });
    await repo.templates.save(stack.id, { name: 'Telling time' });
  });
  await page.goto('/?workspace');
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

async function catalog(page, { dir, french = false }) {
  const L = french ? { newStack: 'Nouvelle pile', allTools: 'Tous les outils', del: 'Supprimer' } : { newStack: 'New stack', allTools: 'All tools', del: 'Delete' };
  mkdirSync(`${OUT}/${dir}`, { recursive: true });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/?workspace');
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
