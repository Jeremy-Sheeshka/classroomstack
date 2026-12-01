// A picture of each tool for its page on the site (npm run shots -- site-tools), saved straight into
// apps/site/public/tools/<type>.webp. Each tool opens on its own (?solo=<type>); the clock is pinned to a
// school morning. A few taps first show each tool doing its job, and the people tools share one made-up
// class (every tool on its own uses one class list). Tools that need the teacher's own file or a web page
// show their icon on the site instead (toolPicture in apps/site/src/site.js), so they aren't shot here.
// The Class quiz needs a server and players: its picture comes from e2e/quizgame.spec.mjs (SITE_SHOT=1).
// TOOLS=traffic-light,poll npm run shots -- site-tools   redoes just those.
import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tools, toolPicture } from '../apps/site/src/site.js';
import { siteWebp, SITE_STYLE } from './webp.mjs';

const OUT = 'apps/site/public/tools';
const MORNING = new Date('2026-10-14T08:47:00');
const ONLY = process.env.TOOLS ? new Set(process.env.TOOLS.split(',')) : null;
const CLASS = ['Ava', 'Ben', 'Chloé', 'Dev', 'Emeka', 'Farah', 'Gus', 'Hana', 'Isla', 'Jun', 'Kai', 'Lina', 'Mateo', 'Noor', 'Owen', 'Priya', 'Rosa', 'Sam', 'Tia', 'Yusuf'];
const tap = (w, name, times = 1) => async () => { for (let i = 0; i < times; i++) await w.getByRole('button', { name, exact: typeof name === 'string' }).click(); };
const SETUP = {
  'traffic-light': (w) => w.getByRole('radio', { name: 'Go ahead' }).click(),
  'class-points': (w) => tap(w, /Add a marble/, 7)(),
  'group-maker': (w) => tap(w, 'Make groups')(),
  stations: (w) => tap(w, 'Make groups')(),
  seating: async (w) => {
    await w.getByLabel('Layout').selectOption('groups');
    await tap(w, 'Random seats')();
  },
  'story-dice': (w) => tap(w, /Roll the story dice/)(),
  'word-guess': async (w) => {
    await tap(w, 'Pick from my list')();
    for (const letter of ['E', 'A', 'S']) await w.getByRole('button', { name: `Guess ${letter}` }).click();
  },
  'playing-cards': (w) => tap(w, 'Deal')(),
  todos: async (w) => {
    for (const item of ['Return library books', 'Hand out the field trip forms', 'Water the bean plants']) {
      await w.getByRole('textbox', { name: 'Add a task' }).fill(item);
      await w.getByRole('textbox', { name: 'Add a task' }).press('Enter');
    }
    await w.getByRole('checkbox').first().check();
  },
  poll: async (w) => {
    await tap(w, 'How well do you understand?')();
    await tap(w, 'Start voting')();
    await tap(w, 'Vote for 👍 Got it', 9)();
    await tap(w, 'Vote for 👌 Almost', 5)();
    await tap(w, 'Vote for 👎 I need help', 2)();
  },
  'qr-code': async (w) => {
    await w.getByRole('textbox').fill('https://classroomstack.com');
    await tap(w, 'Show')();
  },
  text: (w) => w.locator('textarea').fill('Good morning!\nHang up your coat, then start your bell work.'),
  participation: async (w) => {
    for (const name of ['Ava', 'Ben', 'Dev', 'Farah', 'Hana', 'Jun', 'Noor', 'Rosa']) await w.getByRole('button', { name: `${name} shared` }).click();
    await w.getByRole('button', { name: 'Ben shared' }).click();
    await tap(w, "Who's next?")();
  },
  agenda: async (w) => {
    await w.getByRole('checkbox', { name: 'Done: Do now' }).click();
    await w.getByRole('button', { name: 'Start: Mini lesson' }).click();
  },
  calculator: async (w) => { for (const k of ['1', '2', 'Times', '4', 'Plus', '3']) await tap(w, k)(); },
  'word-cloud': async (w) => {
    await w.getByLabel('Words to add, separated by commas').fill('rainy, cozy, sunny, rainy, windy, rainy, foggy, sunny, cozy, stormy, rainy');
    await tap(w, 'Add')();
  },
  buzzers: (w) => w.getByRole('button', { name: /^Blue team buzzes/ }).click(),
  crossword: async (w) => {
    for (const [clue, word] of [[/A black and white whale/, 'orca'], [/Where boats tie up/, 'harbour']]) {
      await w.getByRole('button', { name: clue }).click();
      await w.page().keyboard.type(word);
    }
  },
  'code-lock': async (w) => { for (const k of ['2', '4']) await tap(w, k)(); },
  'birthday-cake': async (w) => {
    await w.getByLabel('Name').pressSequentially('Rosa');
    await w.getByLabel('Candles', { exact: true }).selectOption('9');
    for (const n of [2, 5, 7]) await w.getByRole('button', { name: `Blow out candle ${n}` }).click({ force: true }); // a flame never holds still
  },
  'linking-cubes': async (w) => {
    for (const [colour, n] of [['Red', 3], ['Blue', 3], ['Yellow', 4]]) await tap(w, `Add a cube: ${colour}`, n)();
  },
  'label-picture': (w) => tap(w, 'Show all')(),
  poster: async (w) => {
    // our own picture to blow up: a landscape painted here, nobody else's
    const page = w.page();
    const url = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 1600; c.height = 1200;
      const g = c.getContext('2d');
      const sky = g.createLinearGradient(0, 0, 0, 800);
      sky.addColorStop(0, '#7EC8F2'); sky.addColorStop(1, '#D9F1FB');
      g.fillStyle = sky; g.fillRect(0, 0, 1600, 1200);
      g.fillStyle = '#FFC93C'; g.beginPath(); g.arc(1250, 260, 120, 0, Math.PI * 2); g.fill();
      const hill = (colour, pts) => { g.fillStyle = colour; g.beginPath(); g.moveTo(0, 1200); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(1600, 1200); g.fill(); };
      hill('#5B7F9E', [[0, 760], [300, 420], [560, 700], [860, 360], [1180, 720], [1600, 520]]);
      hill('#3E8E5E', [[0, 900], [400, 760], [800, 880], [1200, 760], [1600, 880]]);
      g.fillStyle = '#4FA3D9'; g.fillRect(0, 980, 1600, 220);
      for (const x of [180, 260, 1380, 1460]) { g.fillStyle = '#2E6B45'; g.beginPath(); g.moveTo(x, 760); g.lineTo(x - 50, 940); g.lineTo(x + 50, 940); g.fill(); }
      return c.toDataURL('image/png');
    });
    await w.getByRole('button', { name: 'Choose a picture' }).click();
    await page.getByRole('dialog', { name: 'Choose a picture' }).getByLabel('From this computer').setInputFiles({ name: 'Our mountains.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') });
    await expect(w.locator('svg.grid image')).toBeVisible();
  },
  certificates: async (w) => {
    await tap(w, 'Set up')();
    await w.getByLabel('Signed by').fill('Ms. Rivers');
    await tap(w, 'Done')();
  },
  'step-by-step': (w) => tap(w, /^Next/, 2)(),
  'activity-clock': (w) => tap(w, /Start now/)(),
  'hall-pass': (w) => tap(w, 'Ava leaves')(),
  dismissal: async (w) => {
    await tap(w, 'Set up')();
    for (const [name, way] of [['Ava', '🚌 Bus'], ['Ben', '🚶 Walkers'], ['Chloé', '🚌 Bus'], ['Dev', '🚗 Pick-up'], ['Emeka', '🚶 Walkers'], ['Farah', '🚌 Bus']]) {
      await w.getByLabel(`How ${name} goes home`).selectOption({ label: way });
    }
    await tap(w, 'Done')();
    await tap(w, 'Ava has gone')();
  },
};
const ELSEWHERE = new Set(['noise-meter']); // made in noise-meter.shots.mjs
const shot = tools.filter((t) => toolPicture(t) && !ELSEWHERE.has(t.type) && (!ONLY || ONLY.has(t.type)));

test('site-tools', async ({ page }) => {
  test.setTimeout(30 * 60_000);
  mkdirSync(OUT, { recursive: true });
  page.on('dialog', (d) => d.accept());
  page.setDefaultTimeout(15_000); // a setup tap that can't happen fails here, rather than waiting out the test
  await page.clock.setFixedTime(MORNING);
  await page.setViewportSize({ width: 1200, height: 750 });

  // the made-up class, through the class list tool (its database is shared by every tool on its own)
  await page.goto('/?solo=class-list');
  await page.locator('.solo-widget').getByRole('button', { name: 'Add students' }).click();
  await page.getByLabel('Student names, one per line').fill(CLASS.join('\n'));
  await page.getByRole('button', { name: 'Save students' }).click();
  await expect(page.locator('.solo-widget')).toContainText('Chloé');

  for (const tool of shot) {
    await page.goto(`/?solo=${tool.type}`);
    const w = page.locator(`.solo-widget[data-widget-type="${tool.type}"]`);
    await expect(w.locator('.widget-body > *').first()).toBeVisible();
    if (SETUP[tool.type]) await SETUP[tool.type](w);
    await page.addStyleTag({ content: SITE_STYLE });
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(1, 1);
    await page.waitForTimeout(900); // pictures, transitions
    writeFileSync(`${OUT}/${tool.type}.webp`, await siteWebp(page));
  }
});
