// Wave 1 tools: each one is added, used, and still right after a reload.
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

test('Checklist: tick steps, keep them after a reload, clear them the next morning', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 9, 14, 8, 30));
  await openSavedWidgetStack(page);
  await addTool(page, 'Checklist');
  const w = widget(page, 'checklist');
  await w.getByRole('button', { name: /Hang up your coat/ }).click();
  await w.getByRole('button', { name: /Hand in notes/ }).click();
  await expect(w.locator('.count')).toHaveText('2/4');
  await reopen(page);
  await expect(widget(page, 'checklist').getByRole('button', { name: /Hang up your coat/ })).toHaveAttribute('aria-pressed', 'true');
  await page.clock.setFixedTime(new Date(2026, 9, 15, 8, 30));
  await reopen(page);
  await expect(widget(page, 'checklist').locator('.count')).toHaveText('0/4');
});

test('Check-in: taps are counted, hidden until shown, and a new round starts fresh', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Check-in');
  const w = widget(page, 'check-in');
  await w.getByRole('button', { name: /Great/ }).click();
  await w.getByRole('button', { name: /Great/ }).click();
  await w.getByRole('button', { name: /Okay/ }).click();
  await expect(w).toContainText('3 answers');
  await expect(w.locator('.n')).toHaveCount(0);
  await w.getByRole('button', { name: 'Show results' }).click();
  await expect(w.getByRole('button', { name: /Great/ }).locator('.n')).toHaveText('2');
  await reopen(page);
  await expect(widget(page, 'check-in')).toContainText('3 answers');
  await widget(page, 'check-in').getByRole('button', { name: 'New round' }).click();
  await expect(widget(page, 'check-in')).toContainText('0 answers');
});

test('Class points: marbles go in, stay after a reload, and a full jar celebrates', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Class points jar');
  const w = widget(page, 'class-points');
  for (let i = 0; i < 3; i++) await w.getByRole('button', { name: /Add a marble/ }).click();
  await expect(w.locator('.big')).toContainText('3/20');
  await reopen(page);
  await expect(widget(page, 'class-points').locator('.big')).toContainText('3/20');
  await widget(page, 'class-points').hover();
  await page.getByRole('button', { name: 'Settings for Class points jar' }).click();
  await page.getByRole('dialog', { name: 'Tool settings' }).getByLabel('Marbles to fill the jar').fill('5');
  await page.getByRole('dialog', { name: 'Tool settings' }).getByRole('button', { name: 'Save' }).click();
  for (let i = 0; i < 2; i++) await widget(page, 'class-points').getByRole('button', { name: /Add a marble/ }).click();
  await expect(widget(page, 'class-points')).toContainText('Goal reached! Extra recess');
});

test('Hundreds chart: colour and cover numbers, kept after a reload; hundredths read out', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Hundreds chart');
  const w = widget(page, 'hundreds-chart');
  await w.getByRole('button', { name: '7', exact: true }).click();
  await expect(w.getByRole('button', { name: '7', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await w.getByRole('button', { name: 'Cover', exact: true }).click();
  await w.getByRole('button', { name: '42', exact: true }).click();
  await expect(w.getByRole('button', { name: '42, hidden' })).toBeVisible();
  await reopen(page);
  await expect(widget(page, 'hundreds-chart').getByRole('button', { name: '7', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(widget(page, 'hundreds-chart').getByRole('button', { name: '42, hidden' })).toBeVisible();
  await widget(page, 'hundreds-chart').getByRole('button', { name: 'Hundredths' }).click();
  await widget(page, 'hundreds-chart').getByRole('button', { name: '0.25' }).click();
  await widget(page, 'hundreds-chart').getByRole('button', { name: '0.26' }).click();
  await expect(widget(page, 'hundreds-chart')).toContainText('2 shaded = 0.02');
});

test('Tic-tac-toe: a win is spotted and scored, and the next game swaps who starts', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Tic-tac-toe');
  const w = widget(page, 'tic-tac-toe');
  for (const [r, c] of [[1, 1], [2, 1], [1, 2], [2, 2], [1, 3]]) await w.getByRole('button', { name: new RegExp(`^Row ${r}, column ${c}`) }).click();
  await expect(w.locator('.status')).toHaveText('Team X wins!');
  await reopen(page);
  await expect(widget(page, 'tic-tac-toe').locator('.status')).toHaveText('Team X wins!');
  await expect(widget(page, 'tic-tac-toe').locator('.score .X')).toContainText('1');
  await widget(page, 'tic-tac-toe').getByRole('button', { name: 'New game' }).click();
  await expect(widget(page, 'tic-tac-toe').locator('.status')).toHaveText("Team O's turn");
});

test('Drum pad: record a loop and keep it', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Drum pad');
  const w = widget(page, 'drum-pad');
  await w.getByRole('button', { name: /Record/ }).click();
  await expect(w).toContainText('Recording');
  await w.getByRole('button', { name: /Kick/ }).click();
  await w.getByRole('button', { name: /Snare/ }).click();
  await w.getByRole('button', { name: /Stop/ }).click();
  await expect(w).toContainText('2 hits in the loop');
  await reopen(page);
  await expect(widget(page, 'drum-pad')).toContainText('2 hits in the loop');
  await expect(widget(page, 'drum-pad').getByRole('button', { name: /Play loop/ })).toBeEnabled();
});

/** The camera starts by itself when the browser already allows it; otherwise it needs a tap. */
async function cameraOn(w) {
  const on = w.getByRole('button', { name: 'Turn on the camera' });
  await expect(w.locator('video:visible').or(on)).toBeVisible(); // the video is there, hidden, until it's live
  if (await on.isVisible()) await on.click();
  await expect(w.locator('video')).toBeVisible();
}

test('Webcam: turn it on, freeze, save a picture, and the settings stay', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Webcam');
  const w = widget(page, 'webcam');
  await cameraOn(w);
  await w.getByRole('button', { name: 'Mirror' }).click();
  await w.getByRole('button', { name: 'Freeze' }).click();
  await expect(w.getByRole('img', { name: 'Frozen picture' })).toBeVisible();
  await w.getByRole('button', { name: 'Live' }).click();
  await w.getByRole('button', { name: 'Save a picture' }).click();
  await expect(page.locator('.toast', { hasText: 'Picture saved to your files' })).toBeVisible();
  await reopen(page);
  await cameraOn(widget(page, 'webcam'));
  await expect(widget(page, 'webcam').getByRole('button', { name: 'Mirror' })).toHaveAttribute('aria-pressed', 'true');
});

test('Flashcards: turn cards over, keep the known pile, practise the rest, switch decks', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Flashcards');
  const w = widget(page, 'flashcards');
  const card = w.locator('.flip-card');
  await expect(card).toHaveAttribute('aria-label', /^Canada\./);
  await card.click();
  await expect(card).toHaveAttribute('aria-label', /^Ottawa\./);
  await w.getByRole('button', { name: /Got it/ }).click();
  await expect(card).toHaveAttribute('aria-label', /^British Columbia\./);
  await expect(w).toContainText('1 known');
  await reopen(page);
  const w2 = widget(page, 'flashcards');
  await expect(w2.locator('.flip-card')).toHaveAttribute('aria-label', /^British Columbia\./);
  await w2.getByRole('button', { name: 'Practise the rest' }).click();
  await expect(w2).toContainText('1 of 3');
  await w2.getByRole('combobox', { name: 'Deck' }).selectOption({ label: 'Math facts: Multiplying' });
  await expect(w2.locator('.flip-card')).toHaveAttribute('aria-label', /^1 × 1\./);
  await w2.locator('.flip-card').click();
  await expect(w2.locator('.flip-card')).toHaveAttribute('aria-label', /^1\./);
});

test('Base-ten blocks: add, trade 10 for 1, break apart, put back, undo, and keep them', async ({ page }, testInfo) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Base-ten blocks');
  const w = widget(page, 'base-ten');
  const readout = w.locator('.readout');
  for (let i = 0; i < 3; i++) await w.getByRole('button', { name: 'Add a ten' }).click();
  for (let i = 0; i < 12; i++) await w.getByRole('button', { name: 'Add a one' }).click();
  await expect(readout).toHaveText('3 tens · 12 ones = 42');
  await w.getByRole('button', { name: 'Trade 10 for 1' }).click();
  await expect(readout).toHaveText('4 tens · 2 ones = 42');
  // drag a hundred from the tray onto the mat
  const tray = await w.getByRole('button', { name: 'Add a hundred' }).boundingBox();
  const mat = await w.locator('svg.mat').boundingBox();
  await drag(page, testInfo, { x: tray.x + tray.width / 2, y: tray.y + tray.height / 2 }, { x: mat.x + mat.width * 0.5, y: mat.y + mat.height * 0.5 });
  await expect(readout).toHaveText('1 hundred · 4 tens · 2 ones = 142');
  // break the hundred into ten tens
  const flat = w.locator('g.piece').filter({ has: page.locator('rect[width="180"][height="180"]') });
  const box = await flat.boundingBox();
  if (testInfo.project.name === 'touch') { await page.touchscreen.tap(box.x + 20, box.y + 20); await page.touchscreen.tap(box.x + 20, box.y + 20); }
  else await page.mouse.dblclick(box.x + 20, box.y + 20);
  await expect(readout).toHaveText('14 tens · 2 ones = 142');
  await w.getByRole('button', { name: 'Undo' }).click();
  await expect(readout).toHaveText('1 hundred · 4 tens · 2 ones = 142');
  await reopen(page);
  await expect(widget(page, 'base-ten').locator('.readout')).toHaveText('1 hundred · 4 tens · 2 ones = 142');
  await widget(page, 'base-ten').getByRole('combobox', { name: 'Mode' }).selectOption('decimal');
  await expect(widget(page, 'base-ten').locator('.readout')).toHaveText('1 one · 4 tenths · 2 hundredths = 1.42');
});

test('Canadian money: count, trade for smaller change, and make change with cash rounding', async ({ page }, testInfo) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Canadian money');
  const w = widget(page, 'money');
  await w.getByRole('button', { name: 'Add a toonie' }).click();
  await w.getByRole('button', { name: 'Add a quarter' }).click();
  await w.getByRole('button', { name: 'Add a quarter' }).click();
  await w.getByRole('button', { name: 'Add a dime' }).click();
  await expect(w.locator('.readout')).toHaveText('Total: $2.60');
  await w.getByRole('button', { name: 'Hide total' }).click();
  await expect(w.locator('.readout')).toHaveText('How much money is this?');
  await w.getByRole('button', { name: 'Show total' }).click();
  // double-tap the toonie: two loonies, same total
  const toonie = w.locator('g.piece').first();
  const box = await toonie.boundingBox();
  if (testInfo.project.name === 'touch') { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); }
  else await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await expect(w.locator('g.piece')).toHaveCount(5);
  await expect(w.locator('.readout')).toHaveText('Total: $2.60');
  // make change: $13.73 rounds to $13.75; paid $20 means $6.25 back
  await w.getByRole('combobox', { name: 'Mode' }).selectOption('change');
  await w.getByRole('button', { name: 'Clear' }).click();
  await expect(w.locator('.change')).toContainText('Cash price $13.75 · paid $20.00 · change $6.25');
  await w.getByRole('button', { name: 'Add a $5 bill' }).click();
  await w.getByRole('button', { name: 'Add a loonie' }).click();
  await w.getByRole('button', { name: 'Add a quarter' }).click();
  await expect(w.locator('.mat-total')).toHaveText('✓ That is the right change');
  await reopen(page);
  await expect(widget(page, 'money').locator('.mat-total')).toHaveText('✓ That is the right change');
});

test('Word builder: build a word, capitals, mix up and line up, sound boxes', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Word builder');
  const w = widget(page, 'word-builder');
  for (const l of ['c', 'a', 't']) await w.getByRole('button', { name: `Add ${l}`, exact: true }).click();
  await expect(w.locator('.readout')).toHaveText('On the mat: cat');
  await w.getByRole('button', { name: 'Capitals' }).click();
  await expect(w.locator('.readout')).toHaveText('On the mat: CAT');
  page.once('dialog', (d) => d.accept('frog'));
  await w.getByRole('button', { name: 'Mix up a word' }).click();
  await expect(w.locator('g.piece')).toHaveCount(4);
  await w.getByRole('button', { name: 'Line up' }).click();
  await expect(w.locator('.readout')).toHaveText(/^On the mat: [frog]{4}$/i);
  await w.getByRole('button', { name: 'Clear' }).click();
  await w.getByRole('combobox', { name: 'Mode' }).selectOption('boxes');
  for (let i = 0; i < 3; i++) await w.getByRole('button', { name: 'Add a counter' }).click();
  await expect(w.locator('g.piece circle')).toHaveCount(3);
  await reopen(page);
  await expect(widget(page, 'word-builder').locator('g.piece circle')).toHaveCount(3);
  await expect(widget(page, 'word-builder').getByRole('combobox', { name: 'Mode' })).toHaveValue('boxes');
});

test('Fraction strips: shade pieces, change labels, keep the shading', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Fraction strips');
  const w = widget(page, 'fraction-strips');
  await w.getByRole('button', { name: '1/2 piece 1 of 2' }).click();
  await w.getByRole('button', { name: '1/4 piece 1 of 4' }).click();
  await w.getByRole('button', { name: '1/4 piece 2 of 4' }).click();
  await expect(w.getByLabel('2 of 4 shaded')).toBeVisible();
  await w.getByRole('combobox', { name: 'Show' }).selectOption('percent');
  await expect(w.getByRole('button', { name: '1/4 piece 1 of 4' })).toHaveText('25%');
  await reopen(page);
  await expect(widget(page, 'fraction-strips').getByRole('button', { name: '1/2 piece 1 of 2' })).toHaveAttribute('aria-pressed', 'true');
});

test('Number line: draw a jump, use fractions, and quiz with hidden labels', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Number line');
  const w = widget(page, 'number-line');
  await w.getByRole('button', { name: 'Mark 2', exact: true }).click();
  await w.getByRole('button', { name: 'Mark 5', exact: true }).click();
  await expect(w.locator('text.jump')).toHaveText('+3');
  await reopen(page);
  await expect(widget(page, 'number-line').locator('text.jump')).toHaveText('+3');
  const w2 = widget(page, 'number-line');
  await w2.getByRole('combobox', { name: 'Mode' }).selectOption('fraction');
  await w2.getByLabel('To', { exact: true }).fill('2');
  await expect(w2.getByRole('button', { name: 'Mark 1 1/4', exact: true })).toBeVisible();
  await w2.getByRole('button', { name: 'Hide labels' }).click();
  await w2.getByRole('button', { name: 'Mark hidden' }).nth(3).click();
  await expect(w2.getByRole('button', { name: 'Mark 3/4', exact: true })).toBeVisible();
});

test('Teaching clock: now, drag the minute hand, words, and a random-time quiz', async ({ page }, testInfo) => {
  await page.clock.setFixedTime(new Date(2026, 9, 14, 10, 20));
  await openSavedWidgetStack(page);
  await addTool(page, 'Teaching clock');
  const w = widget(page, 'teaching-clock');
  await w.getByRole('button', { name: 'Now' }).click();
  await expect(w.locator('.digital')).toHaveText('10:20');
  const face = await w.locator('svg.face').boundingBox();
  const cx = face.x + face.width / 2, cy = face.y + face.height / 2, r = face.width * 0.36;
  // minute hand points at 4 (20 minutes); drag its tip round to 6 (30 minutes)
  const at = (deg) => ({ x: cx + r * Math.sin((deg * Math.PI) / 180), y: cy - r * Math.cos((deg * Math.PI) / 180) });
  await drag(page, testInfo, at(120), at(180));
  await expect(w.locator('.digital')).toHaveText('10:30');
  await w.getByRole('button', { name: 'In words' }).click();
  await expect(w.locator('.words')).toHaveText('half past ten');
  await w.getByRole('button', { name: 'Random time' }).click();
  await expect(w.locator('.hidden-q')).toHaveText('What time is it?');
  await reopen(page);
  await expect(widget(page, 'teaching-clock').locator('.hidden-q')).toBeVisible();
  await widget(page, 'teaching-clock').getByRole('button', { name: 'Show the time' }).click();
  await expect(widget(page, 'teaching-clock').locator('.digital')).toHaveText(/^\d{1,2}:\d0|\d5$/);
});
