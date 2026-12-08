// Wave 9 (the interface review): All tools from the keyboard, resizing without dragging, and reduced
// motion from Settings reaching the whole page.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { newStack, widget, settle } from './helpers.mjs';

/** No serious or critical WCAG 2 A/AA problems on the page as it is now (as a11y.spec.mjs checks). */
async function audit(page, name) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id}: ${v.help} ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`).join('\n'), name).toBe('');
}

async function addTool(page, name) {
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name, exact: true }).click();
}

test('All tools opens with its search ready, closes with Escape or a click elsewhere, and gives focus back', async ({ page }) => {
  await newStack(page);
  const button = page.getByRole('button', { name: 'All tools' });
  const panel = page.getByRole('dialog', { name: 'All tools' });
  await button.click();
  await expect(panel.getByRole('textbox', { name: 'Find a tool' })).toBeFocused();
  await page.keyboard.type('tree');
  await expect(panel.locator('[data-tool-type="grow-tree"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(button).toBeFocused();
  await button.click();
  await expect(panel).toBeVisible();
  await page.mouse.click(700, 300);
  await expect(panel).toHaveCount(0);
});

test('a tool gets bigger and smaller without dragging its corner: the toolbar or + and −', async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Teaching clock');
  const w = widget(page, 'teaching-clock');
  const start = await w.boundingBox();
  await w.hover();
  await page.getByRole('button', { name: 'Make Teaching clock bigger' }).click();
  await expect.poll(async () => (await w.boundingBox()).width).toBeGreaterThan(start.width * 1.15);
  await page.getByRole('button', { name: 'Make Teaching clock smaller' }).click();
  await page.getByRole('button', { name: 'Make Teaching clock smaller' }).click();
  await expect.poll(async () => (await w.boundingBox()).width).toBeLessThan(start.width * 0.9);
  // with the keyboard, once it's selected
  const small = await w.boundingBox();
  await w.click({ position: { x: 6, y: 6 } });
  await page.keyboard.press('+');
  await expect.poll(async () => (await w.boundingBox()).width).toBeGreaterThan(small.width * 1.15);
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect.poll(async () => (await widget(page, 'teaching-clock').boundingBox()).width).toBeGreaterThan(small.width * 1.15);
});

test('Less motion in Settings reaches the whole page, and Follow this computer follows it', async ({ page }) => {
  await page.goto('/?workspace');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/\bcalm\b/);
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByLabel(/Motion/).selectOption('on');
  await expect(html).toHaveClass(/\bcalm\b/);
  await page.getByLabel(/Motion/).selectOption('system');
  await expect(html).not.toHaveClass(/\bcalm\b/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(html).toHaveClass(/\bcalm\b/);
});

test('@a11y a tool\'s toolbar and settings, All tools, keyboard shortcuts, the Library, and the join page on a phone', async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Teaching clock');
  await widget(page, 'teaching-clock').hover();
  await audit(page, "a tool's toolbar");
  await page.getByRole('button', { name: 'All tools' }).click();
  await audit(page, 'All tools, open');
  await page.keyboard.press('Escape');
  // the settings panel takes the keyboard's focus, and Escape closes it
  await widget(page, 'teaching-clock').hover();
  await page.getByRole('button', { name: 'Settings for Teaching clock' }).click();
  const settings = page.getByRole('dialog', { name: 'Tool settings' });
  await expect(settings.locator('input, select, textarea').first()).toBeFocused();
  await audit(page, 'tool settings');
  await page.keyboard.press('Escape');
  await expect(settings).toHaveCount(0);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await audit(page, 'keyboard shortcuts');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.getByRole('button', { name: 'Library', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible();
  await audit(page, 'the Library');
  // the students' page, on a small phone: readable, and nothing runs off the side
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/join/');
  await expect(page.getByRole('heading', { name: 'Join a lesson' })).toBeVisible();
  await audit(page, 'the join page on a phone');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a tool's toolbar stays whole beside the board's right edge, Delete and all", async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Teaching clock');
  const w = widget(page, 'teaching-clock');
  await w.click({ position: { x: 6, y: 6 } });
  for (let i = 0; i < 120; i++) await page.keyboard.press('Shift+ArrowRight');
  await settle(page);
  await w.hover();
  const bar = await page.locator('.widget-toolbar').boundingBox();
  const view = await page.locator('.stack-view').boundingBox();
  expect(bar.x + bar.width).toBeLessThanOrEqual(view.x + view.width);
  await page.getByRole('button', { name: 'Delete Teaching clock' }).click();
  await expect(w).toHaveCount(0);
});

test('dialogs give the keyboard back to what opened them: the shortcuts, Quick find, the class list', async ({ page }) => {
  await page.goto('/?workspace');
  const opener = page.getByRole('button', { name: 'New stack' }).first();
  await opener.focus();
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('combobox', { name: 'Find' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  // the class list: its box takes the keyboard once the saved names are in, and gives it back on Cancel
  await opener.click();
  await page.getByRole('button', { name: 'Add Participation tracker', exact: true }).click();
  const tracker = widget(page, 'participation');
  await tracker.getByRole('button', { name: 'Class list', exact: true }).click();
  const add = tracker.getByRole('button', { name: 'Add students' });
  await add.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Student names, one per line')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(add).toBeFocused();
});

test("a screen's menu opens whole below its tab; a full tab strip keeps the current screen in view, fades where there's more, and scrolls with the wheel", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await newStack(page);
  const add = page.getByRole('button', { name: 'Add screen', exact: true });
  await add.click();
  // the menu: below the strip, Delete screen not covered by anything, Escape back to the ⋯ button
  const more = page.locator('.stack-tab.active .tab-more');
  await more.click();
  const del = page.getByRole('button', { name: 'Delete screen' });
  await expect(del).toBeVisible();
  const strip = await page.locator('.stack-tabs').boundingBox();
  expect((await del.boundingBox()).y).toBeGreaterThanOrEqual(strip.y + strip.height);
  expect(await del.evaluate((el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el; })).toBe(true);
  await page.keyboard.press('Escape');
  await expect(del).toHaveCount(0);
  await expect(more).toBeFocused();
  // the stack's own menu: a press elsewhere closes it, and Escape gives focus back
  const options = page.getByRole('button', { name: 'Stack options' });
  await options.click();
  await expect(page.getByRole('button', { name: 'Duplicate stack' })).toBeVisible();
  await page.mouse.click(5, 400);
  await expect(page.getByRole('button', { name: 'Duplicate stack' })).toHaveCount(0);
  await options.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Duplicate stack' })).toHaveCount(0);
  await expect(options).toBeFocused();
  // five more screens: the newest is current and in view, with more to its left
  for (let i = 0; i < 5; i++) await add.click();
  const scroller = page.locator('.tabs-scroll');
  await expect(scroller).toHaveClass(/more-left/);
  const tab = await page.locator('.stack-tab.active').boundingBox();
  const box = await scroller.boundingBox();
  expect(tab.x + tab.width).toBeLessThanOrEqual(box.x + box.width + 1);
  // a mouse wheel takes it back to the first screen
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -2000);
  await expect(scroller).toHaveClass(/more-right/);
  await expect(scroller).not.toHaveClass(/more-left/);
});

test('a tool moves without dragging: tap its handle, then tap the board; Escape leaves it be', async ({ page }) => {
  await newStack(page);
  await addTool(page, 'Teaching clock');
  const w = widget(page, 'teaching-clock');
  const board = await page.locator('.board').boundingBox();
  await w.hover();
  await page.locator('.wt-grip').click();
  await expect(page.getByRole('status').filter({ hasText: 'Tap where Teaching clock goes' })).toBeVisible();
  await page.mouse.click(board.x + board.width * 0.8, board.y + board.height * 0.7);
  await expect(page.locator('.place-layer')).toHaveCount(0);
  await expect.poll(async () => { const b = await w.boundingBox(); return b.x + b.width / 2; }).toBeGreaterThan(board.x + board.width * 0.7);
  const placed = await w.boundingBox();
  await w.hover();
  await page.locator('.wt-grip').click();
  await expect(page.locator('.place-layer')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.place-layer')).toHaveCount(0);
  expect(await w.boundingBox()).toEqual(placed);
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect.poll(async () => { const b = await widget(page, 'teaching-clock').boundingBox(); return b.x + b.width / 2; }).toBeGreaterThan(board.x + board.width * 0.7);
});
