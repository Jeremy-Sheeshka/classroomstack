// Wave 2 tools: each one is added, used, and still right after a reload.
import { test, expect } from '@playwright/test';
import { openSavedWidgetStack, widget, settle, PNG, quietPrint, catchCopies, newStack } from './helpers.mjs';

async function addTool(page, name) {
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name, exact: true }).click();
}
async function reopen(page) {
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
}
/** Made-up names only (CLAUDE.md rule 7). */
async function addStudents(page, w, names = ['Ava', 'Ben', 'Chloé', 'Dev', 'Eli', 'Fay', 'Gus', 'Hana']) {
  await w.getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill(names.join('\n'));
  await page.getByRole('button', { name: 'Save students' }).click();
}

test('Roll call: students tap in, the teacher sees who is missing, next day starts fresh', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 9, 14, 8, 20));
  await openSavedWidgetStack(page);
  await addTool(page, 'Roll call');
  const w = widget(page, 'roll-call');
  await addStudents(page, w, ['Ava', 'Ben', 'Chloé']);
  await w.getByRole('button', { name: 'Ava', exact: true }).click();
  await w.getByRole('button', { name: 'Chloé', exact: true }).click();
  await expect(w.locator('.count')).toHaveText('2 of 3 here');
  await w.getByRole('button', { name: "Who's not here yet?" }).click();
  await expect(w.locator('.missing')).toContainText('Ben');
  await reopen(page);
  await expect(widget(page, 'roll-call').locator('.count')).toHaveText('2 of 3 here');
  await page.clock.setFixedTime(new Date(2026, 9, 15, 8, 20));
  await reopen(page);
  await expect(widget(page, 'roll-call').locator('.count')).toHaveText('0 of 3 here');
});

test('To-do list: add, tick and clear', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'To-do list');
  const w = widget(page, 'todos');
  for (const task of ['Photocopy the math sheets', 'Email about the field trip']) {
    await w.getByRole('textbox', { name: 'Add a task' }).fill(task);
    await w.getByRole('textbox', { name: 'Add a task' }).press('Enter');
  }
  await expect(w).toContainText('2 left');
  await w.getByRole('checkbox').first().check();
  await expect(w).toContainText('1 left');
  await reopen(page);
  await expect(widget(page, 'todos')).toContainText('1 left');
  await widget(page, 'todos').getByRole('button', { name: 'Clear done' }).click();
  await expect(widget(page, 'todos').getByRole('checkbox')).toHaveCount(1);
});

test('Lunch choice: tap to choose, counts add up, and copy them for the office', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Lunch choice');
  const w = widget(page, 'lunch');
  await addStudents(page, w, ['Ava', 'Ben', 'Chloé']);
  await w.getByRole('button', { name: /^Ava:/ }).click(); // hot lunch
  await w.getByRole('button', { name: /^Ben:/ }).click();
  await w.getByRole('button', { name: /^Ben:/ }).click(); // home lunch
  await expect(w.locator('.totals')).toContainText('1 Hot lunch');
  await expect(w.locator('.totals')).toContainText('1 Home lunch');
  await expect(w.locator('.totals')).toContainText('1 Not chosen');
  const copied = await catchCopies(page);
  await w.getByRole('button', { name: 'Copy for the office' }).click();
  await expect.poll(copied).toContain('Hot lunch: 1');
  await reopen(page);
  await expect(widget(page, 'lunch').locator('.totals')).toContainText('1 Home lunch');
});

test('Station rotation: groups from the class list rotate through the stations', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Station rotation');
  const w = widget(page, 'stations');
  await addStudents(page, w);
  await w.getByRole('button', { name: 'Make groups' }).click();
  await expect(w.locator('.col').first()).toContainText('Group 1');
  await expect(w.locator('.round')).toHaveText('Rotation 1 of 4');
  await w.getByRole('button', { name: 'Start' }).click();
  await expect(w.getByRole('button', { name: 'Pause' })).toBeVisible();
  await w.getByRole('button', { name: /Next rotation/ }).click();
  await expect(w.locator('.round')).toHaveText('Rotation 2 of 4');
  await expect(w.locator('.col').first()).toContainText('Group 4'); // everyone moved along one station
  await reopen(page);
  await expect(widget(page, 'stations').locator('.round')).toHaveText('Rotation 2 of 4');
});

test('Seating chart: a layout, seats by tapping, swapping, random seats', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Seating chart');
  const w = widget(page, 'seating');
  await addStudents(page, w, ['Ava', 'Ben', 'Chloé']);
  await w.getByRole('combobox', { name: 'Layout' }).selectOption('groups');
  await expect(w.locator('g.desk')).toHaveCount(12);
  await w.getByRole('button', { name: 'Ava', exact: true }).click();
  await w.getByRole('button', { name: 'Seat 1 at this desk: empty' }).first().click();
  await expect(w.getByRole('button', { name: 'Seat 1 at this desk: Ava' })).toBeVisible();
  await w.getByRole('button', { name: 'Ben', exact: true }).click();
  await w.getByRole('button', { name: 'Seat 2 at this desk: empty' }).first().click();
  // swap: pick up Ava, put her where Ben sits
  await w.getByRole('button', { name: 'Seat 1 at this desk: Ava' }).click();
  await w.getByRole('button', { name: 'Seat 2 at this desk: Ben' }).click();
  await expect(w.getByRole('button', { name: 'Seat 1 at this desk: Ben' })).toBeVisible();
  await expect(w.getByRole('button', { name: 'Seat 2 at this desk: Ava' })).toBeVisible();
  await expect(w.locator('.list')).toContainText('1 not seated');
  await reopen(page);
  await expect(widget(page, 'seating').getByRole('button', { name: 'Seat 2 at this desk: Ava' })).toBeVisible();
  await widget(page, 'seating').getByRole('button', { name: 'Random seats' }).click();
  await expect(widget(page, 'seating').locator('.list')).toContainText('Everyone has a seat');
});

test('Ten frames: counters by tapping, two colours, the count, and a flash', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Ten frames');
  const w = widget(page, 'ten-frame');
  await w.getByRole('button', { name: 'Frame 1, box 1: empty' }).click();
  await w.getByRole('button', { name: 'Frame 1, box 2: empty' }).click();
  await w.getByRole('button', { name: 'Frame 1, box 2: red counter' }).click(); // now yellow
  await expect(w.locator('.count')).toContainText('2 counters');
  await expect(w.locator('.count')).toContainText('1 red and 1 yellow');
  await w.getByRole('button', { name: /Flash/ }).click();
  await expect(w.getByRole('button', { name: /How many\?/ })).toBeVisible({ timeout: 4000 });
  await reopen(page);
  await expect(widget(page, 'ten-frame').locator('.count')).toContainText('2 counters');
});

test('Rekenrek: tapping a bead slides it and the ones before it', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Rekenrek and abacus');
  const w = widget(page, 'rekenrek');
  await w.getByRole('button', { name: 'Row 1, bead 7' }).click();
  await w.getByRole('button', { name: 'Row 2, bead 3' }).click();
  await expect(w.locator('.total')).toHaveText('Total: 10');
  await w.getByRole('button', { name: 'Row 1, bead 6' }).click(); // send beads 6 and 7 back
  await expect(w.locator('.total')).toHaveText('Total: 8');
  await reopen(page);
  await expect(widget(page, 'rekenrek').locator('.total')).toHaveText('Total: 8');
});

test('Arrays: rows and columns, a split, and the equation', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Arrays and area model');
  const w = widget(page, 'arrays');
  await expect(w.locator('.eq')).toHaveText('4 × 7 = 28');
  await w.getByRole('button', { name: 'Split after column 5' }).click();
  await expect(w.locator('.eq')).toHaveText('4 × 7 = 4 × 5 + 4 × 2 = 28');
  await reopen(page);
  await expect(widget(page, 'arrays').locator('.eq')).toHaveText('4 × 7 = 4 × 5 + 4 × 2 = 28');
});

test('Geoboard: a closed band shows its area and perimeter', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Geoboard');
  const w = widget(page, 'geoboard');
  for (const [x, y] of [[1, 1], [4, 1], [4, 3], [1, 3], [1, 1]]) await w.getByRole('button', { name: `Peg ${x}, ${y}`, exact: true }).click();
  await w.getByRole('button', { name: 'Show area and perimeter' }).click();
  await expect(w.locator('.measures')).toContainText('Area 6 square units · Perimeter 10 units');
  await reopen(page);
  await expect(widget(page, 'geoboard').locator('.measures')).toContainText('Area 6 square units'); // the measures stay on
  await expect(widget(page, 'geoboard').locator('polygon')).toHaveCount(1);
});

test('Pattern blocks: add, turn with a double-tap, and keep the turn after a move', async ({ page }, testInfo) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Pattern blocks');
  const w = widget(page, 'pattern-blocks');
  await w.getByRole('button', { name: 'Add a triangle' }).click();
  await w.getByRole('button', { name: 'Add a hexagon' }).click();
  await expect(w.locator('g.piece')).toHaveCount(2);
  const tri = w.locator('g.piece').first();
  const box = await tri.boundingBox();
  if (testInfo.project.name === 'touch') { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.7); await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.7); }
  else await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height * 0.7);
  await expect(tri.locator('polygon')).toHaveAttribute('transform', /rotate\(30 /);
  await reopen(page);
  await expect(widget(page, 'pattern-blocks').locator('g.piece').first().locator('polygon')).toHaveAttribute('transform', /rotate\(30 /);
});

test('Word search: find words by tapping their first and last letters', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Word search');
  const w = widget(page, 'word-search');
  await expect(w.locator('.cell')).toHaveCount(100); // the widget loads on first use: wait for the whole grid
  // read the grid from the page and solve it, so the test doesn't depend on where words land
  const grid = await w.locator('.cell').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').match(/^Row (\d+), column (\d+): ([A-Z])$/)).map((m) => [Number(m[1]) - 1, Number(m[2]) - 1, m[3]]));
  const size = Math.max(...grid.map((g) => g[0])) + 1;
  const at = (r, c) => (r >= 0 && c >= 0 && r < size && c < size ? grid[r * size + c][2] : '');
  function locate(word) {
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]) {
      if ([...word].every((ch, i) => at(r + dr * i, c + dc * i) === ch)) return [[r, c], [r + dr * (word.length - 1), c + dc * (word.length - 1)]];
    }
    return null;
  }
  for (const word of ['ORCA', 'FERRY']) {
    const [[r0, c0], [r1, c1]] = locate(word);
    await w.getByRole('button', { name: new RegExp(`^Row ${r0 + 1}, column ${c0 + 1}:`) }).click();
    await w.getByRole('button', { name: new RegExp(`^Row ${r1 + 1}, column ${c1 + 1}:`) }).click();
  }
  await expect(w.locator('.status')).toContainText('2 of 8 found');
  await reopen(page);
  await expect(widget(page, 'word-search').locator('.status')).toContainText('2 of 8 found');
});

test('Word guess: opens ready with a clue; a secret word of your own; wrong guesses build a snowman', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Word guess');
  const w = widget(page, 'word-guess');
  // ready to play: a word from the animals, and the theme as the clue
  await expect(w.locator('.clue')).toHaveText('Clue: an animal');
  await expect(w.locator('.slot').first()).toBeVisible();
  await w.getByLabel('Words from').selectOption('Weather');
  await expect(w.locator('.clue')).toHaveText('Clue: the weather');
  // the teacher's own word, typed out of sight (no clue with it)
  await w.getByRole('button', { name: 'Type a secret word' }).click();
  await w.getByLabel('Secret word (hidden as you type)').fill('ferry');
  await w.getByRole('button', { name: 'Start' }).click();
  await expect(w.locator('.clue')).toHaveCount(0);
  await w.getByRole('button', { name: 'Guess Z' }).click();
  await expect(w.locator('.msg')).toHaveText('6 snowman pieces left');
  await reopen(page);
  const w2 = widget(page, 'word-guess');
  for (const ch of 'FERY') await w2.getByRole('button', { name: `Guess ${ch}` }).click();
  await expect(w2.locator('.msg')).toHaveText('You got it: FERRY!');
});

test('Story dice: roll a story prompt and keep it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSavedWidgetStack(page);
  await addTool(page, 'Story dice');
  const w = widget(page, 'story-dice');
  await w.getByRole('button', { name: /Roll the story dice/ }).click();
  await expect(w.locator('.prompt')).toContainText('Write a story about');
  const prompt = await w.locator('.prompt').textContent();
  await reopen(page);
  await expect(widget(page, 'story-dice').locator('.prompt')).toHaveText(prompt);
});

test('Alphabet cards: step through letters and see them all', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Alphabet cards');
  const w = widget(page, 'alphabet');
  await expect(w.getByRole('img', { name: 'A is for apple' })).toBeVisible();
  await w.getByRole('button', { name: 'Next letter' }).click();
  await expect(w.getByRole('img', { name: 'B is for bear' })).toBeVisible();
  await w.getByRole('button', { name: 'All letters' }).click();
  await expect(w.locator('.mini')).toHaveCount(26);
  await w.getByRole('button', { name: 'M is for mitten' }).click();
  await expect(w.getByRole('img', { name: 'M is for mitten' })).toBeVisible();
});

test('Sentence builder: put the words back in order and check', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Sentence builder');
  const w = widget(page, 'sentence-builder');
  for (const word of 'The ferry left the harbour in the rain.'.split(' ')) await w.locator('.bank .tile', { hasText: new RegExp(`^${word.replace('.', '\\.')}$`) }).first().click();
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.result')).toHaveText('That is the sentence!');
  await reopen(page);
  await expect(widget(page, 'sentence-builder').locator('.line .tile')).toHaveCount(8);
});

test('Memory match: find every pair, alone or in teams', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Memory match');
  const w = widget(page, 'memory');
  await w.getByLabel('Pairs').selectOption('4');
  await w.getByLabel('Teams').selectOption({ label: 'Just us' });
  const cards = w.locator('.card');
  await expect(cards).toHaveCount(8);
  const textOf = async (i) => (await cards.nth(i).getAttribute('aria-label')).replace(/^Card \d+: /, '');
  // Play like a careful student: remember every card seen, take a known pair when there is one,
  // otherwise try an unseen card (the cards turn back after a miss).
  const known = new Map();
  for (let guard = 0; guard < 40; guard++) {
    const labels = [];
    for (let i = 0; i < 8; i++) labels.push(await textOf(i));
    const down = labels.map((l, i) => (l === 'face down' ? i : -1)).filter((i) => i >= 0);
    if (!down.length) break;
    let pair = null;
    for (const i of down) for (const j of down) if (!pair && i < j && known.has(i) && known.get(i) === known.get(j)) pair = [i, j];
    const a = pair ? pair[0] : (down.find((i) => !known.has(i)) ?? down[0]);
    await cards.nth(a).click();
    known.set(a, await textOf(a));
    const b = pair ? pair[1] : (down.find((j) => j !== a && known.get(j) === known.get(a)) ?? down.find((j) => j !== a && !known.has(j)) ?? down.find((j) => j !== a));
    await cards.nth(b).click();
    known.set(b, await textOf(b));
    if (known.get(a) !== known.get(b)) await expect(cards.nth(a)).toHaveAttribute('aria-label', /face down/, { timeout: 4000 });
  }
  await expect(w.locator('.status')).toContainText('All pairs found in');
  await reopen(page);
  await expect(widget(page, 'memory').locator('.status')).toContainText('All pairs found in');
});

test('Quiz board: open a question, reveal the answer, score it', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Quiz board');
  const w = widget(page, 'quiz-board');
  await w.getByRole('button', { name: 'Canada for 100' }).click();
  await expect(w.locator('.q-text')).toHaveText('What is the capital of Canada?');
  await w.getByRole('button', { name: 'Show the answer' }).click();
  await expect(w.locator('.q-answer')).toHaveText('Ottawa');
  await w.getByRole('button', { name: '+100 to Team 1' }).click();
  await expect(w.getByRole('button', { name: 'Canada for 100 (answered)' })).toBeDisabled();
  await expect(w.getByLabel('Score for Team 1')).toHaveValue('100');
  await reopen(page);
  const w2 = widget(page, 'quiz-board');
  await expect(w2.getByLabel('Score for Team 1')).toHaveValue('100');
  await expect(w2.getByRole('button', { name: 'Canada for 100 (answered)' })).toBeDisabled();
});

test('Connect four: four in a column wins, and the score is kept', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Connect four');
  const w = widget(page, 'connect-four');
  for (const col of [1, 2, 1, 2, 1, 2, 1]) await w.getByRole('button', { name: `Drop in column ${col}` }).click();
  await expect(w.locator('.status')).toHaveText('Red wins!');
  await expect(w.locator('.score .R')).toContainText('1');
  await w.getByRole('button', { name: 'New game' }).click();
  await expect(w.locator('.status')).toHaveText("Yellow's turn");
  await reopen(page);
  await expect(widget(page, 'connect-four').locator('.score .R')).toContainText('1');
});

test('Bingo caller: call numbers, switch to words, and print cards', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Bingo caller');
  const w = widget(page, 'bingo');
  for (let i = 0; i < 3; i++) await w.getByRole('button', { name: 'Call the next one' }).click();
  await expect(w.getByText('3 called')).toBeVisible();
  await expect(w.locator('.call')).toHaveText(/^[BINGO] \d{1,2}$/);
  await expect(w.locator('.num.on')).toHaveCount(3);
  await reopen(page);
  const w2 = widget(page, 'bingo');
  await expect(w2.getByText('3 called')).toBeVisible();
  await w2.getByLabel('Bingo', { exact: true }).selectOption('words');
  await expect(w2.getByText('0 called')).toBeVisible();
  await w2.getByRole('button', { name: 'Call the next one' }).click();
  await expect(w2.locator('.word.on')).toHaveCount(1);
  await quietPrint(page);
  const popup = page.waitForEvent('popup');
  await w2.getByRole('button', { name: 'Print cards' }).click();
  const sheet = await popup;
  await expect(sheet.locator('section.card')).toHaveCount(30);
  await expect(sheet.locator('section.card').first().locator('td.free')).toHaveCount(1);
  await sheet.close();
});

test('Number merge: a slide adds one new tile, and the board is kept', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Number merge');
  const w = widget(page, 'merge-game');
  const cells = w.locator('.board [role="img"]');
  await expect(cells).toHaveCount(16);
  const values = async () => (await cells.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').split(': ')[1]))).map((v) => (v === 'empty' ? 0 : Number(v)));
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const before = await values();
  expect(before.filter(Boolean)).toHaveLength(2);
  let after = before;
  for (const dir of ['Slide left', 'Slide up', 'Slide right', 'Slide down']) {
    await w.getByRole('button', { name: dir }).click();
    after = await values();
    if (after.join() !== before.join()) break;
  }
  expect([2, 4]).toContain(sum(after) - sum(before)); // merging keeps the total; the new tile adds 2 or 4
  await reopen(page);
  const cells2 = widget(page, 'merge-game').locator('.board [role="img"]');
  await expect(cells2).toHaveCount(16); // the editor loads when a stack opens
  expect((await cells2.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').split(': ')[1]))).map((v) => (v === 'empty' ? 0 : Number(v)))).toEqual(after);
  await widget(page, 'merge-game').getByLabel('Start at').selectOption('5');
  expect((await widget(page, 'merge-game').locator('.tile').allTextContents()).every((v) => v === '5' || v === '10')).toBe(true);
});

test('Would you rather: vote, move on, and the question of the day', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Would you rather');
  const w = widget(page, 'would-you-rather');
  const a = w.getByRole('button', { name: 'Vote for: Be able to fly' });
  await a.click(); await a.click(); await a.click();
  await w.getByRole('button', { name: 'Vote for: Breathe underwater' }).click();
  await expect(w.locator('.choice.a .v-label')).toHaveText('3 votes');
  await expect(w.locator('.choice.b .v-label')).toHaveText('1 vote');
  await w.getByRole('button', { name: 'Next question' }).click();
  await expect(w.getByRole('button', { name: 'Vote for: Have a pet orca' })).toBeVisible();
  await expect(w.locator('.choice.a .v-label')).toHaveText('0 votes');
  await w.getByRole('button', { name: 'Question of the day' }).click();
  await expect(w.locator('.qotd')).toHaveText('What is something that made you smile this week?');
  await reopen(page);
  await expect(widget(page, 'would-you-rather').locator('.qotd')).toHaveText('What is something that made you smile this week?');
});

test('Xylophone: play along with a song; the next bar is marked', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Xylophone');
  const w = widget(page, 'xylophone');
  await w.getByLabel('Song').selectOption({ label: 'Hot Cross Buns' });
  await expect(w.locator('.status')).toHaveText('Next: E');
  await w.getByRole('button', { name: 'Play E' }).click();
  await expect(w.locator('.status')).toHaveText('Next: D');
  await w.getByRole('button', { name: 'Play C', exact: true }).click(); // not the next note: no change
  await expect(w.locator('.status')).toHaveText('Next: D');
  await w.getByLabel('Show').selectOption({ label: 'Do re mi' });
  await expect(w.getByRole('button', { name: 'Play E' })).toContainText('mi');
  await reopen(page);
  await expect(widget(page, 'xylophone').locator('.status')).toHaveText('Next: re');
});

test('Rhythm maker: toggle steps, presets, steps per bar, play and stop', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Rhythm maker');
  const w = widget(page, 'rhythm');
  await expect(w.getByRole('button', { name: 'Kick, beat 1: on' })).toHaveAttribute('aria-pressed', 'true');
  await w.getByRole('button', { name: 'Clap, beat 3: off' }).click();
  await expect(w.getByRole('button', { name: 'Clap, beat 3: on' })).toHaveAttribute('aria-pressed', 'true');
  await w.getByLabel('Start from').selectOption({ label: 'Empty' });
  await expect(w.locator('.step[aria-pressed="true"]')).toHaveCount(0);
  await w.getByLabel('Start from').selectOption({ label: 'Rock beat' });
  await w.getByLabel('Steps').selectOption('8');
  await expect(w.locator('.step')).toHaveCount(48);
  await expect(w.getByRole('button', { name: 'Snare, beat 3: on' })).toHaveAttribute('aria-pressed', 'true'); // 4 of 16 = 2 of 8
  await w.getByRole('button', { name: /Play/ }).click();
  await w.getByRole('button', { name: /Stop/ }).click();
  await expect(w.getByRole('button', { name: /Play/ })).toBeVisible();
  await reopen(page);
  await expect(widget(page, 'rhythm').locator('.step')).toHaveCount(48);
});

test('Memory match with the teacher\'s own pictures from the Library', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Memory match');
  const w = widget(page, 'memory');
  await w.getByLabel('Cards').selectOption('library');
  const picker = page.getByRole('dialog', { name: 'Choose 2 to 12 pictures for the pairs' });
  await picker.getByLabel('From this computer').setInputFiles(['orca', 'heron', 'kelp'].map((name) => ({ name: name + '.png', mimeType: 'image/png', buffer: Buffer.from(PNG) })));
  await expect(picker.getByText('3 of up to 12 chosen')).toBeVisible();
  await picker.getByRole('button', { name: 'Use 3 files' }).click();
  await expect(picker).toBeHidden();
  await expect(w.locator('.card')).toHaveCount(6);
  await w.locator('.card').first().click();
  await expect(w.locator('.card').first()).toHaveAttribute('aria-label', /^Card 1: (orca|heron|kelp)$/);
  await expect(w.locator('.card').first().locator('img')).toHaveAttribute('src', /^blob:/);
  await reopen(page);
  await expect(widget(page, 'memory').locator('.card')).toHaveCount(6);
  await expect(widget(page, 'memory').getByLabel('Cards')).toHaveValue('library');
});

test('Quiz board: questions from a spreadsheet file', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Quiz board');
  const w = widget(page, 'quiz-board');
  await w.getByRole('button', { name: 'Edit questions' }).click();
  await w.getByRole('button', { name: 'From a file…' }).click();
  const csv = 'Category,Points,Question,Answer\nSpace,100,"Closest star to Earth?",The sun\nSpace,200,"Planets in our solar system, counting Earth",Eight\n';
  await page.getByRole('dialog', { name: 'Choose a .csv or .txt file of questions' }).getByLabel('From this computer').setInputFiles({ name: 'space quiz.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(w.getByRole('textbox')).toHaveValue('Space | 100 | Closest star to Earth? | The sun\nSpace | 200 | Planets in our solar system, counting Earth | Eight');
  await w.getByRole('button', { name: 'Save questions' }).click();
  await w.getByRole('button', { name: 'Space for 200' }).click();
  await expect(w.locator('.q-text')).toHaveText('Planets in our solar system, counting Earth');
});

test('Saved widgets: keep a set-up checklist and add it to another stack', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Checklist');
  const w = widget(page, 'checklist');
  await w.getByRole('button', { name: 'Edit steps' }).click();
  await w.getByRole('button', { name: 'Clean-up' }).click();
  await w.getByRole('button', { name: 'Save steps' }).click();
  await w.getByLabel('Checklist title').fill('End of day');
  await w.hover();
  page.once('dialog', (d) => d.accept('Clean-up routine'));
  await page.getByRole('button', { name: 'Save Checklist for reuse' }).click();
  await expect(page.getByText(`Saved "Clean-up routine": it's under Saved tools, in All tools`)).toBeVisible();

  // another stack
  await newStack(page);
  await page.getByRole('button', { name: 'All tools' }).click();
  const dialog = page.getByRole('dialog', { name: 'All tools' });
  await dialog.getByRole('button', { name: 'Clean-up routine', exact: true }).click();
  const copy = widget(page, 'checklist');
  await expect(copy).toContainText('Wipe your desk');
  await expect(copy.getByLabel('Checklist title')).toHaveValue('End of day');

  await page.getByRole('button', { name: 'All tools' }).click();
  page.once('dialog', (d) => d.accept());
  await dialog.getByRole('button', { name: 'Remove Clean-up routine from Saved tools' }).click();
  await expect(dialog.getByRole('button', { name: 'Clean-up routine', exact: true })).toHaveCount(0);
  await expect(copy).toBeVisible(); // copies already on screens stay
});
