// Wave 7 tools (the ideas behind Gynzy's and TeacherScreen's tools, built our own way): each one is added,
// used, and still right after a reload. Made-up names only.
import { test, expect } from '@playwright/test';
import { openSavedWidgetStack, restoreWorkspaceBackup, widget, settle, quietPrint, underPresentBar } from './helpers.mjs';

async function addTool(page, name) {
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name, exact: true }).click();
}
async function reopen(page) {
  await settle(page);
  await page.reload();
  await page.locator('.deck-card').first().click();
}

test('Calculator: keys and typing, the order of operations, a hidden answer, the last sums', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Calculator');
  const w = widget(page, 'calculator');
  for (const k of ['1', '2', 'Times', '4', 'Plus', '3']) await w.getByRole('button', { name: k, exact: true }).click();
  await expect(w.locator('[data-test="expr"]')).toHaveText('12×4+3');
  await expect(w.locator('.res')).toHaveText('= 51');
  await w.getByRole('button', { name: 'Equals' }).click();
  await expect(w.locator('[data-test="expr"]')).toHaveText('51');
  await expect(w.getByRole('list', { name: 'The last sums' })).toContainText('12×4+3 = 51');
  // typed, with the answer hidden until it's asked for
  await w.getByLabel('Hide the answer').check();
  await w.getByRole('button', { name: 'Clear' }).click();
  await w.focus();
  await page.keyboard.type('6*7-2');
  await expect(w.locator('[data-test="expr"]')).toHaveText('6×7−2');
  await w.getByRole('button', { name: 'Show the answer' }).click();
  await expect(w.locator('.res')).toHaveText('= 40');
  await reopen(page);
  await expect(widget(page, 'calculator').locator('[data-test="expr"]')).toHaveText('6×7−2');
});

test('Thermometer: warmer and colder, the arrow keys, Fahrenheit, a hidden reading', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Thermometer');
  const w = widget(page, 'thermometer');
  const slider = w.getByRole('slider', { name: /Temperature/ });
  await expect(slider).toHaveAttribute('aria-valuenow', '20');
  await w.getByRole('button', { name: 'Warmer' }).click();
  await w.getByRole('button', { name: 'Warmer' }).click();
  await expect(slider).toHaveAttribute('aria-valuenow', '22');
  await slider.focus();
  for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowDown');
  await expect(slider).toHaveAttribute('aria-valuenow', '-8');
  await expect(w.locator('.value')).toHaveText('−8°C');
  await w.getByLabel('°F').check();
  await expect(w.locator('.side')).toContainText('18 °F');
  await w.getByRole('button', { name: 'Hide the temperature' }).click();
  await expect(w.locator('.value')).toHaveText('?');
  await reopen(page);
  await expect(widget(page, 'thermometer').getByRole('slider', { name: /Temperature/ })).toHaveAttribute('aria-valuenow', '-8');
});

test('Measuring cup: more and less, another size, litres, a hidden amount', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Measuring cup');
  const w = widget(page, 'measuring-cup');
  const cup = w.getByRole('slider', { name: /Amount/ });
  await expect(cup).toHaveAttribute('aria-valuenow', '350');
  await w.getByRole('button', { name: 'More' }).click();
  await expect(cup).toHaveAttribute('aria-valuenow', '400');
  await w.getByLabel('Size').selectOption('250');
  await expect(cup).toHaveAttribute('aria-valuenow', '250');
  await w.getByLabel('Litres too').check();
  await expect(w.locator('.side')).toContainText('0.25 L');
  await w.getByRole('button', { name: 'Hide the amount' }).click();
  await expect(w.locator('.value')).toHaveText('?');
  await reopen(page);
  await expect(widget(page, 'measuring-cup').getByRole('slider', { name: /Amount/ })).toHaveAttribute('aria-valuenow', '250');
});

test('Metric converter: the chart of units, other units, mass, hidden answers', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Metric converter');
  const w = widget(page, 'metric');
  await expect(w.getByRole('table', { name: 'Chart of units' })).toContainText('2.500'); // 2 under m, then 5, 0, 0
  await expect(w.locator('.rows')).toContainText(/2\.5 m =\s*250 cm/);
  await expect(w.locator('.rows')).toContainText(/2\.5 m =\s*0\.0025 km/);
  await w.getByRole('radio', { name: 'Mass' }).click();
  await w.getByLabel('Amount').fill('1500');
  await expect(w.locator('.rows')).toContainText(/1500 g =\s*1\.5 kg/);
  await w.getByLabel('Hide the answers').check();
  await expect(w.locator('.rows')).not.toContainText('1.5 kg');
  await w.getByRole('button', { name: '? kg' }).click();
  await expect(w.locator('.rows')).toContainText(/1500 g =\s*1\.5 kg/);
  await reopen(page);
  await expect(widget(page, 'metric').getByLabel('Amount')).toHaveValue('1500');
});

test('Number bonds: parts and the whole, a hidden circle, a new bond, three parts', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Number bonds');
  const w = widget(page, 'number-bonds');
  await expect(w.getByRole('button', { name: 'The whole: 10' })).toBeVisible();
  await w.getByRole('button', { name: 'Part 1: one more' }).click();
  await expect(w.getByRole('button', { name: 'The whole: 11' })).toBeVisible();
  await w.getByRole('button', { name: 'Part 2: 4' }).click();
  await expect(w.getByRole('button', { name: 'Part 2: hidden' })).toBeVisible();
  await w.getByRole('button', { name: 'Three parts' }).click();
  await expect(w.getByRole('button', { name: /^Part 3: \d+$/ })).toBeVisible();
  await expect(w.getByRole('button', { name: 'The whole: 11' })).toBeVisible();
  await w.getByRole('button', { name: /New bond/ }).click();
  await expect(w.getByRole('button', { name: /: hidden$/ })).toHaveCount(1);
  await reopen(page);
  await expect(widget(page, 'number-bonds').getByRole('button', { name: /: hidden$/ })).toHaveCount(1);
});

test('Random number: a range, no repeats until every number has come up', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Random number');
  const w = widget(page, 'random-number');
  await w.getByLabel('From').fill('1');
  await w.getByLabel('From').press('Enter');
  await w.getByLabel('to', { exact: true }).fill('3');
  await w.getByLabel('to', { exact: true }).press('Enter');
  await w.getByLabel('No repeats').check();
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    await w.getByRole('button', { name: /Pick a number/ }).click();
    await expect(w.locator('[data-test="number"]')).toHaveAttribute('data-picks', String(i + 1));
    seen.add(await w.locator('[data-test="number"]').textContent());
  }
  expect([...seen].sort()).toEqual(['1', '2', '3']);
  await expect(w).toContainText('Every number has come up');
  await expect(w.getByRole('button', { name: /Pick a number/ })).toBeDisabled();
  await reopen(page);
  await expect(widget(page, 'random-number')).toContainText('Every number has come up');
});

test('Graph maker: a circle graph with each share, and a line graph', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Graph maker');
  const w = widget(page, 'graph-maker');
  await w.getByRole('button', { name: 'Circle graph' }).click();
  await expect(w.getByRole('img')).toHaveAttribute('aria-label', /Snowy 9 \(36 %\)/); // 9 of 25
  await expect(w.locator('.slice')).toHaveCount(5);
  await w.getByRole('button', { name: 'Line graph' }).click();
  await expect(w.locator('polyline.trend')).toBeVisible();
  await expect(w.locator('circle.dot')).toHaveCount(5);
  await reopen(page);
  await expect(widget(page, 'graph-maker').getByRole('button', { name: 'Line graph' })).toHaveAttribute('aria-pressed', 'true');
});

test('small additions: a sand timer, a bead string, 24-hour time, a set square', async ({ page }) => {
  await openSavedWidgetStack(page);
  // the Visual timer as a sand timer (in its settings)
  await addTool(page, 'Visual timer');
  await widget(page, 'visual-timer').hover();
  await page.getByRole('button', { name: 'Settings for Visual timer' }).click();
  const dialog = page.getByRole('dialog', { name: 'Tool settings' });
  await dialog.getByLabel('Looks like').selectOption('sand');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(widget(page, 'visual-timer').locator('svg.sand')).toBeVisible();
  // the Rekenrek as a bead string of 100
  await addTool(page, 'Rekenrek and abacus');
  const rk = widget(page, 'rekenrek');
  await rk.getByLabel('Mode').selectOption('string100');
  const string = rk.getByRole('slider', { name: /Bead string of 100/ });
  await string.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');
  await page.keyboard.press('ArrowRight');
  await expect(string).toHaveAttribute('aria-valuenow', '31');
  await expect(rk).toContainText('Total: 31');
  // the Teaching clock in 24-hour time, after noon
  await addTool(page, 'Teaching clock');
  const tc = widget(page, 'teaching-clock');
  await tc.getByRole('button', { name: '24-hour time' }).click();
  await expect(tc.locator('.digital')).toHaveText('03:15');
  await tc.getByRole('button', { name: 'Switch between before and after noon' }).click();
  await expect(tc.locator('.digital')).toHaveText('15:15');
  // the Protractor as a set square
  await addTool(page, 'Protractor');
  const pr = widget(page, 'protractor');
  await pr.getByLabel('Shape').selectOption('square');
  await expect(pr.locator('text.edge-num').filter({ hasText: /^10$/ })).toHaveCount(2); // the edge, both ways
  await reopen(page);
  await expect(widget(page, 'visual-timer').locator('svg.sand')).toBeVisible();
  await expect(widget(page, 'rekenrek').getByRole('slider', { name: /Bead string of 100/ })).toHaveAttribute('aria-valuenow', '31');
  await expect(widget(page, 'teaching-clock').locator('.digital')).toHaveText('15:15');
  await expect(widget(page, 'protractor').getByLabel('Shape')).toHaveValue('square');
});

// (two tests, as the timed ones wait on purpose: together they ran out of time in Firefox)
test('small additions: timed flashcards, and the Problem generator\'s sprint', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Flashcards');
  const fc = widget(page, 'flashcards');
  await fc.getByLabel('Each card for').selectOption('3');
  await expect(fc.locator('.pos')).toHaveText('1 of 4');
  await fc.getByRole('button', { name: /Timed/ }).click();
  await expect(fc.locator('.pos')).toHaveText('2 of 4', { timeout: 9000 }); // turned over, then the next
  await fc.getByRole('button', { name: /Stop/ }).click();
  await addTool(page, 'Problem generator');
  const pg = widget(page, 'problem-generator');
  await pg.getByLabel('Each fact for').selectOption('3');
  await pg.getByRole('button', { name: /1-minute sprint/ }).click();
  await expect(pg.getByRole('status')).toContainText('1 done', { timeout: 8000 });
  await pg.getByRole('button', { name: /Stop/ }).click();
  await expect(pg.getByRole('status')).toHaveCount(0);
});

test('small additions: picture bingo, circles in Draw', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Bingo caller');
  const bg = widget(page, 'bingo');
  await bg.getByLabel('Bingo').selectOption('pictures');
  await expect(bg.getByRole('list', { name: 'Called so far' }).getByRole('listitem')).toHaveCount(35);
  await bg.getByRole('button', { name: 'Call the next one' }).click();
  await expect(bg.locator('.pic-name')).not.toBeEmpty();
  // a circle in Draw: press at the centre, drag out the radius
  await addTool(page, 'Drawing pad');
  const dw = widget(page, 'draw');
  await dw.getByRole('button', { name: /Circle/ }).click();
  const pad = dw.locator('canvas');
  const box = await pad.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(dw.getByRole('button', { name: 'Undo' })).toBeEnabled();
});

test('small additions: a Link to another screen, and a list of videos', async ({ page }) => {
  await openSavedWidgetStack(page);
  await page.getByRole('button', { name: 'Add screen', exact: true }).click();
  await expect(page.locator('.stack-tab')).toHaveCount(3);
  await page.locator('.stack-tab').first().click();
  await addTool(page, 'Link');
  const ln = widget(page, 'link');
  await ln.getByLabel('Or go to a screen of this stack:').selectOption({ index: 1 });
  await ln.getByRole('button', { name: /→/ }).click();
  await expect(page.locator('.stack-tab').nth(1)).toHaveClass(/active/);
  await expect(widget(page, 'link')).toHaveCount(0); // the Link is on the first screen
  // a list of two videos
  await addTool(page, 'Video');
  const vd = widget(page, 'video');
  await vd.getByRole('textbox').fill('https://example.com/one.mp4');
  await vd.getByRole('textbox').press('Enter');
  await vd.getByRole('button', { name: '+ Another video' }).click();
  await vd.getByRole('textbox').fill('https://example.com/two.mp4');
  await vd.getByRole('textbox').press('Enter');
  await expect(vd.locator('.pos')).toHaveText('1 of 2');
  await vd.getByRole('button', { name: 'Next video' }).click();
  await expect(vd.locator('.pos')).toHaveText('2 of 2');
  await expect(vd.locator('video')).toHaveAttribute('src', 'https://example.com/two.mp4');
});

test('Spotlight while presenting: L or its button, it follows the pointer, + and − for its size', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Calculator');
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  const spot = page.locator('[data-test="spotlight"]');
  await expect(spot).toHaveCount(0);
  await page.keyboard.press('l');
  await expect(spot).toBeVisible();
  const before = await spot.getAttribute('style');
  const board = await page.locator('.board').boundingBox();
  await page.mouse.move(board.x + board.width * 0.25, board.y + board.height * 0.35); // mid-range: Firefox's 20% is 19.97%
  await expect.poll(() => spot.getAttribute('style')).not.toBe(before);
  await expect(spot).toHaveAttribute('style', /at 2\d(\.\d+)?% 3\d(\.\d+)?%/);
  await page.keyboard.press('+');
  await expect(spot).toHaveAttribute('style', /transparent 260px/);
  await page.getByRole('button', { name: 'Spotlight' }).click();
  await expect(spot).toHaveCount(0);
});

test("Presenting's buttons go to a corner with no tool under them", async ({ page }) => {
  // a lesson with a tool in both top corners of the board
  await restoreWorkspaceBackup(page, async (repo) => {
    const { stack, screen } = await repo.stacks.create({ title: 'Corners' });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'teaching-clock', w: 680, h: 460, x: 0, y: 0 });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'letter-grid', w: 520, h: 540, x: 1080, y: 0 });
  });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card', { hasText: 'Corners' }).first().click();
  await expect(page.locator('.widget').first()).toBeVisible();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await page.mouse.move(600, 400);
  await expect.poll(() => underPresentBar(page, '.widget')).toBe(0);
  // a tap between two of the buttons reaches what's under them
  const spot = await page.getByRole('button', { name: 'Spotlight' }).boundingBox();
  expect(await page.evaluate(([x, y]) => !document.elementFromPoint(x, y).closest('.present-bar'), [spot.x + spot.width + 4, spot.y + spot.height / 2])).toBe(true);
  await page.getByRole('button', { name: 'Shade' }).click();
  await expect(page.locator('.shade')).toBeVisible();
  await page.getByRole('button', { name: 'Shade' }).click();
  await page.getByRole('button', { name: 'Exit (Esc)' }).click();
  await expect(page.locator('.stack-view.presenting')).toHaveCount(0);
});

test('Cover: hides what is under it until tapped, then covers it again; its words in settings', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Cover');
  const w = widget(page, 'cover');
  await w.hover();
  await page.getByRole('button', { name: 'Settings for Cover' }).click();
  const dialog = page.getByRole('dialog', { name: 'Tool settings' });
  await dialog.getByLabel('Words on the cover').fill('Answer');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await w.getByRole('button', { name: "Show what's under Answer" }).click();
  await expect(w.getByRole('button', { name: 'Cover it again' })).toBeVisible();
  await reopen(page);
  const again = widget(page, 'cover');
  await again.getByRole('button', { name: 'Cover it again' }).click();
  await expect(again.getByRole('button', { name: "Show what's under Answer" })).toBeVisible();
});

test('Flip tiles: turn one over, all of them, back, and your own tiles', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Flip tiles');
  const w = widget(page, 'flip-tiles');
  await expect(w.locator('.tile')).toHaveCount(9);
  await w.getByRole('button', { name: 'Tile 1: tap to turn it over' }).click();
  await expect(w.getByRole('button', { name: 'orca' })).toBeVisible();
  await w.getByRole('button', { name: 'Turn them all over' }).click();
  await expect(w.getByRole('button', { name: /^Tile \d/ })).toHaveCount(0);
  await w.getByRole('button', { name: 'Turn them all back' }).click();
  await expect(w.getByRole('button', { name: /^Tile \d/ })).toHaveCount(9);
  await w.getByRole('button', { name: 'Edit the tiles' }).click();
  await w.getByLabel('Tiles, one per line').fill('7 × 8 | 56\nCapital of BC | Victoria');
  await w.getByRole('button', { name: 'Save' }).click();
  await expect(w.locator('.tile')).toHaveCount(2);
  await w.getByRole('button', { name: 'Tile Capital of BC: tap to turn it over' }).click();
  await expect(w.getByRole('button', { name: 'Victoria' })).toBeVisible();
  await reopen(page);
  await expect(widget(page, 'flip-tiles').getByRole('button', { name: 'Victoria' })).toBeVisible();
});

test('Read aloud: the words lit as they are read, pause and go on, from a word you tap', async ({ page }) => {
  // a stand-in for the computer's voice: word by word, as a real one reports them
  await page.addInitScript(() => {
    const fake = {
      speaking: false, paused: false, timer: null,
      getVoices: () => [{ name: 'Test voice', lang: 'en-CA', localService: true }],
      addEventListener() {}, removeEventListener() {},
      cancel() { this.speaking = false; clearTimeout(this.timer); },
      pause() { this.paused = true; }, resume() { this.paused = false; },
      speak(u) {
        this.speaking = true;
        const words = [...u.text.matchAll(/\S+/g)];
        let i = 0;
        const step = () => {
          if (!this.speaking) return;
          if (!this.paused) {
            if (i >= words.length) { this.speaking = false; if (u.onend) u.onend({}); return; }
            if (u.onboundary) u.onboundary({ name: 'word', charIndex: words[i].index });
            i++;
          }
          this.timer = setTimeout(step, 150);
        };
        this.timer = setTimeout(step, 20);
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
  await openSavedWidgetStack(page);
  await addTool(page, 'Read aloud');
  const w = widget(page, 'read-aloud');
  const lit = w.locator('.word.lit');
  await w.getByRole('button', { name: /Read aloud/ }).click();
  await expect(lit).toHaveText('The');
  await expect(lit).toHaveText('sails');
  await w.getByRole('button', { name: /Pause/ }).click();
  const paused = await lit.textContent();
  await page.waitForTimeout(500);
  await expect(lit).toHaveText(paused);
  await w.getByRole('button', { name: /Go on/ }).click();
  await expect(lit).not.toHaveText(paused);
  await w.getByRole('button', { name: /Stop/ }).click();
  await expect(lit).toHaveCount(0);
  await w.getByRole('button', { name: 'heron' }).click(); // from a word
  await expect(lit).toHaveText('heron');
  await expect(lit).toHaveCount(0, { timeout: 5000 }); // read to the end
  await expect(w.getByRole('button', { name: /Read aloud/ })).toBeVisible();
});

test('Word cloud on the board: typed words, the most-sent biggest, one taken out and back', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Word cloud');
  const w = widget(page, 'word-cloud');
  await expect(w).toContainText('No words yet');
  await w.getByLabel('Words to add, separated by commas').fill('sunny, rainy, Sunny, windy');
  await w.getByRole('button', { name: 'Add', exact: true }).click();
  const cloud = w.getByRole('group', { name: /Word cloud/ });
  await expect(cloud.getByRole('button')).toHaveCount(3);
  const big = await cloud.getByRole('button', { name: 'sunny' }).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const small = await cloud.getByRole('button', { name: 'rainy' }).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(big).toBeGreaterThan(small);
  await cloud.getByRole('button', { name: 'rainy' }).click();
  await expect(cloud.getByRole('button')).toHaveCount(2);
  await reopen(page);
  const again = widget(page, 'word-cloud');
  await again.getByRole('button', { name: 'Show the 1 word taken out' }).click();
  await expect(again.getByRole('group', { name: /Word cloud/ }).getByRole('button')).toHaveCount(3);
  await again.getByRole('button', { name: 'Clear the cloud' }).click();
  await expect(again).toContainText('No words yet');
});

test.describe('on a Classroom Stack server', () => {
  const SERVER = 'http://127.0.0.1:4174';
  test.use({ baseURL: SERVER });
  test('Word cloud from students\' devices: a code, up to three words each, counted together', async ({ page, browser }) => {
    const made = await page.request.post('/api/v1/auth/signup', { headers: { origin: SERVER }, data: { email: `cloud-${Date.now()}@school.example`, password: 'correct horse battery' } });
    expect(made.status()).toBe(201);
    await openSavedWidgetStack(page);
    await addTool(page, 'Word cloud');
    const w = widget(page, 'word-cloud');
    await w.getByRole('button', { name: /Students send words/ }).click();
    const code = (await w.getByText(/^\d{6}$/).first().textContent()).trim();
    // one student on the join page
    const phone = await (await browser.newContext({ baseURL: SERVER })).newPage();
    try {
      await phone.goto(`/join/?code=${code}`);
      await expect(phone.getByRole('heading', { name: 'One word about today' })).toBeVisible();
      await phone.getByLabel('Your word').fill('Exciting');
      await phone.getByRole('button', { name: 'Send' }).click();
      await expect(phone.getByText('Send a word or two: up to 2 more.')).toBeVisible();
      await phone.getByLabel('Your word').fill('funny');
      await phone.getByRole('button', { name: 'Send' }).click();
      await expect(phone.getByText('Send a word or two: 1 more.')).toBeVisible();
      // another through the API
      expect((await page.request.post(`/api/v1/join/${code}/vote`, { data: { voter: 'device-ben-456', text: 'exciting' } })).ok()).toBe(true);
      const cloud = w.getByRole('group', { name: /Word cloud/ });
      await expect(cloud.getByRole('button')).toHaveCount(2);
      await expect(w).toContainText('2 students sent words');
      const big = await cloud.getByRole('button', { name: 'Exciting' }).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      const small = await cloud.getByRole('button', { name: 'funny' }).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(big).toBeGreaterThan(small);
      await w.getByRole('button', { name: 'End' }).click();
      await expect(w.getByRole('button', { name: /Students send words/ })).toBeVisible();
    } finally {
      await phone.context().close();
    }
  });

  test('Buzzers on students\' devices: a name each, then who buzzed first; the next question starts again', async ({ page, browser }) => {
    const made = await page.request.post('/api/v1/auth/signup', { headers: { origin: SERVER }, data: { email: `buzz-${Date.now()}@school.example`, password: 'correct horse battery' } });
    expect(made.status()).toBe(201);
    await openSavedWidgetStack(page);
    await addTool(page, 'Buzzers');
    const w = widget(page, 'buzzers');
    await w.getByRole('radio', { name: "On students' devices" }).click();
    await w.getByRole('button', { name: /Start the buzzers/ }).click();
    const code = (await w.getByText(/^\d{6}$/).first().textContent()).trim();
    const phone = await (await browser.newContext({ baseURL: SERVER })).newPage();
    try {
      await phone.goto(`/join/?code=${code}`);
      await phone.getByLabel('Nickname').fill('Ava');
      await phone.getByRole('button', { name: 'Join', exact: true }).click();
      // Ben buzzes first, from another device (through the API)
      expect((await page.request.post(`/api/v1/join/${code}/name`, { data: { voter: 'device-ben-456', name: 'Ben' } })).ok()).toBe(true);
      expect((await page.request.post(`/api/v1/join/${code}/buzz`, { data: { voter: 'device-ben-456' } })).ok()).toBe(true);
      await phone.getByRole('button', { name: 'Buzz!' }).click();
      await expect(phone.getByRole('status')).toHaveText('You buzzed 2nd!');
      const order = w.getByRole('list', { name: 'Who buzzed, in order' }).getByRole('listitem');
      await expect(order).toHaveCount(2);
      await expect(order.first()).toContainText('Ben');
      await expect(w).toContainText('2 players');
      await w.getByRole('button', { name: 'Next question' }).click();
      await expect(phone.getByRole('button', { name: 'Buzz!' })).toBeVisible();
      await expect(w.getByRole('status')).toHaveText('Waiting for a buzz…');
      await w.getByRole('button', { name: 'Turn the buzzers off' }).click();
      await expect(phone.getByText('The buzzers are off for now.')).toBeVisible();
      await w.getByRole('button', { name: 'End' }).click();
      await expect(w.getByRole('button', { name: /Start the buzzers/ })).toBeVisible();
    } finally {
      await phone.context().close();
    }
  });
});

async function addStudents(page, w, names = ['Ava', 'Ben', 'Chloé', 'Dev']) {
  await w.getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill(names.join('\n'));
  await page.getByRole('button', { name: 'Save students' }).click();
}

test('Hall pass: one out at a time, how long, back, and today\'s passes', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Hall pass');
  const w = widget(page, 'hall-pass');
  await addStudents(page, w);
  await w.getByRole('button', { name: /Water/ }).click();
  await w.getByRole('button', { name: 'Ava leaves' }).click();
  await expect(w.getByRole('list', { name: 'Out now' })).toContainText('💧 Ava');
  await expect(w.getByRole('timer')).toHaveText(/^0:0\d$/);
  await expect(w.getByRole('button', { name: 'Ben leaves' })).toBeDisabled();
  await expect(w.getByRole('status')).toHaveText('Wait until someone is back.');
  await w.getByRole('button', { name: 'Back' }).click();
  await expect(w).toContainText('Everyone is in the room.');
  await w.getByRole('button', { name: "Show today's passes" }).click();
  await expect(w.getByRole('button', { name: 'Ava leaves' })).toContainText('· 1');
});

test('Dismissal: ways home set up, ticked off as they go, a group called', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Dismissal');
  const w = widget(page, 'dismissal');
  await addStudents(page, w);
  await w.getByRole('button', { name: 'Set up' }).click();
  await w.getByLabel('How Ava goes home').selectOption({ label: '🚌 Bus' });
  await w.getByLabel('How Ben goes home').selectOption({ label: '🚶 Walkers' });
  await w.getByRole('button', { name: 'Done' }).click();
  const bus = w.getByRole('region', { name: '🚌 Bus' });
  await expect(bus).toContainText('Ava');
  await expect(w.getByRole('region', { name: 'Not set' })).toContainText('Chloé');
  await bus.getByRole('button', { name: 'Ava has gone' }).click();
  await expect(bus).toContainText('0 left');
  await bus.getByRole('button', { name: 'Call' }).click();
  await expect(bus.getByRole('button', { name: 'Here!' })).toHaveAttribute('aria-pressed', 'true');
  await expect(w).toContainText('1 of 4 gone');
  await reopen(page);
  await expect(widget(page, 'dismissal')).toContainText('1 of 4 gone');
});

test('Learning goals, Rubric and Four corners', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Learning goals');
  const lg = widget(page, 'learning-goals');
  await expect(lg).toContainText('We are learning to');
  await lg.getByRole('checkbox', { name: /show it with fraction strips/ }).click();
  await expect(lg).toContainText('1 of 3 ticked');
  await lg.getByRole('button', { name: 'Edit' }).click();
  await lg.getByLabel('The goal and the success criteria').fill('round numbers to the nearest ten\nI can find the tens on either side');
  await lg.getByRole('button', { name: 'Save' }).click();
  await expect(lg).toContainText('round numbers to the nearest ten');
  await expect(lg.getByRole('checkbox')).toHaveCount(1);
  // the rubric: BC's proficiency scale, a box marked
  await addTool(page, 'Rubric');
  const rb = widget(page, 'rubric');
  await expect(rb.getByRole('columnheader', { name: 'Proficient' })).toBeVisible();
  const box = rb.getByRole('button', { name: /^Ideas, Proficient:/ });
  await box.click();
  await expect(box).toHaveAttribute('aria-pressed', 'true');
  await rb.getByRole('button', { name: 'Clear the marks' }).click();
  await expect(box).toHaveAttribute('aria-pressed', 'false');
  // four corners: the countdown to move, then the game
  await addTool(page, 'Four corners');
  const fc = widget(page, 'four-corners');
  await expect(fc).toContainText('Winter');
  await fc.getByRole('button', { name: 'Move!' }).click();
  await expect(fc.getByRole('timer')).toHaveText(/^(20|19)$/);
  await fc.getByRole('button', { name: 'Game' }).click();
  await fc.getByRole('button', { name: /Call a corner/ }).click();
  await expect(fc).toContainText(/Corner [ABCD]!/);
  await expect(fc).toContainText('Round 1');
});

test('Sticky notes and a Venn diagram: add, move, sort', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Sticky notes');
  const sn = widget(page, 'sticky-notes');
  await expect(sn.getByRole('group', { name: /^Note \d$/ })).toHaveCount(3);
  await sn.getByRole('button', { name: '+ Note' }).click();
  await sn.getByRole('textbox', { name: 'Note 4' }).fill('Bring a jacket for the walk');
  const note = sn.getByRole('group', { name: 'Note 4' });
  const before = await note.getAttribute('style');
  await sn.getByRole('button', { name: /^Note 4: drag to move it/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => note.getAttribute('style')).not.toBe(before);
  await sn.getByRole('button', { name: 'Note 1: remove it' }).click();
  await expect(sn.getByRole('group', { name: /^Note \d$/ })).toHaveCount(3);
  // the Venn diagram: a word into one circle, another into both
  await addTool(page, 'Venn diagram');
  const vn = widget(page, 'venn');
  await expect(vn.getByRole('button', { name: /outside the circles/ })).toHaveCount(6);
  const area = await vn.locator('.area').boundingBox();
  const dragTo = async (word, fx, fy) => {
    const chip = await vn.getByRole('button', { name: new RegExp('^' + word + ',') }).boundingBox();
    await page.mouse.move(chip.x + chip.width / 2, chip.y + chip.height / 2);
    await page.mouse.down();
    await page.mouse.move(area.x + area.width * fx, area.y + area.height * fy, { steps: 6 });
    await page.mouse.up();
  };
  await dragTo('purr', 0.24, 0.4);
  await expect(vn.getByRole('button', { name: /^purr, Cats:/ })).toBeVisible();
  await dragTo('pets', 0.5, 0.4);
  await expect(vn.getByRole('button', { name: /^pets, Cats \+ Dogs:/ })).toBeVisible();
  await expect(vn).toContainText('Cats: 2');
  await expect(vn).toContainText('1 in more than one');
  await reopen(page);
  await expect(widget(page, 'sticky-notes').getByRole('textbox', { name: 'Note 3' })).toHaveValue('Bring a jacket for the walk'); // note 1 went, so it's the third now
  await expect(widget(page, 'venn')).toContainText('Cats: 2');
});

test('Crossword: typed along a word, checked, shown, and printed with the answers', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Crossword');
  const w = widget(page, 'crossword');
  await w.getByRole('button', { name: /A black and white whale/ }).click();
  await expect(w.locator('.cell input:focus')).toHaveCount(1);
  await page.keyboard.type('orca');
  await w.getByRole('button', { name: /A boat that carries cars/ }).click();
  await expect(w.locator('.cell input:focus')).toHaveCount(1);
  await page.keyboard.type('fxrry');
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.cell.wrong')).toHaveCount(1);
  await expect(w.locator('.cell.wrong input')).toHaveValue('X');
  await w.getByRole('button', { name: 'Show this word' }).click();
  await expect(w.locator('.cell.wrong')).toHaveCount(0);
  await w.getByRole('button', { name: 'Show them all' }).click();
  await expect(w.getByRole('status')).toContainText('Solved!');
  await reopen(page);
  const again = widget(page, 'crossword');
  await expect(again.getByRole('status')).toContainText('Solved!');
  const squares = await again.locator('.cell').count();
  await quietPrint(page);
  const popup = page.waitForEvent('popup');
  await again.getByRole('button', { name: 'Print' }).click();
  const sheet = await popup;
  await expect(sheet.locator('li')).toHaveCount(6);
  await expect(sheet.locator('.answers td:not(.x)')).toHaveCount(squares);
  await sheet.close();
});

test('Code lock: a wrong code shakes it, the right one opens it; letters and a message of our own', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Code lock');
  const w = widget(page, 'code-lock');
  for (const k of ['1', '2', '3', '4']) await w.getByRole('button', { name: k, exact: true }).click();
  await w.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(w).toContainText('1 try');
  await expect(w.locator('.lock.shake')).toHaveCount(0);
  await w.getByLabel('Code lock: you can type the code too').focus();
  await page.keyboard.type('2468');
  await page.keyboard.press('Enter');
  await expect(w.getByRole('status')).toContainText('The next clue is under the clock.');
  await w.getByRole('button', { name: /Lock it again/ }).click();
  await w.getByRole('button', { name: 'Set the lock' }).click();
  await w.getByLabel('The code', { exact: true }).fill('cat');
  await w.getByLabel('The message when it opens').fill('Look under the mat.');
  await w.getByRole('button', { name: 'Save' }).click();
  await expect(w.getByRole('button', { name: 'Z', exact: true })).toBeVisible();
  await reopen(page);
  const again = widget(page, 'code-lock');
  for (const k of ['C', 'A', 'T']) await again.getByRole('button', { name: k, exact: true }).click();
  await again.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(again.getByRole('status')).toContainText('Look under the mat.');
});

test('Hot potato: the music plays until it stops, and the rounds are counted', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Hot potato');
  const w = widget(page, 'hot-potato');
  await w.getByLabel('Shortest time').selectOption('5');
  await w.getByRole('button', { name: /Start the music/ }).click();
  await expect(w.getByRole('status')).toHaveText('Pass it on!');
  await w.getByRole('button', { name: /Stop now/ }).click();
  await expect(w.getByRole('status')).toHaveText('Stop! Who has it?');
  await expect(w).toContainText('1 round');
  await reopen(page);
  await expect(widget(page, 'hot-potato')).toContainText('1 round');
  await expect(widget(page, 'hot-potato').getByLabel('Shortest time')).toHaveValue('5');
});

test('Reaction timer: too soon, then a time on the board with a name', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Reaction timer');
  const w = widget(page, 'reaction-timer');
  await w.getByRole('button', { name: 'Start' }).click();
  await expect(w.getByRole('status')).toHaveText('Wait for green…');
  await w.locator('.rt').click();
  await expect(w.getByRole('status')).toHaveText('Too soon!');
  await w.getByLabel('Whose turn?').fill('Ava B');
  await w.getByRole('button', { name: 'Again' }).click();
  await expect(w.getByRole('status')).toHaveText('Tap!', { timeout: 8000 });
  await page.keyboard.press(' ');
  await expect(w.getByRole('status')).toHaveText(/^\d+ ms$/);
  await expect(w.getByRole('list', { name: 'The fastest' })).toContainText(/1\. Ava B \d+ ms/);
  await reopen(page);
  await expect(widget(page, 'reaction-timer').getByRole('list', { name: 'The fastest' })).toContainText('Ava B');
});

test('Birthday cake: candles blown out one by one, then happy birthday; lit again', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Birthday cake');
  const w = widget(page, 'birthday-cake');
  await w.getByLabel('Name').pressSequentially('Ben'); // key by key: each keystroke saves
  await w.getByLabel('Candles', { exact: true }).selectOption('3');
  await expect(w.getByRole('button', { name: /^Blow out candle/ })).toHaveCount(3);
  await w.getByRole('button', { name: 'Blow out candle 1' }).click({ force: true }); // a flame never holds still
  await w.getByRole('button', { name: 'Blow out candle 2' }).click({ force: true });
  await w.getByRole('button', { name: 'Blow out candle 3' }).focus();
  await page.keyboard.press('Enter');
  await expect(w.getByRole('status')).toContainText('Happy birthday, Ben!');
  await reopen(page);
  const again = widget(page, 'birthday-cake');
  await expect(again.getByRole('status')).toContainText('Happy birthday, Ben!');
  await again.getByRole('button', { name: /Light them again/ }).click();
  await expect(again.getByRole('button', { name: /^Blow out candle/ })).toHaveCount(3);
  await again.getByRole('button', { name: /Sing along/ }).click();
  await expect(again.getByRole('button', { name: /Sing along/ })).toBeDisabled();
  await expect(again.locator('.foot').getByRole('button', { name: /Blow/ })).toBeDisabled();
});

test('Get to know you: one prompt at a time, a grid to print, a timer for two truths and a lie', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Get to know you');
  const w = widget(page, 'get-to-know');
  await expect(w).toContainText('Stand up if you have a pet.');
  await w.getByRole('button', { name: /Next/ }).click();
  await expect(w).toContainText('Stand up if you were born in another province.');
  await w.getByLabel('Activity').selectOption({ label: 'Find someone who' });
  await expect(w.locator('.cell')).toHaveCount(16);
  await quietPrint(page);
  const popup = page.waitForEvent('popup');
  await w.getByRole('button', { name: /Print the grid/ }).click();
  const sheet = await popup;
  await expect(sheet.locator('td')).toHaveCount(16);
  await sheet.close();
  await w.getByLabel('Activity').selectOption({ label: 'Two truths and a lie' });
  await w.getByRole('button', { name: /3 minutes/ }).click();
  await expect(w.getByRole('timer')).toHaveText(/^(3:00|2:5\d)$/);
  await reopen(page);
  await expect(widget(page, 'get-to-know').getByLabel('Activity')).toHaveValue('twoTruths');
});

test('Weather: the sky and the temperature, what to wear, and the week', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Weather');
  const w = widget(page, 'weather');
  await expect(w).toContainText('8 °C');
  await w.getByRole('button', { name: 'Warmer' }).click();
  await w.getByRole('button', { name: 'Warmer' }).click();
  await expect(w).toContainText('10 °C');
  await w.getByRole('radio', { name: 'Snowy' }).click();
  await expect(w.locator('.wear')).toContainText('a sweater');
  await expect(w.locator('.wear')).toContainText('boots and snow pants');
  await w.getByRole('button', { name: "Save today's weather" }).click();
  await expect(w.getByRole('button', { name: 'Saved for today' })).toBeDisabled();
  await expect(w.getByRole('list', { name: 'This week' }).getByRole('listitem')).toHaveCount(1);
  await reopen(page);
  await expect(widget(page, 'weather')).toContainText('10 °C');
  await expect(widget(page, 'weather').getByRole('list', { name: 'This week' })).toContainText('10°');
});

test('Map of Europe: tap to name, the smallest as dots, names, seas and capitals, colour, and the quiz', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Map of Europe');
  const w = widget(page, 'europe-map');
  await w.getByRole('button', { name: 'France' }).press('Enter');
  await expect(w.getByRole('status')).toHaveText('France · capital: Paris');
  await w.getByRole('button', { name: 'Monaco' }).click();
  await expect(w.getByRole('status')).toHaveText('Monaco · capital: Monaco');
  await expect(w.locator('text.label', { hasText: 'Germany' })).toBeVisible();
  await expect(w.locator('text.sea', { hasText: 'North Sea' })).toBeVisible();
  await w.getByLabel('Capitals', { exact: true }).check();
  await expect(w.locator('text.cap-name', { hasText: 'Warsaw' })).toBeVisible();
  await w.getByRole('radio', { name: 'Colour' }).click();
  await w.getByRole('button', { name: 'Italy' }).press('Enter');
  await expect(w.getByRole('button', { name: 'Italy' })).toHaveCSS('fill', 'rgb(225, 58, 138)');
  // in the quiz, places are numbered (so the answer isn't given away), in the map's order
  const order = await w.locator('svg path.region').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  await w.getByRole('radio', { name: 'Quiz' }).click();
  const q = (await w.locator('.q').textContent()).replace('Find: ', '').trim();
  await w.getByRole('button', { name: `Place ${order.indexOf(q) + 1}`, exact: true }).press('Enter');
  await expect(w).toContainText('1 of 1 right');
  await reopen(page);
  await expect(widget(page, 'europe-map').getByRole('button', { name: /^Place / }).first()).toBeVisible();
});

test('Linking cubes: tap to add, a train counted, split by dragging, moved by key, put away off the mat', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Linking cubes');
  const w = widget(page, 'linking-cubes');
  for (const c of ['Red', 'Red', 'Blue', 'Yellow']) await w.getByRole('button', { name: `Add a cube: ${c}` }).click();
  await expect(w.getByRole('status')).toHaveText('4 cubes');
  await expect(w.locator('.count')).toHaveText('4');
  await expect(w.getByRole('button', { name: 'Blue cube, 3 of 4 in its train' })).toBeVisible();
  // the blue cube, and the yellow one after it, dragged two rows down: two trains of two
  const drag = async (box, x, y) => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 6 });
    await page.mouse.up();
  };
  const blue = await w.getByRole('button', { name: /^Blue cube/ }).boundingBox();
  await drag(blue, blue.x + blue.width / 2, blue.y + blue.height * 2.5);
  await expect(w.locator('.count')).toHaveText(['2', '2']);
  // by key: the yellow one, one square right, on its own
  await w.getByRole('button', { name: /^Yellow cube/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(w.getByRole('button', { name: 'Yellow cube', exact: true })).toBeVisible();
  // the red train, dragged off the mat, is put away
  const red = await w.getByRole('button', { name: 'Red cube, 1 of 2 in its train' }).boundingBox();
  const mat = await w.locator('.mat').boundingBox();
  await drag(red, red.x + red.width / 2, mat.y - 80);
  await expect(w.getByRole('status')).toHaveText('2 cubes');
  await reopen(page);
  await expect(widget(page, 'linking-cubes').getByRole('status')).toHaveText('2 cubes');
});

test('Label a picture: labels hidden until a pin is tapped, all shown, and a pin of our own', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Label a picture');
  const w = widget(page, 'label-picture');
  await expect(w.getByRole('button', { name: /^Pin \d$/ })).toHaveCount(4);
  await w.getByRole('button', { name: 'Pin 1', exact: true }).click();
  await expect(w.getByRole('button', { name: 'Pin 1: Flower' })).toHaveCount(2); // the pin and its line in the list
  await expect(w.locator('.tag', { hasText: 'Flower' })).toBeVisible();
  await w.getByRole('button', { name: 'Show all' }).click();
  await expect(w.locator('.tag')).toHaveCount(4);
  await w.getByRole('button', { name: 'Hide all' }).click();
  await expect(w.locator('.tag')).toHaveCount(0);
  // a pin of our own, placed with a tap and labelled
  await w.getByRole('button', { name: 'Edit' }).click();
  await w.getByRole('button', { name: /Add a pin/ }).click();
  const stage = await w.locator('.stage').boundingBox();
  await page.mouse.click(stage.x + stage.width * 0.8, stage.y + stage.height * 0.2);
  await expect(w.getByLabel('Label 5')).toBeFocused();
  await page.keyboard.type('Sun'); // key by key: each keystroke saves
  await expect(w.getByLabel('Label 5')).toHaveValue('Sun');
  await w.getByRole('button', { name: 'Done' }).click();
  await w.getByRole('button', { name: 'Show label 5' }).click();
  await expect(w.locator('.tag', { hasText: 'Sun' })).toBeVisible();
  await reopen(page);
  await expect(widget(page, 'label-picture').locator('.pin')).toHaveCount(5);
});

test('Buzzers on this screen: the first team lights up (keys too), the rest wait, and the next question', async ({ page }) => {
  await openSavedWidgetStack(page);
  await addTool(page, 'Buzzers');
  const w = widget(page, 'buzzers');
  await w.getByLabel('Buzzers: keys 1 to 4 buzz too').focus();
  await page.keyboard.press('2');
  await expect(w.getByRole('status')).toHaveText('Blue team was first!');
  await expect(w.getByRole('button', { name: /^Red team buzzes/ })).toBeDisabled();
  await w.getByRole('button', { name: 'Next question' }).click();
  await expect(w.getByRole('status')).toHaveText('Waiting for a buzz…');
  await w.getByLabel('Teams', { exact: true }).selectOption('4');
  await w.getByRole('button', { name: /^Gold team buzzes/ }).click();
  await expect(w.getByRole('status')).toHaveText('Gold team was first!');
  await reopen(page);
  await expect(widget(page, 'buzzers').getByRole('status')).toHaveText('Gold team was first!');
});

test('Activity clock: the steps on the clock face, started now, the one now and its time left; our own steps; ready again the next day', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-14T08:47:00') });
  await openSavedWidgetStack(page);
  await addTool(page, 'Activity clock');
  const w = widget(page, 'activity-clock');
  await expect(w.getByRole('status')).toHaveText('Not started yet');
  await expect(w.locator('.face path')).toHaveCount(5); // the five sample steps fit in the next hour
  await w.getByRole('button', { name: /Start now/ }).click();
  await expect(w.getByRole('status')).toHaveText(/^Now: Warm-up · [45] min left$/);
  await expect(w.getByRole('list', { name: 'The steps' }).locator('li.on')).toContainText('Warm-up');
  await w.getByRole('button', { name: 'Edit' }).click();
  await w.getByLabel('Steps, one per line').fill('Reading | 20\nWriting | 25');
  await w.getByRole('button', { name: 'Save' }).click();
  await expect(w.getByRole('status')).toHaveText(/^Now: Reading · (19|20) min left$/);
  await expect(w.locator('.face path')).toHaveCount(2);
  await reopen(page);
  const again = widget(page, 'activity-clock');
  await expect(again.getByRole('status')).toContainText('Now: Reading');
  await again.getByRole('button', { name: /Stop/ }).click();
  await expect(again.getByRole('status')).toHaveText('Not started yet');
  // started again, then the next morning: ready to start, not "All done!"
  await again.getByRole('button', { name: /Start now/ }).click();
  await expect(again.getByRole('status')).toContainText('Now: Reading');
  await page.clock.fastForward('24:00:00');
  await expect(again.getByRole('status')).toHaveText('Not started yet');
});
