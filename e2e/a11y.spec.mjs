// @a11y: no serious or critical WCAG 2 A/AA problems on the main views (D09).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { widget, newStack } from './helpers.mjs';
import { TOOLS } from '../packages/catalog/src/tools.js';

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
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await audit(page, 'home first run');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(widget(page, 'timer')).toBeVisible();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await audit(page, 'home with a stack');
});

test('@a11y a stack with many widgets, and presenting', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  await page.getByPlaceholder('Search templates').fill('Group work');
  await page.locator('.tc-card').filter({ has: page.getByText('Group work', { exact: true }) }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Use template' }).click();
  await expect(page.locator('.widget').first()).toBeVisible();
  await audit(page, 'stack view');
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await audit(page, 'presenting');
});

test('@a11y templates and settings', async ({ page }) => {
  await page.goto('/');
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

test('@a11y keyboard only: make a stack, add a timer, present and stop', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await tabTo(page, 'New stack', { exact: true });
  await page.keyboard.press('Enter');
  await expect(page.locator('.stack-tabs')).toBeVisible();
  await tabTo(page, 'Add Timer');
  await page.keyboard.press('Enter');
  await expect(widget(page, 'timer')).toBeVisible();
  // back up to the top bar (Firefox moves on into its own toolbar after the page's last control)
  await tabTo(page, 'Present', { exact: true, back: true }); // not "Presenter view"
  await page.keyboard.press('Enter');
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.stack-view.presenting')).toHaveCount(0);
});

test('@a11y quick find with results', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(widget(page, 'timer').first()).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Find' }).fill('time');
  await expect(page.getByRole('dialog', { name: 'Quick find' }).getByRole('option').first()).toBeVisible();
  await audit(page, 'quick find');
});

test('@a11y every tool, six to a screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'the same widgets on touch');
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 1920, height: 1080 });
  const tools = TOOLS.filter((tool) => tool.status === 'stable' && tool.launch !== false);
  const dialog = page.getByRole('dialog', { name: 'All tools' });
  const report = [];
  for (let i = 0; i < tools.length; i += 6) {
    const batch = tools.slice(i, i + 6);
    await newStack(page);
    for (const tool of batch) {
      if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'All tools' }).click();
      await dialog.locator(`button[data-tool-type="${tool.type}"]`).first().click();
      await page.keyboard.press('Escape').catch(() => {}); // close the tool list, or a file picker the tool opened
      await expect(widget(page, tool.type).first()).toBeVisible();
    }
    await page.waitForTimeout(600); // lazy widgets, fonts
    const found = await problems(page, { include: '.widget' });
    if (found) report.push(`${batch.map((tool) => tool.type).join(', ')}:\n${found}`);
  }
  expect(report.join('\n\n'), report.join('\n\n')).toBe('');
});

test('@a11y my class: every tab, with a class list', async ({ page }) => {
  test.setTimeout(90_000); // eight tabs, an audit each, and the routine editor
  await page.clock.install({ time: new Date(2026, 9, 28, 8, 0) }); // a Wednesday morning, so a routine is still to come
  await page.goto('/');
  await page.getByRole('button', { name: 'My class' }).first().click();
  await page.getByRole('button', { name: 'Make a class' }).click();
  await page.getByRole('button', { name: 'Add the class list' }).first().click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen\nChloé');
  await page.getByRole('button', { name: 'Save students' }).click();
  await page.getByRole('button', { name: 'Open the profile for Ava' }).click();
  await audit(page, 'my class: students');
  for (const name of ['Attendance', 'Behaviour and points', 'Prize store', 'Planner', 'Lessons', 'Routines', 'Progress']) {
    await page.getByRole('tab', { name, exact: true }).click();
    await page.waitForTimeout(300);
    if (name === 'Prize store') await page.getByRole('button', { name: 'Add some starter rewards' }).click();
    if (name === 'Lessons') await page.getByRole('button', { name: '+ New lesson' }).click();
    if (name === 'Routines') {
      await page.getByRole('button', { name: 'Morning arrival' }).first().click(); // a starting idea, in the editor
      await audit(page, 'my class: the routine editor');
      await page.getByRole('button', { name: 'Save routine' }).click();
      await page.locator('.rl-chip').click(); // the routines menu in the rail
    }
    await audit(page, 'my class: ' + name);
  }
});

test('@a11y one tool on its own, with its settings open, and a tool that is not there', async ({ page }) => {
  await page.goto('/?solo=timer');
  await expect(page.locator('.solo-widget[data-widget-type="timer"]')).toBeVisible();
  await audit(page, 'a tool on its own');
  await page.getByRole('button', { name: 'Settings for Timer' }).click();
  await expect(page.getByRole('dialog', { name: 'Tool settings' })).toBeVisible();
  await audit(page, 'its settings');
  await page.goto('/?solo=no-such-tool');
  await audit(page, 'a tool that is not there');
});
