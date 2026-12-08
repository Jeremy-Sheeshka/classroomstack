// Wave 3 tools: each one is added, used, and still right after a reload.
import { test, expect } from '@playwright/test';
import { openSavedWidgetStack, widget, settle, drag } from './helpers.mjs';

async function addTool(page, name) {
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name, exact: true }).click();
}
async function reopen(page) {
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
}
const cellsOf = async (w) => (await w.locator('.cell').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).map((l) => {
  const m = l.match(/^Row (\d+), column (\d+): (\d+|empty)$/);
  return { r: Number(m[1]), c: Number(m[2]), v: m[3] === 'empty' ? 0 : Number(m[3]) };
});

test('Sudoku: repeats show in red, hints fill squares, and a 4 × 4 can be finished', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Sudoku');
  const w = widget(page, 'sudoku');
  await expect(w.locator('.cell')).toHaveCount(36);
  // a number already given in the same row is a repeat
  const cells = await cellsOf(w);
  const empty = cells.find((x) => !x.v && cells.some((y) => y.r === x.r && y.v));
  const given = cells.find((y) => y.r === empty.r && y.v);
  await w.getByRole('button', { name: `Row ${empty.r}, column ${empty.c}: empty` }).click();
  await w.locator('.pad').getByRole('button', { name: String(given.v), exact: true }).click();
  await expect(w.getByRole('button', { name: `Row ${empty.r}, column ${empty.c}: ${given.v}` })).toHaveClass(/clash/);
  await w.getByRole('button', { name: 'Clear this square' }).click();
  await w.getByLabel('Size').selectOption('4');
  await expect(w.locator('.cell')).toHaveCount(16);
  for (let k = 0; k < 16 && !(await w.locator('.status').textContent()).startsWith('Solved'); k++) await w.getByRole('button', { name: 'Hint' }).click();
  await expect(w.locator('.status')).toHaveText('Solved! Every row, column and box is right.');
  await reopen(page);
  await expect(widget(page, 'sudoku').locator('.status')).toHaveText('Solved! Every row, column and box is right.');
});

test('Checkers: pick a piece, move it, undo', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Checkers');
  const w = widget(page, 'checkers');
  await expect(w.locator('.status')).toHaveText("Red's turn");
  await w.getByRole('button', { name: "Row 6, column 1: Red's piece" }).click();
  await w.getByRole('button', { name: 'Row 5, column 2: move here' }).click();
  await expect(w.locator('.status')).toHaveText("Black's turn");
  await expect(w.getByRole('button', { name: "Row 5, column 2: Red's piece" })).toBeVisible();
  await w.getByRole('button', { name: 'Undo' }).click();
  await expect(w.locator('.status')).toHaveText("Red's turn");
  await w.getByRole('button', { name: "Row 6, column 3: Red's piece" }).click();
  await w.getByRole('button', { name: 'Row 5, column 4: move here' }).click();
  await reopen(page);
  await expect(widget(page, 'checkers').getByRole('button', { name: "Row 5, column 4: Red's piece" })).toBeVisible();
  await expect(widget(page, 'checkers').locator('.status')).toHaveText("Black's turn");
});

test('Dots and boxes: closing a box scores it and that team goes again', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Dots and boxes');
  const w = widget(page, 'dots-boxes');
  await w.getByLabel('Size').selectOption('small');
  for (const [a, b] of [['1, 1', '1, 2'], ['2, 1', '2, 2'], ['1, 1', '2, 1'], ['1, 2', '2, 2']]) await w.getByRole('button', { name: `Draw a line from dot ${a} to dot ${b}` }).click();
  await expect(w.locator('.team').nth(1)).toContainText('1');
  await expect(w.locator('.status')).toHaveText("Team 2's turn"); // the fourth line was team 2's: they go again
  await reopen(page);
  await expect(widget(page, 'dots-boxes').locator('.team').nth(1)).toContainText('1');
});

test('Coordinate grid: plot by typing or tapping, then find hidden ships', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Coordinate grid');
  const w = widget(page, 'coordinate-grid');
  await w.getByLabel('Type a point').fill('3, 4');
  await w.getByRole('button', { name: 'Plot', exact: true }).click();
  await w.getByRole('button', { name: 'Point (5, 2)', exact: true }).click();
  await expect(w.locator('.list li')).toHaveText(['A (3, 4)', 'B (5, 2)']);
  await w.getByRole('button', { name: 'Hidden ships' }).click();
  await w.getByLabel('Type a point').fill('(0, 0)');
  await w.getByRole('button', { name: 'Call it' }).click();
  await w.getByRole('button', { name: 'Point (8, 8)', exact: true }).click();
  await expect(w.getByText('2 calls')).toBeVisible();
  await w.getByRole('button', { name: 'Show the ships' }).click();
  await expect(w.locator('polyline.ship')).toHaveCount(4);
  await reopen(page);
  await expect(widget(page, 'coordinate-grid').getByText('2 calls')).toBeVisible();
});

test('Spelling scramble: tap the letters back into order', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Spelling scramble');
  const w = widget(page, 'spelling-scramble');
  for (const ch of 'colour') await w.locator('.bank .tile', { hasText: new RegExp(`^${ch}$`) }).first().click();
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.result')).toHaveText('Spelled right!');
  await w.getByRole('button', { name: 'Next word' }).click();
  await expect(w.locator('.bank .tile')).toHaveCount(9); // neighbour
  await reopen(page);
  await expect(widget(page, 'spelling-scramble').locator('.top')).toContainText('1 solved');
});

test('Word of the day: count the uses, hide the meaning, move on', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Word of the day');
  const w = widget(page, 'word-of-the-day');
  const first = await w.locator('.word').textContent();
  await w.getByRole('button', { name: 'We used it!' }).click();
  await w.getByRole('button', { name: 'We used it!' }).click();
  await expect(w.locator('.uses')).toHaveText('We used it 2 times today');
  await w.getByRole('button', { name: 'Hide the meaning' }).click();
  await expect(w.locator('.meaning')).toHaveCount(0);
  await w.getByRole('button', { name: 'Next word' }).click();
  await expect(w.locator('.word')).not.toHaveText(first);
  await reopen(page);
  await expect(widget(page, 'word-of-the-day').locator('.uses')).toHaveText('We used it 2 times today');
});

test('Graph maker: tally, then bar graph, pictograph and line plot', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Graph maker');
  const w = widget(page, 'graph-maker');
  await w.getByRole('button', { name: 'One more for Rainy' }).click();
  await expect(w.getByRole('img', { name: /Rainy 5/ })).toBeVisible();
  await w.getByRole('button', { name: 'Pictograph' }).click();
  await w.getByLabel('Each symbol is').selectOption('2');
  await expect(w.locator('.key')).toHaveText('Key: 🌧️ = 2');
  await w.getByRole('button', { name: 'Line plot' }).click();
  await w.getByRole('button', { name: '3: 0. Tap to add one' }).click();
  await w.getByRole('button', { name: '3: 1. Tap to add one' }).click();
  await expect(w.getByRole('button', { name: '3: 2. Tap to add one' })).toBeVisible();
  await reopen(page);
  await expect(widget(page, 'graph-maker').getByRole('button', { name: '3: 2. Tap to add one' })).toBeVisible();
});

test('Fraction circles: shade pieces, see the simplest form, compare', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Fraction circles');
  const w = widget(page, 'fraction-circles');
  await expect(w.locator('.sign')).toHaveText('='); // 1/4 and 2/8 to start
  await w.getByRole('button', { name: 'Circle 2, piece 3 of 8' }).click();
  await expect(w.locator('.sign')).toHaveText('<');
  await expect(w.locator('.circle').nth(1).locator('.big')).toHaveText('3/8');
  await w.getByRole('button', { name: 'Circle 2, piece 4 of 8' }).click();
  await expect(w.locator('.circle').nth(1).locator('.simple')).toHaveText('= 1/2');
  await w.getByLabel('Pieces in circle 1').selectOption('2');
  await w.getByRole('button', { name: 'Circle 1, piece 1 of 2' }).click();
  await expect(w.locator('.sign')).toHaveText('=');
  await reopen(page);
  await expect(widget(page, 'fraction-circles').locator('.circle').nth(0).locator('.big')).toHaveText('1/2');
});

test('Playing cards: deal for a sum, then a round of card war', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Playing cards');
  const w = widget(page, 'playing-cards');
  await w.getByRole('button', { name: 'Deal', exact: true }).click();
  await expect(w.locator('.table .card')).toHaveCount(2);
  const values = (await w.locator('.table .card').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).map((l) => Number(l.match(/worth (\d+)/)[1]));
  await w.getByRole('button', { name: 'Show the answer' }).click();
  await expect(w.locator('.answer')).toHaveText(`${values[0]} + ${values[1]} = ${values[0] + values[1]}`);
  await expect(w.getByText('38 cards left')).toBeVisible();
  await w.getByRole('button', { name: 'Card war' }).click();
  await w.getByRole('button', { name: 'Turn over cards' }).click();
  await expect(w.locator('.side').first().locator('.card')).toHaveCount(2);
  await expect(w.locator('.answer')).toHaveText(/wins the round!|A tie/);
  await reopen(page);
  await expect(widget(page, 'playing-cards').locator('.side').first().locator('.card')).toHaveCount(2);
});

test('Note reading: name the note, keep score, switch clefs', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Note reading');
  const w = widget(page, 'note-reading');
  await w.getByLabel('Play the note').uncheck();
  // the position starts at the middle line of the treble staff: B
  await w.getByRole('button', { name: 'C', exact: true }).click();
  await expect(w.locator('.feedback')).toHaveText('Not quite: it is B.');
  await w.getByRole('button', { name: 'Next note' }).click();
  const label = await w.getByRole('img').getAttribute('aria-label');
  expect(label).toContain('treble');
  await expect(w.getByText('0 of 1 right')).toBeVisible();
  await w.getByLabel('Clef').selectOption('bass');
  await expect(w.getByRole('img')).toHaveAttribute('aria-label', /bass staff/);
  await w.getByLabel('Answer with').selectOption('solfege');
  await expect(w.getByRole('button', { name: 'sol', exact: true })).toBeVisible();
  await reopen(page);
  await expect(widget(page, 'note-reading').getByText('0 of 1 right')).toBeVisible();
});

test('Tangrams: drag a piece; hints finish a puzzle, which stays ticked', async ({ page }, testInfo) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Tangrams');
  const w = widget(page, 'tangram');
  await expect(w.locator('.status')).toContainText('Fill the dark shape');
  await w.getByRole('button', { name: 'Hint' }).click();
  await w.getByRole('button', { name: 'Hint' }).click();
  await expect(w.locator('.status')).toHaveText('You did it! Try the next puzzle.');
  await w.getByLabel('Puzzle').selectOption('house');
  for (let i = 0; i < 4; i++) await w.getByRole('button', { name: 'Hint' }).click();
  await expect(w.locator('.status')).toHaveText('You did it! Try the next puzzle.');
  // free play: drag the square onto the mat
  await w.getByLabel('Puzzle').selectOption('');
  const sq = w.getByRole('button', { name: /^Square:/ });
  const before = await sq.boundingBox();
  await drag(page, testInfo, { x: before.x + before.width / 2, y: before.y + before.height / 2 }, { x: before.x - 200, y: before.y + before.height / 2 });
  await expect.poll(async () => (await sq.boundingBox()).x).toBeLessThan(before.x - 100);
  await reopen(page);
  await expect(widget(page, 'tangram').getByLabel('Puzzle').locator('option', { hasText: '✓ A house' })).toHaveCount(1);
  await expect(widget(page, 'tangram').getByLabel('Puzzle').locator('option', { hasText: '✓ A square from 2 pieces' })).toHaveCount(1);
});

test('Protractor: arms by keyboard and by dragging; it has no card behind it', async ({ page }, testInfo) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Protractor');
  const w = widget(page, 'protractor');
  await expect(w).toHaveClass(/clear/);
  await expect(w.locator('.read')).toHaveText('50° · acute');
  const arm2 = w.getByRole('slider', { name: /Arm 2/ });
  await arm2.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowUp');
  await expect(w.locator('.read')).toHaveText('90° · right angle');
  // drag arm 2 down to the left end of the baseline: a straight angle
  const knob = await arm2.boundingBox();
  const dial = await w.locator('svg.dial').boundingBox();
  await drag(page, testInfo, { x: knob.x + knob.width / 2, y: knob.y + knob.height / 2 }, { x: dial.x + 4, y: dial.y + dial.height * 0.93 });
  await expect(w.locator('.read')).toHaveText(/^1[6-8]\d° · (obtuse|straight)$/);
  await reopen(page);
  await expect(widget(page, 'protractor').locator('.read')).toHaveText(/^1[6-8]\d°/);
});

test('Ruler: measure with the marker, change the length, and turn it in Settings', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Ruler');
  const w = widget(page, 'ruler');
  await expect(w.locator('.read')).toHaveText('Measured: 7.4 cm (74 mm)');
  await w.getByRole('slider', { name: /End of the measurement/ }).focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await expect(w.locator('.read')).toHaveText('Measured: 8 cm (80 mm)');
  await w.getByLabel('Length').selectOption('15');
  await expect(w.locator('text.num')).toHaveCount(16);
  await w.hover();
  await page.getByRole('button', { name: 'Settings for Ruler' }).click();
  await page.getByRole('dialog', { name: 'Tool settings' }).getByLabel('Turn (degrees)').fill('30');
  await page.getByRole('dialog', { name: 'Tool settings' }).getByRole('button', { name: 'Save' }).click();
  await expect(w).toHaveAttribute('style', /rotate\(30deg\)/);
  await reopen(page);
  await expect(widget(page, 'ruler')).toHaveAttribute('style', /rotate\(30deg\)/);
  await expect(widget(page, 'ruler').locator('.read')).toHaveText('Measured: 8 cm (80 mm)');
});

test('French words: cards, the English, another set, and the quiz', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'French words');
  const w = widget(page, 'french-words');
  await expect(w.locator('.fr')).toHaveText('rouge');
  await expect(w.locator('.en')).toHaveText('red');
  await w.getByRole('button', { name: 'Next word' }).click();
  await expect(w.locator('.fr')).toHaveText('orange');
  await w.getByLabel('Show the English').uncheck();
  await expect(w.locator('.card .en')).toHaveCount(0);
  await w.getByLabel('Words').selectOption('vetements');
  await expect(w.locator('.fr')).toHaveText('le chandail');
  await w.getByRole('button', { name: 'Quiz' }).click();
  await expect(w.locator('.choice')).toHaveCount(4);
  await w.locator('.choice').first().click();
  await expect(w.locator('.feedback')).toHaveText(/^(Bravo! That is right\.|Not quite: it is “.+”\.)$/);
  await expect(w.getByText(/of 1 right/)).toBeVisible();
  await reopen(page);
  await expect(widget(page, 'french-words').locator('.choice')).toHaveCount(4);
});

test('Algebra tiles: build an expression, remove zero pairs, balance an equation', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Algebra tiles');
  const w = widget(page, 'algebra-tiles');
  const add = async (name) => { await w.getByRole('button', { name }).focus(); await page.keyboard.press('Enter'); };
  await add('Add a positive x² tile');
  await add('Add a positive x tile, across');
  await add('Add a positive x tile, across');
  await add('Add a negative 1 tile');
  await add('Add a positive 1 tile');
  await expect(w.locator('.expr')).toHaveText('x² + 2x');
  await w.getByRole('button', { name: 'Remove zero pairs' }).click();
  await expect(w.locator('g.piece')).toHaveCount(3);
  await expect(w.locator('.expr')).toHaveText('x² + 2x');
  await w.getByLabel('Equation mat').check();
  await expect(w.locator('.expr')).toHaveText(/=/);
  await reopen(page);
  await expect(widget(page, 'algebra-tiles').locator('g.piece')).toHaveCount(3);
});

test('Spectrogram: listens to the microphone and stops', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Spectrogram');
  const w = widget(page, 'spectrogram');
  await w.getByRole('button', { name: /Start listening/ }).click();
  await expect(w.locator('.msg')).toHaveText('Listening. Nothing is recorded or sent anywhere.');
  await w.getByRole('button', { name: /Stop/ }).click();
  await expect(w.getByRole('button', { name: /Start listening/ })).toBeVisible();
});

test('Melody maker: starts with a tune; tap to change it, play and stop', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Melody maker');
  const w = widget(page, 'melody-maker');
  await expect(w.locator('.cell.on')).toHaveCount(14); // Hot Cross Buns: E D C, E D C, C C C C, D D D D
  await w.getByRole('button', { name: 'G, beat 4: off' }).click();
  await expect(w.locator('.cell.on')).toHaveCount(15);
  await w.getByRole('button', { name: /Play/ }).click();
  await w.getByRole('button', { name: /Stop/ }).click();
  await reopen(page);
  await expect(widget(page, 'melody-maker').locator('.cell.on')).toHaveCount(15);
});

test('Chords: a key plays its chord; major and minor', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Chords');
  const w = widget(page, 'chords');
  await w.getByRole('button', { name: 'A chord on G' }).first().click();
  await expect(w.locator('.name')).toContainText('G Major');
  await expect(w.locator('.name small')).toHaveText('G · B · D');
  await w.getByRole('button', { name: /Minor/ }).click();
  await expect(w.locator('.name small')).toHaveText('G · B♭ · D');
  await reopen(page);
  await expect(widget(page, 'chords').locator('.name')).toContainText('G Minor');
});

test('Sound waves: the air rocks back and forth; a note changes the wave; the wave line', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Sound waves');
  const w = widget(page, 'sound-waves');
  await expect(w.getByRole('img', { name: 'Air moving in a sound wave for C' })).toBeVisible();
  // the red dot (one bit of air) moves
  const x = () => w.locator('circle.mark').getAttribute('cx');
  const first = await x();
  await expect.poll(x).not.toBe(first);
  await w.getByRole('button', { name: 'Play G' }).click();
  await expect(w.getByRole('img', { name: 'Air moving in a sound wave for G' })).toBeVisible();
  await expect(w.locator('polyline.wave')).toHaveCount(1);
  await w.getByLabel('Show the wave').uncheck();
  await expect(w.locator('polyline.wave')).toHaveCount(0);
  await reopen(page);
  await expect(widget(page, 'sound-waves').getByRole('img', { name: 'Air moving in a sound wave for G' })).toBeVisible();
  await expect(widget(page, 'sound-waves').locator('polyline.wave')).toHaveCount(0);
});
