// Teacher workflows from the classroom tool review, starting at the public launcher.
import { test, expect } from '@playwright/test';
import { drag, restoreWorkspaceBackup, settle, widget } from './helpers.mjs';
import { CLASSROOM_GROUPS } from '@classroomstack/catalog';

// the offered tools, by the heading of their group on the home screen
const groups = Object.fromEntries(CLASSROOM_GROUPS.map((g) => [g.label, g.types]));
const types = Object.values(groups).flat();
async function launch(page, name) {
  await page.goto('/');
  await page.getByRole('link', { name, exact: true }).click();
}

test('the home screen offers the reviewed tools in their groups, on a phone and in French', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  const cards = page.locator('main a.tool');
  await expect(cards).toHaveCount(types.length);
  for (const g of CLASSROOM_GROUPS) {
    const group = page.getByRole('region', { name: g.label });
    expect(await group.locator('a.tool').evaluateAll(links => links.map(a => { const q = new URL(a.href).searchParams; return q.get('solo') || q.get('add'); }))).toEqual(g.types);
    // each opens on its own, except the ones that work beside other tools: those open on a new stack
    await expect(group.locator(g.onStack ? 'a[href^="/?add="]' : 'a[href*="solo="]')).toHaveCount(g.types.length);
  }
  // every tool shows a picture of itself, and the pictures load (they load as they scroll into view)
  for (const img of await page.locator('main img').all()) await img.scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('main img').evaluateAll(imgs => imgs.filter(i => i.complete && i.naturalWidth > 0).length), { timeout: 10000 }).toBe(types.length);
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

test('in 24-hour time, the hour hand dragged past twelve turns the morning into the afternoon', async ({ page }, testInfo) => {
  await page.clock.setFixedTime(new Date(2026, 8, 15, 11, 45));
  await launch(page, 'Teaching clock');
  const w = widget(page, 'teaching-clock');
  await w.getByRole('button', { name: 'Now', exact: true }).click();
  await w.getByRole('button', { name: '24-hour time' }).click();
  await expect(w.locator('.digital')).toHaveText('11:45');
  // a point on the hour hand, at an angle round the face (0 is the 12)
  const at = (deg) => w.locator('svg.face').evaluate((el, d) => {
    const a = (Math.PI * d) / 180, p = el.createSVGPoint();
    p.x = 200 + 60 * Math.sin(a); p.y = 200 - 60 * Math.cos(a);
    const screen = p.matrixTransform(el.getScreenCTM());
    return { x: screen.x, y: screen.y };
  }, deg);
  await drag(page, testInfo, await at(352.5), await at(15));
  await expect(w.locator('.digital')).toHaveText('12:30');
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
  // with names, the tracker opens on the done list; turns are one tap away
  await expect(w.getByRole('button', { name: 'Done list', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await w.getByRole('button', { name: 'Turns', exact: true }).click();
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
    await repo.settings.update({ prefs: { dock: ['agenda', 'crossword'] } });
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
  await page.getByRole('combobox').fill('Crossword');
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

test('the done list: students tap their own names on the board, by list and by day, apart from turns', async ({ page }) => {
  await launch(page, 'Participation tracker');
  const tracker = widget(page, 'participation');
  await tracker.getByRole('button', { name: 'Seat 2 shared', exact: true }).click(); // a turn, kept apart
  await tracker.getByRole('button', { name: 'Done list', exact: true }).click();
  await expect(tracker.locator('.dl-title')).toHaveText('Who’s finished?');
  const seat = (n) => tracker.getByRole('button', { name: `Seat ${n}`, exact: true });
  await seat(3).click(); // the first tap starts today's list
  await expect(seat(3)).toHaveAttribute('aria-pressed', 'true');
  await expect(tracker.getByRole('status')).toHaveText('1 of 24 finished');
  const listName = tracker.getByRole('textbox', { name: 'List name' });
  await listName.fill('Spelling');
  await tracker.getByRole('button', { name: 'Name this list' }).click(); // names the list the class started
  await expect(tracker.locator('.dl-title')).toHaveText('Spelling');
  await listName.fill('Journals');
  await tracker.getByRole('button', { name: 'Start list' }).click();
  await expect(tracker.locator('.dl-title')).toHaveText('Journals');
  await expect(seat(3)).toHaveAttribute('aria-pressed', 'false');
  await tracker.getByRole('button', { name: 'Spelling', exact: true }).click();
  await expect(seat(3)).toHaveAttribute('aria-pressed', 'true');
  // another day has its own lists
  const day = tracker.getByLabel('Date', { exact: true });
  const originalDay = await day.inputValue();
  await day.fill('2020-01-01');
  await expect(tracker.locator('.dl-title')).toHaveText('Who’s finished?');
  await expect(seat(3)).toHaveAttribute('aria-pressed', 'false');
  await day.fill(originalDay);
  await expect(seat(3)).toHaveAttribute('aria-pressed', 'true');
  await settle(page);
  await page.reload();
  await expect(tracker.locator('.dl-title')).toHaveText('Spelling');
  await expect(seat(3)).toHaveAttribute('aria-pressed', 'true');
  const download = page.waitForEvent('download');
  await tracker.getByRole('button', { name: 'Download list (CSV)' }).click();
  expect((await download).suggestedFilename()).toMatch(/^done-.*\.csv$/);
  // on the board: the list and its names only, and a student can tap their own
  await page.locator('.solo-bar').getByRole('button', { name: /full screen/i }).click();
  await expect(tracker.locator('.dl-title')).toHaveText('Spelling');
  await expect(tracker.getByRole('button', { name: 'Download list (CSV)' })).toHaveCount(0);
  await expect(tracker.getByRole('textbox', { name: 'List name' })).toHaveCount(0);
  await seat(5).click();
  await expect(tracker.getByRole('status')).toHaveText('2 of 24 finished');
  await page.evaluate(() => document.exitFullscreen());
  await tracker.getByRole('button', { name: 'Turns', exact: true }).click();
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

test('Grow a tree: the class finishes one by one, the tree blossoms, and the forest keeps it', async ({ page }) => {
  test.setTimeout(75_000); // the button rests six seconds after each watering
  await launch(page, 'Grow a tree');
  const w = widget(page, 'grow-tree');
  await w.getByLabel('Class size').fill('3');
  await w.getByLabel('Class size').press('Tab');
  await w.getByLabel('What the class is growing').fill('Spelling, week 12');
  await w.getByLabel('What the class is growing').press('Tab');
  const done = w.getByRole('button', { name: 'Water the tree' });
  await done.click();
  await expect(w.getByRole('status')).toHaveText('1 of 3 finished');
  await expect(done).toBeDisabled(); // it rests while the tree grows, so one pupil can't water it twice
  await page.waitForTimeout(3000);
  await expect(done).toBeDisabled();
  await expect(done).toBeEnabled({ timeout: 6000 });
  await done.click();
  await expect(done).toBeEnabled({ timeout: 9000 });
  await done.click();
  await expect(w.locator('.gt-count')).toHaveText('The whole class finished!');
  await expect(done).toBeDisabled();
  await expect(w.locator('.blossoms circle').first()).toBeAttached({ timeout: 9000 }); // once it has grown
  // a new tree; the first stays in the field, and no names are kept anywhere
  await w.getByRole('button', { name: 'New tree' }).click();
  await w.getByRole('button', { name: 'Forest' }).click();
  await expect(w.locator('.gt-plot')).toHaveCount(2);
  await expect(w.getByRole('button', { name: 'Spelling, week 12: 3 of 3 finished' })).toBeVisible();
  await settle(page);
  await page.reload();
  await expect(widget(page, 'grow-tree').locator('.gt-plot')).toHaveCount(2);
  // projected: the class only grows its tree, whichever view the teacher left open; no forest, no controls
  await page.locator('.solo-bar').getByRole('button', { name: /full screen/i }).click();
  const board = widget(page, 'grow-tree');
  await expect(board.getByRole('button', { name: 'Water the tree' })).toBeVisible();
  await expect(board.locator('.gt-plot')).toHaveCount(0);
  await expect(board.getByRole('button', { name: 'New tree' })).toHaveCount(0);
  await expect(board.getByRole('button', { name: 'Forest' })).toHaveCount(0);
  await expect(board.getByLabel('Class size')).toHaveCount(0);
  await page.evaluate(() => document.exitFullscreen());
});

test('the letter grid: a round of the length chosen, then the count, and the class best kept for that length', async ({ page }) => {
  await page.clock.install();
  await restoreWorkspaceBackup(page, async repo => {
    const { stack, screen } = await repo.stacks.create({ title: 'Word hunt' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'letter-grid', w: 900, h: 560,
      data: { letters: ['R', 'O', 'P', 'E', 'A', 'Qu', 'I', 'N', 'T', 'S', 'L', 'D', 'M', 'E', 'C', 'K'] } });
  });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card').first().click();
  const w = widget(page, 'letter-grid');
  const word = w.getByRole('textbox', { name: 'A word the class found' });
  await w.locator('.round select').selectOption('1');
  await w.getByRole('button', { name: 'Start 1-minute timer' }).click();
  for (const x of ['squid', 'pine']) { await word.fill(x); await word.press('Enter'); }
  await page.clock.fastForward('01:02');
  await expect(w.locator('.result')).toContainText('Time’s up! The class found 2 words.');
  await expect(w.locator('.result')).toContainText('A new class best!');
  // another round with fewer words: the best stays, and says so
  await w.getByRole('button', { name: 'Remove PINE' }).click();
  await w.getByRole('button', { name: 'Remove SQUID' }).click();
  await w.getByRole('button', { name: 'Start 1-minute timer' }).click();
  await expect(w.locator('.result')).toHaveCount(0);
  await word.fill('rope');
  await word.press('Enter');
  await page.clock.fastForward('01:02');
  await expect(w.locator('.result')).toContainText('Time’s up! The class found 1 word.');
  await expect(w.locator('.result')).toContainText('Class best for 1 min: 2 words');
  // a different length of round has a best of its own
  await w.locator('.round select').selectOption('3');
  await expect(w.locator('.best-line')).toHaveCount(0);
  await expect(w.getByRole('button', { name: 'Start 3-minute timer' })).toBeVisible();
});

test('the number grid: swipe neighbouring numbers to make the number, each way once, or type one in', async ({ page }) => {
  await restoreWorkspaceBackup(page, async repo => {
    const { stack, screen } = await repo.stacks.create({ title: 'Make ten' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'number-grid', w: 900, h: 600,
      data: { numbers: [5, 5, 1, 1, 2, 2, 7, 1, 3, 4, 6, 8, 9, 9, 9, 9], target: 10 } });
  });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card').first().click();
  const w = widget(page, 'number-grid');
  await expect(w.locator('.target')).toContainText('Make');
  await expect(w.locator('.target .caret')).toBeVisible(); // the number is a choice, and looks like one
  const left = w.locator('.left-n');
  await expect(left).toHaveText(/^\d+ ways left with 2 or 3 numbers$/);
  const start = Number((await left.textContent()).match(/\d+/)[0]);
  // across the tiles, from centre to centre (they count across: 5 5 1 1 / 2 2 7 1 / 3 4 6 8 / 9 9 9 9)
  const swipe = async (tiles) => {
    const spots = [];
    for (const i of tiles) { const b = await w.locator('.numbers li').nth(i).boundingBox(); spots.push([b.x + b.width / 2, b.y + b.height / 2]); }
    await page.mouse.move(...spots[0]);
    await page.mouse.down();
    for (const p of spots.slice(1)) await page.mouse.move(...p, { steps: 6 });
    await page.mouse.up();
  };
  const ways = w.locator('.found li span');
  await swipe([0, 1]); // 5 and 5
  await expect(ways).toHaveText(['5 + 5 = 10']);
  await expect(left).toHaveText(`${start - 1} ways left with 2 or 3 numbers`);
  await swipe([1, 0]); // the same way, backwards
  await expect(w.getByRole('status')).toHaveText('5 + 5 = 10 is already on the list.');
  await swipe([4, 0]); // 2 and 5: multiplied
  await expect(ways.first()).toHaveText('2 × 5 = 10');
  await swipe([8, 9]); // 3 and 4 don't make it
  await expect(w.getByRole('status')).toHaveText('3, 4 don’t make 10.');
  // the numbers typed in, in order: found on the grid the way a swipe would go
  const typed = w.getByRole('textbox', { name: 'The numbers in a way the class found, in order' });
  await typed.fill('2 1 7');
  await typed.press('Enter');
  await expect(ways.first()).toHaveText('2 + 1 + 7 = 10');
  await expect(w.locator('.found-n')).toHaveText('3 ways');
  await expect(left).toHaveText(`${start - 3} ways left with 2 or 3 numbers`);
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(widget(page, 'number-grid').locator('.found li')).toHaveCount(3);
  // a big number to make deals bigger numbers too, and starts the list again
  await widget(page, 'number-grid').getByLabel('The number to make').selectOption('100');
  await expect(widget(page, 'number-grid').locator('.found li')).toHaveCount(0);
  const dealt = (await widget(page, 'number-grid').locator('.numbers li').allTextContents()).map(Number);
  expect(dealt.some((n) => n >= 10)).toBe(true);
  await expect(widget(page, 'number-grid').locator('.left-n')).toHaveText(/^\d+ ways left with 2 or 3 numbers$/);
  // another number to make deals new numbers, and starts the list again
  await widget(page, 'number-grid').getByLabel('The number to make').selectOption('16');
  await expect(widget(page, 'number-grid').locator('.found li')).toHaveCount(0);
  await expect(widget(page, 'number-grid').locator('.none')).toHaveText('The ways the class finds to make 16 go here.');
});

test('the letter grid lists the words the class finds, each checked against the grid', async ({ page }) => {
  await restoreWorkspaceBackup(page, async repo => {
    const { stack, screen } = await repo.stacks.create({ title: 'Word hunt' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'letter-grid', w: 900, h: 560,
      data: { letters: ['R', 'O', 'P', 'E', 'A', 'Qu', 'I', 'N', 'T', 'S', 'L', 'D', 'M', 'E', 'C', 'K'] } });
  });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card').first().click();
  const w = widget(page, 'letter-grid');
  const word = w.getByRole('textbox', { name: 'A word the class found' });
  // how many words of the tool's list are left on this grid: it goes down as the class finds them
  const left = w.locator('.left-n');
  await expect(left).toHaveText(/^\d+ words left to find$/);
  const start = Number((await left.textContent()).match(/\d+/)[0]);
  await word.fill('squid');
  await word.press('Enter');
  await expect(w.locator('.found li')).toHaveText(['SQUID']);
  await expect(w.locator('.letters li.lit')).toHaveCount(4); // S, Qu, I, D light up in turn
  await expect(left).toHaveText(`${start - 1} words left to find`);
  // a word on the grid but not on the list goes on the class's list, marked, and the count stays
  await word.fill('roa');
  await word.press('Enter');
  await expect(w.getByRole('status')).toHaveText('ROA isn’t on the tool’s word list, so the count doesn’t change.');
  await expect(w.locator('.found li.extra')).toHaveText(['ROA']);
  await expect(left).toHaveText(`${start - 1} words left to find`);
  await w.getByRole('button', { name: 'Remove ROA' }).click();
  await word.fill('rock');
  await word.press('Enter');
  await expect(w.getByRole('status')).toHaveText('ROCK isn’t on the grid.');
  await word.fill('Pine');
  await w.getByRole('button', { name: 'Add', exact: true }).click();
  await word.fill('SQUID');
  await word.press('Enter');
  await expect(w.getByRole('status')).toHaveText('SQUID is already on the list.');
  await expect(w.locator('.found li')).toHaveText(['PINE', 'SQUID']);
  await expect(left).toHaveText(`${start - 2} words left to find`);
  await w.getByRole('button', { name: 'Remove PINE' }).click();
  await expect(w.locator('.found li')).toHaveText(['SQUID']);
  await expect(left).toHaveText(`${start - 1} words left to find`);
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
  await expect(w.locator('.found li')).toHaveText(['SQUID']);
  await expect(left).toHaveText(`${start - 1} words left to find`);
  // swiped, letter to neighbouring letter: O, P, E, N, then let go
  const centre = async (i) => { const b = await w.locator('.letters li').nth(i).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const [o, p, e, n] = [await centre(1), await centre(2), await centre(3), await centre(7)];
  await page.mouse.move(o.x, o.y);
  await page.mouse.down();
  for (const to of [p, e, n]) await page.mouse.move(to.x, to.y, { steps: 6 });
  await expect(w.locator('.swiping')).toHaveText('OPEN');
  await page.mouse.up();
  await expect(w.locator('.found li')).toHaveText(['OPEN', 'SQUID']);
  await expect(left).toHaveText(`${start - 2} words left to find`);
  await w.getByRole('button', { name: 'Shuffle letters' }).click(); // a new grid starts a new list
  await expect(w.locator('.found li')).toHaveCount(0);
  await expect(left).toHaveText(/^\d+ words left to find$/);
});

test('the letter grid says so when the class has found every word on its list', async ({ page }) => {
  await restoreWorkspaceBackup(page, async repo => {
    const { stack, screen } = await repo.stacks.create({ title: 'Word hunt' });
    // the only listed word here is ZOO
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'letter-grid', w: 900, h: 560,
      data: { letters: ['Z', 'O', 'O', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X'] } });
  });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card').first().click();
  const w = widget(page, 'letter-grid');
  await expect(w.locator('.left-n')).toHaveText('1 word left to find');
  const word = w.getByRole('textbox', { name: 'A word the class found' });
  await word.fill('zoo');
  await word.press('Enter');
  await expect(w.locator('.left-n')).toHaveText('Every word found!');
});

test('the lock freezes the board: taps do nothing until the lock is held for 3 seconds', async ({ page }) => {
  await page.goto('/?add=lock');
  const lock = widget(page, 'lock'), button = lock.locator('button.lock');
  await expect(lock).toBeVisible();
  // from a link, alone on its new stack, a tool sits in the middle of the 1600 x 900 board (in a corner it was missed)
  const middle = await lock.evaluate((el) => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2]);
  expect(Math.abs(middle[0] - 800)).toBeLessThanOrEqual(1);
  expect(Math.abs(middle[1] - 450)).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'Add Timer', exact: true }).click();
  const timer = widget(page, 'timer');
  await expect(timer).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toContainText('Hold for 3 seconds to unlock');
  // the dock is put away, and a tap on another tool or on the menu reaches nothing
  await expect(page.getByRole('button', { name: 'Add Timer', exact: true })).toHaveCount(0);
  const tap = async (target) => { const b = await target.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  await tap(timer.locator('button', { hasText: 'Start' }));
  await tap(page.locator('nav.rail a', { hasText: 'Classroom tools' }));
  await page.waitForTimeout(1500);
  await expect(timer).toContainText('05:00');
  await expect(lock).toBeVisible(); // still on this stack
  // a quick tap on the lock leaves it locked
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  // held for 3 seconds, it unlocks
  const b = await button.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await expect(button).toContainText('Keep holding to unlock');
  await page.waitForTimeout(3300);
  await page.mouse.up();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await timer.getByRole('button', { name: 'Start' }).click();
  await expect(timer).not.toContainText('05:00', { timeout: 3000 });
  // from the keyboard: Enter locks, Enter held for 3 seconds unlocks, and Enter locks it again
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.down('Enter');
  await page.waitForTimeout(3300);
  await page.keyboard.up('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
});

test('the problem generator puts up a numbered set, a different problem for each student, kept after a reload', async ({ page }) => {
  await launch(page, 'Problem generator');
  const w = widget(page, 'problem-generator');
  await w.getByRole('button', { name: 'A set for the class' }).click();
  const items = w.getByRole('list', { name: 'Problems for the class, numbered' }).getByRole('listitem');
  await expect(items).toHaveCount(25);
  const read = async () => (await items.allTextContents()).map((x) => x.replace(/ /g, ' ').trim());
  const set = await read();
  set.forEach((x, i) => expect(x).toMatch(new RegExp(`^${i + 1}\\. \\d+ \\+ \\d+ =$`))); // numbered, answers hidden
  const pairs = set.map((x) => x.match(/(\d+) \+ (\d+)/).slice(1).map(Number).sort((a, b) => a - b).join('+'));
  expect(new Set(pairs).size).toBe(25); // 3 + 4 and 4 + 3 would be the same problem
  await w.getByRole('button', { name: 'Show answers' }).click();
  for (const x of await read()) { const [, a, b, sum] = x.match(/(\d+) \+ (\d+) = (\d+)$/).map(Number); expect(a + b).toBe(sum); }
  await w.getByLabel('How many problems').selectOption('30');
  await expect(items).toHaveCount(30);
  const kept = await read();
  await settle(page);
  await page.reload();
  await expect(items).toHaveCount(30);
  expect(await read()).toEqual(kept);
});

test('Math Champion: a wrong tap freezes that player, the first right tap wins, and the champion stays for the next round', async ({ page }) => {
  await launch(page, 'Math Champion');
  const w = widget(page, 'math-champion');
  await w.getByRole('button', { name: 'Start the game' }).click();
  await expect(w.locator('.mc-ans').first()).toBeVisible({ timeout: 8000 });
  const sum = (await w.locator('.mc-question').textContent()).replace(' = ?', '');
  const answer = sum.includes('−') ? sum.split(' − ').map(Number).reduce((a, b) => a - b) : sum.split(' + ').map(Number).reduce((a, b) => a + b);
  const p1 = w.getByRole('region', { name: 'Player 1' }), p2 = w.getByRole('region', { name: 'Player 2' });
  const wrong = (await p1.locator('.mc-ans').allTextContents()).find((x) => Number(x) !== answer);
  await p1.getByRole('button', { name: wrong, exact: true }).click();
  await expect(p1.getByText('Time out')).toBeVisible();
  await expect(p1.locator('.mc-ans').first()).toBeDisabled();
  await p2.getByRole('button', { name: String(answer), exact: true }).click();
  await expect(w.getByText('Champion: Player 2')).toBeVisible();
  // between rounds the champion stays and the other player hands over; the next question waits for both
  await expect(p2.getByText('Stay', { exact: true })).toBeVisible();
  await expect(p1.getByText('Switch', { exact: true })).toBeVisible();
  await p1.getByRole('button', { name: 'Tap when ready' }).click();
  await expect(w.getByText('1 of 2 ready. Waiting for the rest…')).toBeVisible();
  await p2.getByRole('button', { name: 'Tap when ready' }).click();
  await expect(w.locator('.mc-q')).toHaveText('Question 2', { timeout: 8000 });
  await expect(w.getByRole('img', { name: 'A streak of 1 out of 5' })).toBeVisible();
});
