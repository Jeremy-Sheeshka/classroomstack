// Wave 6 tools (the owner's ideas and the best of Lesson Launchpad): each one is added, used, and still
// right after a reload. Made-up names only.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openSavedWidgetStack, widget, settle, openPaperBridge } from './helpers.mjs';

async function addTool(page, name) {
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name, exact: true }).click();
}
async function reopen(page) {
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
}
async function addStudents(page, w, names = ['Ava', 'Ben', 'Chloé', 'Dev']) {
  // the participation tracker starts with numbered seats, and its class list is one tap away; other tools
  // (Groups) take names straight away
  if ((await w.getAttribute('data-widget-type')) === 'participation') await w.getByRole('button', { name: 'Class list', exact: true }).click();
  await w.getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill(names.join('\n'));
  await page.getByRole('button', { name: 'Save students' }).click();
}

test('Do now: the weekday task, the answer, the next day, and a list that moves on', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 9, 26, 8, 30)); // a Monday
  await openSavedWidgetStack(page);
  await addTool(page, 'Do now');
  const w = widget(page, 'do-now');
  await expect(w).toContainText('What is 6 × 7?');
  await expect(w).toContainText('Monday');
  await w.getByRole('button', { name: 'Show the answer' }).click();
  await expect(w.getByRole('status')).toHaveText('42');
  await w.getByRole('button', { name: /05:00/ }).click(); // its timer
  await expect(w.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.clock.setFixedTime(new Date(2026, 9, 27, 8, 30)); // Tuesday
  await reopen(page);
  await expect(widget(page, 'do-now')).toContainText('rhyme with "snow"');
  await expect(widget(page, 'do-now').getByRole('status')).toHaveCount(0); // the answer hides again
  // a list: one a school day, from today
  await widget(page, 'do-now').getByRole('button', { name: 'Edit' }).click();
  await widget(page, 'do-now').getByRole('radio', { name: 'The next one each school day' }).click();
  await widget(page, 'do-now').getByLabel('Tasks, one per line').fill('First task\nSecond task\nThird task | 3');
  await widget(page, 'do-now').getByRole('button', { name: 'Save' }).click();
  await expect(widget(page, 'do-now')).toContainText('First task');
  await widget(page, 'do-now').getByRole('button', { name: 'Next task' }).click();
  await expect(widget(page, 'do-now')).toContainText('Second task');
  await page.clock.setFixedTime(new Date(2026, 9, 28, 8, 30)); // Wednesday: it moves on by itself
  await reopen(page);
  await expect(widget(page, 'do-now')).toContainText('Third task');
});

test('Agenda: check off steps, time a step, go to the next', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Agenda');
  const w = widget(page, 'agenda');
  await expect(w).toContainText("Today's agenda");
  await expect(w).toContainText('Mini lesson');
  await w.getByRole('button', { name: 'Start: Do now' }).click();
  await expect(w.getByRole('timer')).toContainText(/0[45]:\d\d/);
  await w.getByRole('button', { name: 'Next ›' }).click();
  await expect(w.getByRole('checkbox', { name: 'Done: Do now' })).toHaveAttribute('aria-checked', 'true');
  await expect(w.getByRole('timer')).toContainText(/1[45]:\d\d/); // the next step's timer started
  await w.getByRole('checkbox', { name: 'Done: Share' }).click();
  await reopen(page);
  await expect(widget(page, 'agenda').getByRole('checkbox', { name: 'Done: Share' })).toHaveAttribute('aria-checked', 'true');
  // your own steps
  await widget(page, 'agenda').getByRole('button', { name: 'Edit' }).click();
  await widget(page, 'agenda').getByLabel('Steps, one per line').fill('Read aloud | 10\nCentres');
  await widget(page, 'agenda').getByRole('button', { name: 'Save' }).click();
  await expect(widget(page, 'agenda').locator('.ag-list li')).toHaveCount(2);
  await expect(widget(page, 'agenda')).toContainText('10 min');
});

test('Participation tracker: tap names, who is next, counts hidden until shown, a new lesson', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Participation tracker');
  const w = widget(page, 'participation');
  await addStudents(page, w);
  await w.getByRole('button', { name: 'Turns', exact: true }).click(); // with names it opens on the done list
  await w.getByRole('button', { name: 'Ava shared' }).click();
  await w.getByRole('button', { name: 'Ava shared' }).click();
  await expect(w).toContainText('Contributions recorded for 1 of 4');
  await expect(w.locator('.pt-count')).toHaveCount(0); // counts stay off the board
  await w.getByRole('button', { name: 'Show counts' }).click();
  await expect(w.locator('.pt-name', { hasText: 'Ava' }).locator('.pt-count')).toHaveText('2');
  const invite = w.getByRole('button', { name: 'Invite someone' });
  await invite.click();
  const invitation = w.locator('.pt-invite-text');
  const first = await invitation.textContent();
  expect(first).not.toContain('Ava');
  await expect(w).toContainText('Contributions recorded for 1 of 4');
  await w.getByRole('button', { name: 'Pass for now' }).click();
  await invite.click();
  await expect(invitation).not.toHaveText(first);
  await w.getByRole('button', { name: 'Record contribution' }).click();
  await expect(w).toContainText('Contributions recorded for 2 of 4');
  await w.getByRole('button', { name: 'Not yet' }).click();
  await expect(w.locator('.pt-name')).toHaveCount(2);
  await reopen(page);
  await expect(widget(page, 'participation')).toContainText('Contributions recorded for 2 of 4');
  await widget(page, 'participation').getByRole('button', { name: 'New lesson' }).click();
  await expect(widget(page, 'participation')).toContainText('Contributions recorded for 0 of 4');
});

test('participation stays on the desk during projection and a downloaded blank explains the missing record', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 3, 10));
  await openSavedWidgetStack(page);
  await addTool(page, 'Participation tracker');
  const desk = widget(page, 'participation');
  const [projector] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Presenter view' }).click()]);
  const wall = widget(projector, 'participation');
  const prompt = 'You can share an idea, show your work, listen or pass.';
  await expect(wall).toHaveText(prompt);
  await addStudents(page, desk);
  await desk.getByRole('button', { name: 'Turns', exact: true }).click(); // turns stay at the desk; the done list is for the board
  await desk.getByRole('button', { name: 'Ava shared' }).click();
  await desk.getByRole('button', { name: 'New lesson' }).click();
  await desk.getByRole('button', { name: 'Ava shared' }).click();
  await desk.getByRole('button', { name: 'Ben shared' }).click();
  await desk.getByRole('button', { name: 'Show counts' }).click();
  await desk.getByRole('button', { name: 'Not yet' }).click();
  await desk.getByRole('button', { name: 'Invite someone' }).click();
  await desk.getByRole('button', { name: 'Pass for now' }).click();
  await desk.getByRole('button', { name: 'Invite someone' }).click();
  const outstanding = await desk.locator('.pt-invite-text').innerText();
  await expect(wall).toHaveText(prompt);
  await expect(wall.locator('button, [aria-label], .pt-tick')).toHaveCount(0);
  const capture = process.env.CAPTURE_EVIDENCE && test.info().project.name === 'laptop';
  if (capture) await wall.screenshot({ path: '.shots/evidence/tracker-projector.png' });
  await page.getByRole('button', { name: 'Close the projector window' }).click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(desk).toHaveText(prompt);
  await expect(desk.locator('button, [aria-label], .pt-tick')).toHaveCount(0);
  await page.getByRole('button', { name: 'Exit (Esc)' }).click();
  await expect(desk.locator('.pt-invite-text')).toHaveText(outstanding);
  await desk.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(desk).toContainText('Contributions recorded for 1 of 4');
  await desk.getByRole('button', { name: 'Not yet' }).click();
  const downloaded = page.waitForEvent('download');
  await desk.getByRole('button', { name: 'Download', exact: true }).click();
  const file = await downloaded;
  const csv = await readFile(await file.path(), 'utf8');
  expect(csv.replace(/^\uFEFF/, '').trimEnd().split('\r\n')).toEqual([
    'Name — Teacher-recorded contributions. A blank cell means no contribution was recorded.,2026-12-03',
    'Ava,2', 'Ben,', 'Chloé,', 'Dev,',
  ]);
  await expect(desk).toContainText('A blank cell means no contribution was recorded.');
  if (capture) {
    await desk.screenshot({ path: '.shots/evidence/tracker-desk.png' });
    await file.saveAs('.shots/evidence/teacher-recorded-example.csv');
  }
});

test('the standalone tracker projects its French prompt and downloads an explained French tally', async ({ page }) => {
  await page.goto('/?solo=participation&lang=fr-CA');
  const desk = page.locator('.solo-widget[data-widget-type="participation"]');
  await desk.getByRole('button', { name: 'Liste de classe', exact: true }).click();
  await desk.getByRole('button', { name: 'Ajouter des élèves' }).click();
  await page.getByLabel('Noms des élèves, un par ligne').fill('Sacha\nLou');
  await page.getByRole('button', { name: 'Enregistrer les élèves' }).click();
  await desk.getByRole('button', { name: 'Tours de parole', exact: true }).click();
  await desk.getByRole('button', { name: 'Sacha a participé' }).click();
  await page.getByRole('button', { name: 'Plein écran' }).click();
  await expect(desk).toHaveText('Tu peux partager une idée, montrer ton travail, écouter ou passer ton tour.');
  await expect(desk.getByRole('button')).toHaveCount(0);
  await page.evaluate(() => document.exitFullscreen());
  const downloaded = page.waitForEvent('download');
  await desk.getByRole('button', { name: 'Télécharger', exact: true }).click();
  const csv = await readFile(await (await downloaded).path(), 'utf8');
  expect(csv).toContain('Nom — Contributions consignées par le personnel enseignant. Une cellule vide signifie qu’aucune contribution n’a été consignée.');
  expect(csv).toContain('Sacha,1\r\n');
  expect(csv).toContain('Lou,\r\n');
});

test('Soundboard: twelve sounds, keys 1 to 9', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Soundboard');
  const w = widget(page, 'soundboard');
  await expect(w.locator('.sb-pad')).toHaveCount(12);
  await w.getByRole('button', { name: /Applause/ }).click();
  await expect(w.locator('.sb')).toHaveAttribute('data-last', 'applause');
  await w.locator('.sb').focus();
  await page.keyboard.press('2');
  await expect(w.locator('.sb')).toHaveAttribute('data-last', 'drumroll');
});

test('Music: built-in music plays and keeps playing on another screen, with a stop in the corner', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Music');
  const w = widget(page, 'music');
  await w.getByRole('button', { name: 'Calm', exact: true }).click();
  await expect(w).toContainText('Calm music (built in)');
  await w.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.music)).toBe('builtin:calm');
  await page.getByRole('button', { name: 'Add screen', exact: true }).click(); // another screen: the music goes on
  await expect(w).toHaveCount(0); // the board has moved on (until then the Music tool's own Stop is there too)
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.music)).toBe('builtin:calm');
  await page.getByRole('button', { name: 'Stop the music' }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.music || '')).toBe('');
  // a streaming playlist by link shows the service's own player (a second Music tool, on this screen)
  await addTool(page, 'Music');
  await widget(page, 'music').getByRole('button', { name: /A streaming playlist/ }).click();
  await widget(page, 'music').getByLabel('Paste a playlist link').fill('https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6');
  await widget(page, 'music').getByRole('button', { name: 'Show' }).click();
  await expect(widget(page, 'music').locator('iframe')).toHaveAttribute('src', 'https://open.spotify.com/embed/playlist/37i9dQZF1DX8NTLI2TtZa6');
});

test('Groups: random groups, move a name by hand, name a group, save and switch sets', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Groups');
  const w = widget(page, 'group-maker');
  await addStudents(page, w, ['Ava', 'Ben', 'Chloé', 'Dev', 'Eli', 'Fay']);
  await w.getByLabel('Number of groups').fill('2');
  await w.getByRole('button', { name: 'Make groups' }).click();
  await expect(w.locator('.group')).toHaveCount(2);
  const first = w.locator('.group').nth(0), second = w.locator('.group').nth(1);
  const name = (await first.locator('.member').first().textContent()).trim();
  await first.locator('.member').first().click();
  await expect(w.getByRole('status')).toContainText(`move ${name}`);
  await second.getByRole('button', { name: 'Move here' }).click();
  await expect(second).toContainText(name);
  await expect(second.locator('.member')).toHaveCount(4);
  await first.getByRole('button', { name: 'Group 1' }).click();
  await w.getByLabel('Name of group 1').fill('Owls');
  await w.getByLabel('Name of group 1').press('Enter');
  await w.getByRole('button', { name: 'Save these groups' }).click();
  await w.getByLabel('A name for these groups').fill('Reading groups');
  await w.getByRole('button', { name: 'Save', exact: true }).click();
  await w.getByRole('button', { name: 'New groups' }).click(); // random again: the saved set stays
  await reopen(page);
  const g = widget(page, 'group-maker');
  await g.getByLabel('Saved groups').selectOption('Reading groups');
  await expect(g.locator('.group').nth(0)).toContainText('Owls');
  await expect(g.locator('.group').nth(1)).toContainText(name);
});

test('Noise meter: decibels with a calibration, a graph and quiet stars', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Noise meter');
  const w = widget(page, 'noise-meter');
  await w.getByRole('button', { name: 'Start listening' }).click();
  await w.getByRole('button', { name: 'Show decibels' }).click();
  await expect(w.getByRole('meter', { name: /About \d+ decibels/ })).toBeVisible();
  await w.getByRole('button', { name: 'This is quiet' }).click();
  await expect(w.getByRole('img', { name: 'The noise level over the last five minutes' })).toBeVisible({ timeout: 8000 });
  await expect(w).toContainText(/Quiet for \d+:\d\d/);
  await w.getByRole('button', { name: 'Stop' }).click();
});

test('Text: scrolls across like a news ticker', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Text');
  const w = widget(page, 'text');
  await w.getByLabel('Text').fill('Picture day is Friday\nBring your library book');
  await w.hover();
  await page.getByRole('button', { name: 'Settings for Text' }).click();
  await page.getByRole('dialog', { name: 'Tool settings' }).getByLabel('Scroll across like a news ticker').check();
  await page.getByRole('dialog', { name: 'Tool settings' }).getByRole('button', { name: 'Save' }).click();
  await expect(w.getByRole('marquee')).toHaveAttribute('aria-label', 'Picture day is Friday   •   Bring your library book');
  await reopen(page);
  await expect(widget(page, 'text').getByRole('marquee')).toBeVisible();
});

test('Website: a Google Slides edit link shows its embed view, and opens in a tab of its own too', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Website');
  const w = widget(page, 'embed');
  await w.getByLabel('Show a website, slides or a doc').fill('https://docs.google.com/presentation/d/1AbCdEf/edit#slide=id.p');
  await w.getByRole('button', { name: 'Show' }).click();
  await expect(w.locator('iframe')).toHaveAttribute('src', 'https://docs.google.com/presentation/d/1AbCdEf/embed?start=false&loop=false&delayms=5000');
  await expect(w.getByRole('link', { name: /New tab/ })).toHaveAttribute('href', 'https://docs.google.com/presentation/d/1AbCdEf/edit#slide=id.p');
  await expect(w.locator('.site')).toHaveText('docs.google.com');
  await expect(w.locator('iframe')).toHaveAttribute('referrerpolicy', 'no-referrer'); // a page gets no address from us
  // it's there next time
  await reopen(page);
  const again = widget(page, 'embed');
  await expect(again.locator('iframe')).toHaveAttribute('src', /presentation\/d\/1AbCdEf\/embed/);
  // YouTube's player only plays when it knows which site it's on: it gets the site's address, as in the Video tool
  await again.getByRole('button', { name: 'Change' }).click();
  await again.getByLabel('Show a website, slides or a doc').fill('https://youtu.be/abcdefghijk');
  await again.getByRole('button', { name: 'Show' }).click();
  await expect(again.locator('iframe')).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
});

test('Journal: topics, today\'s prompt that stays all day, used prompts, your own prompts', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 9, 28, 9, 0));
  await openSavedWidgetStack(page);
  await addTool(page, 'Journal');
  const w = widget(page, 'journal');
  await w.getByLabel('Topic').selectOption({ label: 'Opinions' });
  await w.getByRole('button', { name: "★ Today's prompt" }).click();
  const prompt = (await w.locator('.prompt').textContent()).trim();
  await expect(w.locator('.badge')).toContainText("Today's prompt");
  await expect(w).toContainText('1 of 6 used');
  await reopen(page);
  await expect(widget(page, 'journal').locator('.prompt')).toHaveText(prompt);
  await widget(page, 'journal').getByRole('button', { name: "★ Today's prompt" }).click(); // the same one all day
  await expect(widget(page, 'journal').locator('.prompt')).toHaveText(prompt);
  await expect(widget(page, 'journal')).toContainText('1 of 6 used');
  // your own prompts, with a topic
  await widget(page, 'journal').getByRole('button', { name: 'Edit' }).click();
  await widget(page, 'journal').getByRole('textbox').fill('Science | Why do we have seasons?');
  await widget(page, 'journal').getByRole('button', { name: 'Save prompts' }).click();
  await widget(page, 'journal').getByLabel('Topic').selectOption({ label: 'Science' });
  await expect(widget(page, 'journal').locator('.prompt')).toHaveText('Why do we have seasons?');
});

test('Rhythm builder: add notes, take one out, random bars, play', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Rhythm builder');
  const w = widget(page, 'rhythm-builder');
  await w.getByRole('button', { name: 'Clear' }).click();
  await w.getByRole('button', { name: 'Add ta', exact: true }).click();
  await w.getByRole('button', { name: 'Add ti ti' }).click();
  await expect(w.getByRole('group', { name: 'Bar 1: 2 of 4 beats' })).toBeVisible();
  await w.getByRole('button', { name: 'Take out ti ti' }).click();
  await expect(w.getByRole('group', { name: 'Bar 1: 1 of 4 beats' })).toBeVisible();
  await w.getByRole('button', { name: /Random/ }).click();
  await expect(w.getByRole('group', { name: 'Bar 1: 4 of 4 beats' })).toBeVisible();
  await expect(w.getByRole('group', { name: 'Bar 2: 4 of 4 beats' })).toBeVisible();
  await w.getByLabel('Under the notes').selectOption('counting');
  await expect(w.locator('.label').first()).toHaveText(/^\(?1\)?$/); // a rest on beat 1 reads (1)
  await w.getByRole('button', { name: /Play/ }).click();
  await expect(w.getByRole('button', { name: /Stop/ })).toBeVisible();
  await expect(w.locator('.note.now')).toHaveCount(1, { timeout: 8000 });
  await w.getByRole('button', { name: /Stop/ }).click();
  await reopen(page);
  await expect(widget(page, 'rhythm-builder').getByRole('group', { name: 'Bar 2: 4 of 4 beats' })).toBeVisible();
});

test('Map of Canada: tap to name, colour, and the find-it quiz', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Map of Canada');
  const w = widget(page, 'canada-map');
  await w.getByRole('button', { name: 'British Columbia' }).click();
  await expect(w.getByRole('status')).toHaveText('British Columbia · capital: Victoria');
  await w.getByRole('radio', { name: 'Colour' }).click();
  await w.getByRole('button', { name: 'Manitoba' }).click();
  await expect(w.getByRole('button', { name: 'Manitoba' })).toHaveCSS('fill', 'rgb(225, 58, 138)');
  await w.getByRole('radio', { name: 'Quiz' }).click();
  const q = (await w.locator('.q').textContent()).replace('Find: ', '').trim();
  const order = ['British Columbia', 'Alberta', 'Saskatchewan', 'Manitoba', 'Ontario', 'Quebec', 'New Brunswick', 'Nova Scotia', 'Prince Edward Island', 'Newfoundland and Labrador', 'Yukon', 'Northwest Territories', 'Nunavut'];
  await w.getByRole('button', { name: `Place ${order.indexOf(q) + 1}`, exact: true }).press('Enter'); // places are numbered, so the answer isn't given away; Enter, because a spread-out shape's middle can be water
  await expect(w).toContainText('1 of 1 right');
  await reopen(page);
  await expect(widget(page, 'canada-map').getByRole('button', { name: /^Place / }).first()).toBeVisible();
});

test('World map: continents and oceans, and the quiz', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'World map');
  const w = widget(page, 'world-map');
  await w.getByRole('button', { name: 'Africa' }).click();
  await expect(w.getByRole('status')).toHaveText('Africa');
  await w.getByRole('radio', { name: 'Quiz' }).click();
  await w.getByLabel('Questions about').selectOption('continents');
  const q = (await w.locator('.q').textContent()).replace('Find: ', '').trim();
  const order = ['North America', 'South America', 'Europe', 'Africa', 'Asia', 'Oceania', 'Antarctica'];
  await w.getByRole('button', { name: `Place ${order.indexOf(q) + 1}`, exact: true }).press('Enter');
  await expect(w).toContainText('1 of 1 right');
});

test('Compass rose: tap a direction, and the quiz', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Compass rose');
  const w = widget(page, 'compass');
  await w.getByRole('button', { name: 'southwest' }).click();
  await expect(w.getByRole('status')).toHaveText('southwest');
  await w.getByRole('button', { name: 'Quiz' }).click();
  const dir = (await w.locator('.q').textContent()).replace('Tap ', '').replace('.', '').trim();
  const short = { north: 'N', northeast: 'NE', east: 'E', southeast: 'SE', south: 'S', southwest: 'SW', west: 'W', northwest: 'NW' }[dir];
  await w.getByRole('button', { name: short, exact: true }).click();
  await expect(w).toContainText('1 of 1 right');
});

test('Screen shade while presenting: cover the board, then reveal it bit by bit', async ({ page }) => {
  await openPaperBridge(page);
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await page.getByRole('button', { name: 'Shade' }).click();
  const grip = page.getByRole('slider', { name: /Screen shade/ });
  await expect(grip).toHaveAttribute('aria-valuenow', '0');
  await grip.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowDown');
  await expect(grip).toHaveAttribute('aria-valuenow', '30');
  await page.keyboard.press('s'); // S takes it away
  await expect(page.locator('.shade')).toHaveCount(0);
  await page.keyboard.press('s');
  await expect(page.locator('.shade')).toHaveCount(1);
});

test('Optional classroom setup: ticks off what is done, takes you there, and can be put away', async ({ page }) => {
  test.skip(true, 'The setup list and My class left the app with the December 2026 tool review.');
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  const list = page.getByRole('region', { name: 'Optional classroom setup' });
  await expect(list.getByRole('button', { name: 'Add students' })).toBeHidden();
  await list.locator('summary').press('Enter');
  await list.getByRole('button', { name: 'Add students' }).click();
  await page.getByRole('button', { name: 'Make a class' }).click();
  await page.getByRole('button', { name: 'Add the class list' }).first().click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen');
  await page.getByRole('button', { name: 'Save students' }).click();
  await settle(page);
  await page.getByRole('button', { name: 'My stacks' }).first().click();
  await list.locator('summary').press('Enter');
  await expect(list.getByRole('listitem').filter({ hasText: 'Add your class list' })).toContainText('Done');
  await list.getByRole('button', { name: 'Hide this list' }).click();
  await expect(list).toHaveCount(0);
  await settle(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Optional classroom setup' })).toHaveCount(0);
});

test('Birthdays: set in a profile, a Happy birthday note on the day', async ({ page }) => {
  test.skip(true, 'Class profiles (My class) and the birthday note left the app with the December 2026 tool review.');
  page.on('dialog', (d) => d.accept());
  await page.clock.setFixedTime(new Date(2026, 9, 28, 8, 30));
  await page.goto('/');
  await page.getByRole('button', { name: 'My class' }).first().click();
  await page.getByRole('button', { name: 'Make a class' }).click();
  await page.getByRole('button', { name: 'Add the class list' }).first().click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen');
  await page.getByRole('button', { name: 'Save students' }).click();
  await page.getByRole('button', { name: 'Open the profile for Ava' }).click();
  await page.getByLabel('Month').selectOption('10');
  await page.getByLabel('Day').selectOption('28');
  await expect(page.getByRole('status').filter({ hasText: 'Happy birthday, Ava!' })).toBeVisible();
  await page.getByRole('button', { name: 'Hide the birthday note' }).click();
  await expect(page.getByText('Happy birthday, Ava!')).toHaveCount(0);
});
