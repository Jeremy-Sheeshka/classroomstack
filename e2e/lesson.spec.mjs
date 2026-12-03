// Jeremy's original prototype task, using a teacher-made stack and a fictional class handout.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { widget, drag, settle } from './helpers.mjs';

const handout = fileURLToPath(new URL('../docs/etec534/evidence/two-gardens.pdf', import.meta.url));
const copies = {
  en: {
    newStack: 'New stack', resource: 'Add resource', tools: ['Clock', 'Timer', 'Name picker'],
    addTimer: 'Add Timer', addClock: 'Add Clock', more: 'All tools', change: 'Change', untitled: 'Untitled stack',
    addScreen: 'Add screen', first: 'Screen 1', second: 'Screen 2', earlier: 'Move screen earlier',
    later: 'Move screen later', present: 'Present', back: 'Back to all stacks',
    resume: 'Continue where you left off', open: 'Open', pick: 'Choose', title: 'Garden beds',
  },
  fr: {
    newStack: 'Nouvelle pile', resource: 'Ajouter une ressource', tools: ['Horloge', 'Minuterie', 'Pige de noms'],
    addTimer: 'Ajouter Minuterie', addClock: 'Ajouter Horloge', more: 'Tous les outils', change: 'Changer', untitled: 'Pile sans titre',
    addScreen: 'Ajouter un écran', first: 'Écran 1', second: 'Écran 2', earlier: 'Avancer l’écran dans la pile',
    later: 'Reculer l’écran dans la pile', present: 'Présenter', back: 'Retour à toutes les piles',
    resume: 'Reprendre là où vous étiez', open: 'Ouvrir', pick: 'Choisir', title: 'Deux jardins',
  },
};

for (const [lang, c] of Object.entries(copies)) {
  test(`own PDF, timer and screen order survive an offline return (${lang})`, async ({ page, context }, info) => {
    test.setTimeout(75_000); // includes the first offline installation and two PDF renders
    const button = (name) => page.getByRole('button', { name, exact: true });
    await page.goto('/');
    if (lang === 'fr') {
      await button('Settings').first().click();
      await page.getByLabel('Language').selectOption('fr-CA');
      await button('Mes piles').first().click();
    }
    await expect(page.locator('.first-card')).toHaveCount(2);
    await button(c.newStack).click();
    await expect(page.locator('.dock-tile span:not(.icon)')).toHaveText([c.resource, ...c.tools, c.more]);
    // On projectors and desktop screens the labels should be legible without scrolling the dock.
    await expect.poll(() => page.locator('.dock-row').evaluate((row) => row.scrollWidth - row.clientWidth)).toBeLessThanOrEqual(1);
    const desktop = page.viewportSize();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.locator('.dock-row').evaluate((row) => row.scrollWidth - row.clientWidth)).toBeLessThanOrEqual(1);
    await page.setViewportSize(desktop);
    await expect(page.locator('.stack-name')).toHaveText(c.untitled);
    await page.locator('.stack-view .bar-more').click();
    page.once('dialog', (d) => d.accept(c.title));
    await page.locator('.stack-menu button').first().click();
    await expect(page.locator('.stack-name')).toHaveText(c.title);

    await button(c.resource).click();
    await expect(page.getByRole('dialog', { name: new RegExp(c.first) })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button(c.resource)).toBeFocused();
    await expect(page.locator('.widget')).toHaveCount(0);
    await button(c.resource).click();
    await page.getByRole('dialog').locator('input[type=file]').setInputFiles(handout);
    const pdf = widget(page, 'pdf'), timer = widget(page, 'timer');
    await expect(pdf.locator('canvas.page')).toBeVisible();
    await button(c.addTimer).click();
    await expect(timer).toBeVisible();
    const fileBox = await pdf.boundingBox(), box = await timer.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(fileBox.x + fileBox.width);
    const grip = { x: box.x + box.width / 2, y: box.y + 7 };
    await drag(page, info, grip, { x: grip.x, y: grip.y + 75 });
    await expect.poll(async () => (await timer.boundingBox()).y).toBeGreaterThan(box.y + 40);
    const placement = await timer.evaluate((el) => [el.style.left, el.style.top]);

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
    await expect(page.locator('.stack-tab .n').first()).toHaveAttribute('aria-label', c.second);
    await expect(button(c.second)).toHaveAttribute('aria-current', 'page');
    await button(c.present).click();
    await expect(widget(page, 'clock')).toBeVisible();
    await expect(pdf.locator('canvas.page')).toBeVisible();
    await expect(pdf.getByRole('button', { name: c.change, exact: true })).toHaveCount(0);
    await expect(page.locator('.dock')).toHaveCount(0);
    await page.keyboard.press('ArrowRight');
    await expect(timer).toBeVisible();
    await page.keyboard.press('Escape');
    await button(c.back).click();
    await settle(page);
    await expect(page.locator('.sd-stat').last()).toHaveText(lang === 'fr' ? '4 outils' : '4 tools');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await context.setOffline(true);
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const resume = page.getByRole('region', { name: c.resume });
    await expect(resume).toContainText(c.title);
    await expect(resume).toContainText(c.first);
    await resume.getByRole('button', { name: c.open, exact: true }).click();
    await expect(page.locator('.stack-tab .n').first()).toHaveAttribute('aria-label', c.second);
    await expect(button(c.first)).toHaveAttribute('aria-current', 'page');
    await expect(pdf.locator('canvas.page')).toBeVisible();
    await expect(timer).toBeVisible();
    expect(await timer.evaluate((el) => [el.style.left, el.style.top])).toEqual(placement);
  });
}
