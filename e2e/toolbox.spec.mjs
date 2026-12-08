// Teacher workflows from the classroom tool review, starting at the public launcher.
import { test, expect } from '@playwright/test';
import { drag, restoreWorkspaceBackup, settle, widget } from './helpers.mjs';

const groups = { Games: ['random-number', 'dice', 'letter-grid'], Math: ['teaching-clock', 'number-line', 'fraction-strips', 'base-ten'], 'Your class': ['timer', 'participation', 'grow-tree'] };
const types = Object.values(groups).flat();
async function launch(page, name) {
  await page.goto('/');
  await page.getByRole('link', { name, exact: true }).click();
}

test('the home screen offers the reviewed tools in three groups, on a phone and in French', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  const cards = page.locator('main a[href*="solo="]');
  await expect(cards).toHaveCount(10);
  for (const [name, expected] of Object.entries(groups)) {
    const group = page.getByRole('region', { name });
    expect(await group.locator('a[href*="solo="]').evaluateAll(links => links.map(a => new URL(a.href).searchParams.get('solo')))).toEqual(expected);
  }
  // every tool shows a picture of itself, and the pictures load (they load as they scroll into view)
  for (const img of await page.locator('main img').all()) await img.scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('main img').evaluateAll(imgs => imgs.filter(i => i.complete && i.naturalWidth > 0).length), { timeout: 10000 }).toBe(10);
  await expect(page.locator('main input, main textarea, [role="dialog"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(page.getByRole('heading', { name: 'Outils de classe' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Votre classe' })).toBeVisible();
  await page.getByRole('link', { name: 'Grille de lettres' }).click();
  await expect(page.locator('.letters li')).toHaveCount(16);
  await expect(page.getByRole('button', { name: 'Mélanger les lettres' })).toBeVisible();
  await page.getByRole('link', { name: /Tous les outils de classe/ }).click();
  await expect(page.getByRole('heading', { name: 'Outils de classe' })).toBeVisible();
});

test('bingo resumes a round and marks all 100 draws exactly once', async ({ page }) => {
  await launch(page, 'Random number');
  const w = widget(page, 'random-number'), draw = w.getByRole('button', { name: 'Pick a number' });
  await expect(w.getByRole('checkbox', { name: 'No repeats' })).toBeChecked();
  await expect(w.locator('.number-board li')).toHaveCount(100);
  const calls = [];
  for (let i = 0; i < 16; i++) {
    await draw.click();
    calls.push(Number(await w.locator('.ball').textContent()));
  }
  await page.getByRole('link', { name: /All classroom tools/ }).click();
  await page.getByRole('link', { name: 'Random number', exact: true }).click();
  await expect(w.locator('li.called')).toHaveCount(16);
  await expect(w.locator('.latest')).toHaveText(String(calls.at(-1)));
  // Finish the round with rapid consecutive taps, allowing Vue to render each call.
  const rest = await draw.evaluate(async button => {
    const numbers = [];
    for (let i = 16; i < 100; i++) {
      button.click();
      await new Promise(resolve => requestAnimationFrame(resolve));
      numbers.push(Number(document.querySelector('.ball').textContent));
    }
    return numbers;
  });
  expect([...calls, ...rest].sort((a, b) => a - b)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
  await expect(w.locator('li.called')).toHaveCount(100);
  await expect(draw).toBeDisabled();
  await w.getByRole('button', { name: 'Start again' }).click();
  await expect(w.locator('li.called')).toHaveCount(0);
  await expect(draw).toBeEnabled();
  await w.getByLabel('From', { exact: true }).fill('-1');
  await w.getByLabel('From', { exact: true }).press('Tab');
  await w.getByLabel('to', { exact: true }).fill('1');
  await w.getByLabel('to', { exact: true }).press('Tab');
  await expect(w.locator('.number-board li')).toHaveText(['−1', '0', '1']);
});

test('the minute hand crosses twelve and the answer stays hidden until the teacher reveals it', async ({ page }, testInfo) => {
  await page.clock.setFixedTime(new Date(2026, 8, 15, 2, 50));
  await launch(page, 'Teaching clock');
  const w = widget(page, 'teaching-clock');
  await w.getByRole('button', { name: 'Now', exact: true }).click();
  await expect(w.locator('.digital')).toHaveText('2:50');
  await w.getByRole('button', { name: 'Hide the time' }).click();
  const face = w.locator('svg.face');
  const point = minutes => face.evaluate((el, m) => {
    const a = Math.PI * m / 30, p = el.createSVGPoint();
    p.x = 200 + 145 * Math.sin(a); p.y = 200 - 145 * Math.cos(a);
    const screen = p.matrixTransform(el.getScreenCTM());
    return { x: screen.x, y: screen.y };
  }, minutes);
  await drag(page, testInfo, await point(50), await point(10));
  await expect(w.locator('.digital')).toHaveCount(0);
  await w.getByRole('button', { name: 'Show the time' }).click();
  await expect(w.locator('.digital')).toHaveText('3:10');
  await w.getByRole('slider', { name: 'Minute hand' }).press('ArrowRight');
  await w.getByRole('slider', { name: 'Hour hand' }).press('ArrowLeft');
  await expect(w.locator('.digital')).toHaveText('2:15');
});

test('Add it to a stack brings the clock as the teacher set it, answer still hidden', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 8, 15, 2, 50));
  await launch(page, 'Teaching clock');
  const solo = widget(page, 'teaching-clock');
  await solo.getByRole('button', { name: 'Now', exact: true }).click();
  await expect(solo.locator('.digital')).toHaveText('2:50');
  await solo.getByRole('button', { name: 'Hide the time' }).click();
  await page.getByRole('link', { name: 'Add it to a stack' }).click();
  await expect(page.getByRole('button', { name: 'Present', exact: true })).toBeVisible();
  const placed = widget(page, 'teaching-clock');
  await expect(placed.getByRole('button', { name: 'Show the time' })).toBeVisible();
  await expect(placed.locator('.digital')).toHaveCount(0);
  await placed.getByRole('button', { name: 'Show the time' }).click();
  await expect(placed.locator('.digital')).toHaveText('2:50');
  // a second visit to the home page's tool starts from what that tool kept, not from the stack
  await settle(page);
  await page.goto('/?solo=teaching-clock');
  await expect(widget(page, 'teaching-clock').getByRole('button', { name: 'Show the time' })).toBeVisible();
});

test('a letter grid opens ready for paper play, with an optional timer and a fresh round', async ({ page }) => {
  await launch(page, 'Letter grid');
  const w = widget(page, 'letter-grid'), tiles = w.locator('.letters li');
  await expect(tiles).toHaveCount(16);
  const first = await tiles.allTextContents();
  expect(first.every(letter => /^([A-Z]|Qu)$/.test(letter))).toBe(true);
  await expect(w.getByRole('timer')).toHaveCount(0);
  await w.getByRole('button', { name: 'Start 3-minute timer' }).click();
  await expect(w.getByRole('button', { name: 'Pause timer' })).toBeVisible();
  await w.getByRole('button', { name: 'Pause timer' }).click();
  await settle(page);
  await page.reload();
  await expect(w.getByRole('button', { name: 'Resume timer' })).toBeVisible();
  await expect(tiles).toHaveText(first);
  await w.getByRole('button', { name: 'Shuffle letters' }).click();
  expect(await tiles.allTextContents()).not.toEqual(first);
  await expect(w.getByRole('timer')).toHaveCount(0);
});

test('a teacher can tally seated pupils immediately or reuse an existing class list', async ({ page }) => {
  await restoreWorkspaceBackup(page, async repo => {
    const cls = await repo.classes.create({ title: 'Division 4' });
    await repo.classLists.create({ classId: cls.id, title: 'Division 4', names: ['River', 'Kai'] });
  });
  await launch(page, 'Participation tracker');
  const w = widget(page, 'participation');
  await w.getByRole('button', { name: 'Seat 3 shared', exact: true }).click();
  await expect(w.locator('.pt-sum')).toHaveText('Contributions recorded for 1 of 24');
  await w.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(w.locator('.pt-sum')).toHaveText('Contributions recorded for 0 of 24');
  await w.getByLabel('Seats', { exact: true }).fill('6');
  await w.getByLabel('Seats', { exact: true }).press('Tab');
  await expect(w.locator('.pt-name')).toHaveCount(6);
  await w.getByRole('button', { name: 'Seat 3 shared', exact: true }).click();
  await w.getByRole('button', { name: 'Class list', exact: true }).click();
  await expect(w.getByRole('combobox', { name: 'Saved class list' }).locator('option:checked')).toHaveText('Division 4');
  await w.getByRole('button', { name: 'River shared' }).click();
  await expect(w.locator('.pt-sum')).toHaveText('Contributions recorded for 1 of 2');
  await settle(page);
  await page.reload();
  await expect(w.getByRole('button', { name: 'River shared' })).toHaveClass(/had/);
  await page.locator('.solo-bar').getByRole('button', { name: /full screen/i }).click();
  await expect(w.locator('.participation-prompt')).toBeVisible();
  await expect(page.getByText('River', { exact: true })).toHaveCount(0);
  await page.evaluate(() => document.exitFullscreen());
  await w.getByRole('button', { name: 'Numbered seats' }).click();
  await expect(w.getByRole('button', { name: 'Seat 3 shared', exact: true })).toHaveClass(/had/);
});

test('a saved agenda opens while discovery and new stacks offer only the reviewed tools', async ({ page }) => {
  await restoreWorkspaceBackup(page, async repo => {
    const { stack, screen } = await repo.stacks.create({ title: 'Friday reading' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'agenda', w: 480, h: 400, data: { title: 'Book buddies' } });
    await repo.settings.update({ prefs: { dock: ['agenda', 'word-guess'] } });
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Saved stacks' }).click();
  await expect(page.locator('.deck-card')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'My class', exact: true })).toHaveCount(0);
  await page.locator('.deck-card').filter({ hasText: 'Friday reading' }).click();
  await expect(widget(page, 'agenda')).toContainText('Book buddies');
  const dock = page.locator('.dock');
  await expect(dock.getByRole('button', { name: 'Add Teaching clock' })).toBeVisible();
  await dock.getByRole('button', { name: 'All tools' }).click();
  const buttons = page.getByRole('dialog', { name: 'All tools' }).locator('[data-tool-type]');
  expect((await buttons.evaluateAll(nodes => nodes.map(n => n.dataset.toolType))).sort()).toEqual([...types].sort());
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('Word guess');
  await expect(page.getByRole('option')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Templates', exact: true }).first().click();
  await expect(page.locator('.tc-empty')).toBeVisible();
  await page.goto('/?add=agenda');
  await expect(page.locator('.deck-card')).toHaveCount(1);
  await page.goto('/?solo=agenda');
  await expect(page.locator('.solo-missing')).toBeVisible();
});

test('an older number round keeps its repeat setting and last draw', async ({ page }) => {
  await restoreWorkspaceBackup(page, async repo => {
    const { stack, screen } = await repo.stacks.create({ title: 'Saved draws' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'random-number',
      w: 420, h: 380, data: { last: 42, used: [42, 42] } });
  });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card').first().click();
  const w = widget(page, 'random-number');
  await expect(w.getByRole('checkbox', { name: 'No repeats' })).not.toBeChecked();
  await expect(w.locator('.ball')).toHaveText('42');
  await w.getByRole('button', { name: 'Pick a number' }).click();
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(w.getByRole('checkbox', { name: 'No repeats' })).not.toBeChecked();
  await expect(w.locator('.past li')).toHaveCount(3);
});

test('daily spelling checks reopen by date and stay distinct from participation and the class display', async ({ page }) => {
  await launch(page, 'Participation tracker');
  const tracker = widget(page, 'participation');
  const daily = tracker.getByRole('button', { name: 'Daily tasks' });
  await tracker.getByRole('button', { name: 'Seat 2 shared', exact: true }).click();
  await daily.click();
  await tracker.getByRole('textbox', { name: 'Task name' }).fill('Spelling');
  await tracker.getByRole('button', { name: 'Add task' }).click();
  await tracker.getByRole('checkbox', { name: 'Seat 3', exact: true }).check();
  await tracker.getByRole('textbox', { name: 'Task name' }).fill('Maths');
  await tracker.getByRole('button', { name: 'Add task' }).click();
  const seat = tracker.getByRole('checkbox', { name: 'Seat 3', exact: true });
  await expect(seat).not.toBeChecked();
  const day = tracker.getByLabel('Date', { exact: true });
  const originalDay = await day.inputValue();
  await day.fill('2020-01-01');
  await expect(seat).toHaveCount(0);
  await day.fill(originalDay);
  await tracker.getByRole('combobox', { name: 'Task', exact: true }).selectOption('Spelling');
  await expect(seat).toBeChecked();
  await settle(page);
  await page.reload();
  await tracker.getByRole('combobox', { name: 'Task', exact: true }).selectOption('Spelling');
  await expect(seat).toBeChecked();
  const download = page.waitForEvent('download');
  await tracker.getByRole('button', { name: 'Download task CSV' }).click();
  expect((await download).suggestedFilename()).toMatch(/^task-.*\.csv$/);
  await page.locator('.solo-bar').getByRole('button', { name: /full screen/i }).click();
  await expect(tracker.locator('.participation-prompt')).toBeVisible();
  await expect(seat).toHaveCount(0);
  await page.evaluate(() => document.exitFullscreen());
  await daily.click();
  await expect(tracker.locator('.pt-sum')).toHaveText('Contributions recorded for 1 of 24');
  await expect(tracker.getByRole('button', { name: 'Seat 3 shared', exact: true })).not.toHaveClass(/had/);
});

test('a teacher can reach New stack on a narrow phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto('/');
  await page.getByRole('link', { name: 'Open my stacks' }).click();
  const create = page.getByRole('button', { name: 'New stack', exact: true });
  await expect(create).toBeInViewport({ ratio: 1 });
  await create.click();
  await expect(page.getByRole('button', { name: 'Add resource' })).toBeVisible();
});

test('Grow a tree: the class finishes one by one, the tree blossoms, and the field keeps it', async ({ page }) => {
  await launch(page, 'Grow a tree');
  const w = widget(page, 'grow-tree');
  await w.getByLabel('Class size').fill('3');
  await w.getByLabel('Class size').press('Tab');
  await w.getByLabel('What the class is growing').fill('Spelling, week 12');
  await w.getByLabel('What the class is growing').press('Tab');
  const done = w.getByRole('button', { name: 'I’ve finished' });
  await done.click();
  await expect(w.getByRole('status')).toHaveText('1 of 3 finished');
  await expect(done).toBeDisabled(); // a double tap counts once
  await expect(done).toBeEnabled();
  await done.click();
  await expect(done).toBeEnabled();
  await done.click();
  await expect(w.locator('.gt-count')).toHaveText('The whole class finished!');
  await expect(done).toBeDisabled();
  await expect(w.locator('.blossoms circle').first()).toBeAttached();
  // a new tree; the first stays in the field, and no names are kept anywhere
  await w.getByRole('button', { name: 'New tree' }).click();
  await w.getByRole('button', { name: 'Field' }).click();
  await expect(w.locator('.gt-plot')).toHaveCount(2);
  await expect(w.getByRole('button', { name: 'Spelling, week 12: 3 of 3 finished' })).toBeVisible();
  await settle(page);
  await page.reload();
  await expect(widget(page, 'grow-tree').locator('.gt-plot')).toHaveCount(2);
  // projected: the class sees the tree and its button, not the teacher's controls
  await page.locator('.solo-bar').getByRole('button', { name: /full screen/i }).click();
  await expect(widget(page, 'grow-tree').getByRole('button', { name: 'I’ve finished' })).toBeVisible();
  await expect(widget(page, 'grow-tree').getByRole('button', { name: 'New tree' })).toHaveCount(0);
  await expect(widget(page, 'grow-tree').getByLabel('Class size')).toHaveCount(0);
  await page.evaluate(() => document.exitFullscreen());
});
