// @a11y: no serious or critical WCAG 2 A/AA problems on the main views (D09).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { widget, newStack, addFromCatalog } from './helpers.mjs';
import { CLASSROOM_TOOLS } from '@classroomstack/catalog';

// A fixed time of day, so time-dependent widgets (the timetable's past, current and next rows) are
// always audited in the same state.
test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(new Date(2026, 9, 14, 10, 20)); });

/** Serious or critical problems on the page (or inside `include`), as readable lines; '' when none. */
async function problems(page, { include = null } = {}) {
  let axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  if (include) axe = axe.include(include);
  const r = await axe.analyze();
  const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  return bad.map((v) => `${v.impact} ${v.id}: ${v.help}\n` + v.nodes.map((n) => '   ' + n.target.join(' ') + ' :: ' + (n.any[0] && n.any[0].message || '')).join('\n')).join('\n');
}
async function audit(page, name, opts) {
  const found = await problems(page, opts);
  expect(found, `${name}:\n${found}`).toBe('');
}

test('@a11y home (first run) and home with a stack', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Classroom tools' })).toBeVisible();
  await audit(page, 'tool launcher');
  await newStack(page);
  await addFromCatalog(page, 'teaching-clock');
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await audit(page, 'home with a stack');
});

test('@a11y a stack with many widgets, and presenting', async ({ page }) => {
  test.setTimeout(240_000); // every offered tool (61) on one screen, audited twice
  await newStack(page);
  for (const tool of CLASSROOM_TOOLS) await addFromCatalog(page, tool.type);
  await audit(page, 'stack view');
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await audit(page, 'presenting');
});

test('@a11y templates and settings', async ({ page }) => {
  await page.goto('/?workspace');
  await page.getByRole('button', { name: 'Templates' }).click();
  await expect(page.getByRole('heading', { name: 'Templates' })).toBeVisible();
  await audit(page, 'templates');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await audit(page, 'settings');
});

async function tabTo(page, text, { exact = false, max = 80, back = false } = {}) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
    const name = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return ''; // focus passing through the page itself
      // only controls: Firefox also stops on scrollable areas, whose text includes the buttons inside
      if (!el.matches('button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="option"]')) return '';
      return (el.getAttribute('aria-label') || el.textContent || '').trim();
    });
    if (exact ? name === text : name.includes(text)) return;
  }
  throw new Error(`could not reach "${text}" with the Tab key`);
}

test('@a11y keyboard only: make a stack, add a clock, present and stop', async ({ page }) => {
  await page.goto('/?workspace');
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await tabTo(page, 'New stack', { exact: true });
  await page.keyboard.press('Enter');
  await expect(page.locator('.stack-tabs')).toBeVisible();
  await tabTo(page, 'Add Teaching clock');
  await page.keyboard.press('Enter');
  await expect(widget(page, 'teaching-clock')).toBeVisible();
  // back up to the top bar (Firefox moves on into its own toolbar after the page's last control)
  await tabTo(page, 'Present', { exact: true, back: true }); // not "Presenter view"
  await page.keyboard.press('Enter');
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.stack-view.presenting')).toHaveCount(0);
});

test('@a11y quick find with results', async ({ page }) => {
  await newStack(page);
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Find' }).fill('time');
  await expect(page.getByRole('dialog', { name: 'Quick find' }).getByRole('option').first()).toBeVisible();
  await audit(page, 'quick find');
});

for (const tool of CLASSROOM_TOOLS) {
  test(`@a11y standalone ${tool.name}`, async ({ page }) => {
    await page.goto('/?solo=' + tool.type);
    await expect(widget(page, tool.type).locator('.widget-body > :not(.wl)').first()).toBeVisible();
    await audit(page, tool.name);
  });
}

test('@a11y participation class list and roster editor', async ({ page }) => {
  await page.goto('/?solo=participation');
  await page.getByRole('button', { name: 'Class list', exact: true }).click();
  await page.getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen\nChloé');
  await audit(page, 'class list editor');
  await page.getByRole('button', { name: 'Save students' }).click();
  // with names, it opens on the done list
  await expect(page.getByRole('button', { name: 'Ben', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ben', exact: true }).click();
  await audit(page, 'done list with names');
  await page.getByRole('button', { name: 'Turns', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ben shared' })).toBeVisible();
  await audit(page, 'participation with names');
});

test('@a11y one tool on its own, with its settings open, and a tool that is not there', async ({ page }) => {
  await page.goto('/?solo=teaching-clock');
  await expect(page.locator('.solo-widget[data-widget-type="teaching-clock"]')).toBeVisible();
  await audit(page, 'a tool on its own');
  await page.getByRole('button', { name: 'Settings for Teaching clock' }).click();
  await expect(page.getByRole('dialog', { name: 'Tool settings' })).toBeVisible();
  await audit(page, 'its settings');
  await page.goto('/?solo=no-such-tool');
  await audit(page, 'a tool that is not there');
});
