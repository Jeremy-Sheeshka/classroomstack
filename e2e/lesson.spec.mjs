// Jeremy's original prototype task, using a teacher-made stack and a fictional class handout.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { widget, drag, settle } from './helpers.mjs';
import { CLASSROOM_TOOLS } from '@classroomstack/catalog';
import FRENCH from '../apps/web/src/locales/fr-CA/phrases.js';

const handout = fileURLToPath(new URL('../docs/examples/two-gardens.pdf', import.meta.url));
// A new teacher's dock: the board's own tools, then the tools most teachers reach for first (in the
// catalogue's order), then All tools.
const STARTERS = ['timer', 'name-picker', 'random-number', 'letter-grid', 'teaching-clock', 'participation'];
const starters = CLASSROOM_TOOLS.filter((t) => STARTERS.includes(t.type));
const copies = {
  en: {
    newStack: 'New stack', resource: 'Add resource', tools: ['Draw', 'Text', ...starters.map((t) => t.name)],
    addGrid: 'Add Letter grid', addClock: 'Add Teaching clock', more: 'All tools', change: 'Change', untitled: 'Untitled stack',
    addScreen: 'Add screen', first: 'Screen 1', second: 'Screen 2', earlier: 'Move screen earlier',
    later: 'Move screen later', present: 'Present', back: 'Back to all stacks',
    resume: 'Continue where you left off', open: 'Open', pick: 'Choose', title: 'Garden beds', namePrompt: 'Name this stack',
  },
  fr: {
    newStack: 'Nouvelle pile', resource: 'Ajouter une ressource', tools: ['Dessiner', 'Texte', ...starters.map((t) => FRENCH[t.name])],
    addGrid: 'Ajouter Grille de lettres', addClock: "Ajouter Horloge d'apprentissage", more: 'Tous les outils', change: 'Changer', untitled: 'Pile sans titre',
    addScreen: 'Ajouter un écran', first: 'Écran 1', second: 'Écran 2', earlier: 'Avancer l’écran dans la pile',
    later: 'Reculer l’écran dans la pile', present: 'Présenter', back: 'Retour à toutes les piles',
    resume: 'Reprendre là où vous étiez', open: 'Ouvrir', pick: 'Choisir', title: 'Deux jardins', namePrompt: 'Nom de cette pile',
  },
};

for (const [lang, c] of Object.entries(copies)) {
  test(`own PDF, letter grid and screen order survive an offline return (${lang})`, async ({ page, context }, info) => {
    test.setTimeout(75_000); // includes the first offline installation and two PDF renders
    const button = (name) => page.getByRole('button', { name, exact: true });
    await page.goto('/');
    if (lang === 'fr') await button('Français').click();
    await page.getByRole('link', { name: lang === 'fr' ? 'Ouvrir mes piles' : 'Open my stacks' }).click();
    await button(c.newStack).click();
    await expect(page.locator('.dock-tile span:not(.icon)')).toHaveText([c.resource, ...c.tools, c.more]);
    // On projectors and desktop screens the labels should be legible without scrolling the dock.
    await expect.poll(() => page.locator('.dock-row').evaluate((row) => row.scrollWidth - row.clientWidth)).toBeLessThanOrEqual(1);
    const desktop = page.viewportSize();
    // On a phone the dock scrolls on its own; the page itself never scrolls sideways.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    const dock = await page.locator('.dock').boundingBox();
    expect(dock.x).toBeGreaterThanOrEqual(0);
    expect(dock.x + dock.width).toBeLessThanOrEqual(390);
    await page.setViewportSize(desktop);
    await expect(page.locator('.stack-name')).toHaveText(c.untitled);
    // the name is edited where it sits
    await page.locator('.stack-name').click();
    await page.getByRole('textbox', { name: c.namePrompt }).fill(c.title);
    await page.keyboard.press('Enter');
    await expect(page.locator('.stack-name')).toHaveText(c.title);
    await expect(page.locator('.stack-name')).toBeFocused();

    await button(c.resource).click();
    await expect(page.getByRole('dialog', { name: new RegExp(c.first) })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button(c.resource)).toBeFocused();
    await expect(page.locator('.widget')).toHaveCount(0);
    await button(c.resource).click();
    await page.getByRole('dialog').locator('input[type=file]').setInputFiles(handout);
    const pdf = widget(page, 'pdf'), grid = widget(page, 'letter-grid');
    await expect(pdf.locator('canvas.page')).toBeVisible();
    await button(c.addGrid).click();
    await expect(grid.locator('.letters li')).toHaveCount(16);
    const letters = await grid.locator('.letters li').allTextContents();
    const fileBox = await pdf.boundingBox(), box = await grid.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(fileBox.x + fileBox.width);
    const grip = { x: box.x + box.width / 2, y: box.y + 7 };
    await drag(page, info, grip, { x: grip.x, y: grip.y + 75 });
    await expect.poll(async () => (await grid.boundingBox()).y).toBeGreaterThan(box.y + 40);
    const placement = await grid.evaluate((el) => [el.style.left, el.style.top]);

    await button(c.addScreen).click();
    await expect(button(c.second)).toHaveAttribute('aria-current', 'page');
    await expect(pdf).toHaveCount(0);
    // The imported file is also available from the Library in this same picker.
    await button(c.resource).click();
    await page.getByRole('dialog').getByRole('button', { name: c.pick + ': two-gardens.pdf' }).click();
    await expect(pdf.locator('canvas.page')).toBeVisible();
    await button(c.addClock).click();
    await page.locator('.stack-tab.active .tab-more').click();
    await expect(button(c.later)).toBeDisabled();
    await button(c.earlier).press('Enter');
    // the moved screen leads now, and its default name follows its place, like a slide number
    await expect(page.locator('.stack-tab .n').first()).toHaveAttribute('aria-label', c.first);
    await expect(button(c.first)).toHaveAttribute('aria-current', 'page');
    await expect(widget(page, 'teaching-clock')).toBeVisible();
    await button(c.present).click();
    await expect(widget(page, 'teaching-clock')).toBeVisible();
    await expect(pdf.locator('canvas.page')).toBeVisible();
    await expect(pdf.getByRole('button', { name: c.change, exact: true })).toHaveCount(0);
    await expect(page.locator('.dock')).toHaveCount(0);
    await page.keyboard.press('ArrowRight');
    await expect(grid).toBeVisible();
    await page.keyboard.press('Escape');
    await button(c.back).click();
    await settle(page);
    await expect(page.locator('.deck-card').filter({ hasText: c.title })).toContainText(lang === 'fr' ? '2 écrans' : '2 screens');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await context.setOffline(true);
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const resume = page.getByRole('region', { name: c.resume });
    await expect(resume).toContainText(c.title);
    await expect(resume).toContainText(c.second);
    await resume.getByRole('button', { name: c.open, exact: true }).click();
    await expect(page.locator('.stack-tab .n').first()).toHaveAttribute('aria-label', c.first);
    await expect(button(c.second)).toHaveAttribute('aria-current', 'page');
    await expect(pdf.locator('canvas.page')).toBeVisible();
    await expect(grid.locator('.letters li')).toHaveText(letters);
    expect(await grid.evaluate((el) => [el.style.left, el.style.top])).toEqual(placement);
  });
}
