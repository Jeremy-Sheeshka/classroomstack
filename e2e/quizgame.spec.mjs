// W6-17: the class quiz game, on the e2e server: a 5-question game with 3 student devices (made-up
// nicknames), the answer shown when everyone has answered, the leaderboard, and the podium.
import { test, expect } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { newStack, widget } from './helpers.mjs';
import { siteWebp, SITE_STYLE } from '../e2e-shots/webp.mjs';

const SERVER = 'http://127.0.0.1:4174';
test.use({ baseURL: SERVER });
test.describe.configure({ timeout: 120_000 });

const QUESTIONS = [
  ['What is 7 × 8?', '56', ['54', '64', '48']],
  ['Capital of Canada?', 'Ottawa', ['Toronto', 'Montréal']],
  ['Sides on a hexagon?', '6', ['5', '8', '7']],
  ['Which is a mammal?', 'Whale', ['Salmon', 'Eagle']],
  ['What is 3/4 of 20?', '15', ['12', '16']],
];

test('a 5-question quiz game with 3 devices: join by code, answer, leaderboard, podium', async ({ page, browser }) => {
  const made = await page.request.post('/api/v1/auth/signup', { headers: { origin: SERVER }, data: { email: `quiz-${Date.now()}@school.example`, password: 'correct horse battery' } });
  expect(made.status()).toBe(201);
  await newStack(page);
  await page.getByRole('button', { name: 'All tools' }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: 'Class quiz', exact: true }).click();
  const w = widget(page, 'quiz-game');
  await w.getByRole('button', { name: 'Edit the questions' }).click();
  await w.getByLabel('Your questions, one per line').fill(QUESTIONS.map(([q, right, wrong]) => [q, right, ...wrong].join(' | ')).join('\n'));
  await w.getByRole('button', { name: 'Save' }).click();
  await expect(w).toContainText('5 questions');
  await w.getByRole('button', { name: /Start the game/ }).click();
  await expect(w.locator('.join-code, .pw-code, [class*="code"]').first()).toBeVisible();
  const code = (await w.getByText(/^\d{6}$/).first().textContent()).trim();

  // three students' devices join with nicknames
  const names = ['Ava', 'Ben', 'Chloé'];
  const devices = [];
  for (const name of names) {
    const d = await (await browser.newContext({ baseURL: SERVER })).newPage();
    await d.goto(`/join/?code=${code}`);
    await d.getByLabel('Nickname').fill(name);
    await d.getByRole('button', { name: 'Play' }).click();
    await expect(d.getByRole('heading', { name: `You're in, ${name}!` })).toBeVisible();
    devices.push(d);
  }
  try {
    await expect(w).toContainText('3 players');
    await w.getByRole('button', { name: /Start$/ }).click();
    for (const [i, [q, right, wrong]] of QUESTIONS.entries()) {
      await expect(w.locator('.q')).toHaveText(q);
      // Ava always right; Ben right on even questions; Chloé always wrong
      const picks = [right, i % 2 === 0 ? right : wrong[0], wrong[0]];
      if (process.env.SHOTS && i === 1) { await page.mouse.move(5, 5); await w.screenshot({ path: '.shots/quiz-question.png' }); await devices[0].screenshot({ path: '.shots/quiz-phone-question.png' }); }
      for (const [k, d] of devices.entries()) {
        await expect(d.getByRole('heading', { name: q })).toBeVisible();
        await d.getByRole('button', { name: picks[k] }).click();
        await expect(d.getByRole('status')).toHaveText('Answer locked in! Watch the board.');
      }
      // everyone answered: the answer shows by itself, with the leaderboard
      await expect(w.getByRole('list', { name: 'Top five' })).toBeVisible();
      await expect(w.getByRole('list', { name: 'Top five' }).locator('li').first()).toContainText('Ava');
      if (process.env.SHOTS && i === 1) { await page.mouse.move(5, 5); await w.screenshot({ path: '.shots/quiz-reveal.png' }); await devices[1].screenshot({ path: '.shots/quiz-phone-reveal.png' }); }
      await expect(devices[0].getByRole('status')).toContainText('Right!');
      await expect(devices[2].getByRole('status')).toHaveText('Not this time.');
      await w.getByRole('button', { name: i < QUESTIONS.length - 1 ? /Next question/ : /See the winners/ }).click();
    }
    await expect(w.getByText('The winners')).toBeVisible();
    await expect(w.locator('.podium li').first()).toContainText('Ava');
    if (process.env.SHOTS) await w.screenshot({ path: '.shots/quiz-podium.png' });
    await expect(devices[0].getByRole('heading', { name: /You finished number 1/ })).toBeVisible();
    await expect(devices[2].getByRole('heading', { name: /You finished number 3/ })).toBeVisible();
    // the teacher ends it: the devices say so
    await w.getByRole('button', { name: 'End the game' }).click();
    await expect(devices[1].getByRole('heading', { name: 'This game has ended. Thanks for playing!' })).toBeVisible();
  } finally {
    for (const d of devices) await d.context().close();
  }
});

test('opened on its own from the site, the Class quiz works for a signed-in teacher', async ({ page }) => {
  const made = await page.request.post('/api/v1/auth/signup', { headers: { origin: SERVER }, data: { email: `quiz-solo-${Date.now()}@school.example`, password: 'correct horse battery' } });
  expect(made.status()).toBe(201);
  await page.goto('/?solo=quiz-game');
  const w = page.locator('.solo-widget[data-widget-type="quiz-game"]');
  await w.getByRole('button', { name: /Start the game/ }).click();
  await expect(w.getByText(/^\d{6}$/).first()).toBeVisible();
  await w.getByRole('button', { name: 'End the game' }).click();
  await expect(w.getByRole('button', { name: /Start the game/ })).toBeVisible();
});

// The Class quiz's picture on the site (apps/site/public/tools/quiz-game.webp): the board after a question,
// framed like every other tool's picture (e2e-shots/tools.shots.mjs). Eight made-up players answer through
// the join API, most of them right, at different speeds.
test('the Class quiz picture for the site (SITE_SHOT=1)', async ({ page }) => {
  test.skip(!process.env.SITE_SHOT || test.info().project.name !== 'laptop', 'only when making the site picture');
  const made = await page.request.post('/api/v1/auth/signup', { headers: { origin: SERVER }, data: { email: `quiz-picture-${Date.now()}@school.example`, password: 'correct horse battery' } });
  expect(made.status()).toBe(201);
  await page.setViewportSize({ width: 1200, height: 750 });
  await page.goto('/?solo=quiz-game');
  const w = page.locator('.solo-widget[data-widget-type="quiz-game"]');
  const questions = [['What is 7 × 8?', '56', ['54', '64', '48']], ["Which ocean is on Canada's west coast?", 'Pacific', ['Atlantic', 'Arctic', 'Indian']]];
  await w.getByRole('button', { name: 'Edit the questions' }).click();
  await w.getByLabel('Your questions, one per line').fill(questions.map(([q, right, wrong]) => [q, right, ...wrong].join(' | ')).join('\n'));
  await w.getByRole('button', { name: 'Save' }).click();
  await w.getByRole('button', { name: /Start the game/ }).click();
  const code = (await w.getByText(/^\d{6}$/).first().textContent()).trim();
  const players = ['Ava', 'Ben', 'Chloé', 'Dev', 'Emeka', 'Farah', 'Gus', 'Hana'];
  const join = (path, data) => page.request.post(`/api/v1/join/${code}/${path}`, { data });
  for (const [i, name] of players.entries()) expect((await join('name', { voter: `picture-device-${i}`, name })).ok()).toBe(true);
  await expect(w).toContainText('8 players');
  await w.getByRole('button', { name: /Start$/ }).click();
  const wrongOnes = [new Set([3, 6]), new Set([2, 5])]; // who misses each question
  for (const [qi, [q, right]] of questions.entries()) {
    await expect(w.locator('.q')).toHaveText(q);
    const { quiz } = await (await page.request.get(`/api/v1/join/${code}?voter=picture-device-0`)).json();
    const rightIndex = quiz.question.options.indexOf(right);
    for (const i of players.keys()) {
      await page.waitForTimeout(250 + i * 60);
      const option = wrongOnes[qi].has(i) ? (rightIndex + 1 + (i % (quiz.question.options.length - 1))) % quiz.question.options.length : rightIndex;
      expect((await join('vote', { voter: `picture-device-${i}`, option })).ok()).toBe(true);
    }
    await expect(w.getByRole('list', { name: 'Top five' })).toBeVisible();
    if (qi < questions.length - 1) await w.getByRole('button', { name: /Next question/ }).click();
  }
  await page.addStyleTag({ content: SITE_STYLE });
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(1, 1);
  await page.waitForTimeout(900);
  writeFileSync('apps/site/public/tools/quiz-game.webp', await siteWebp(page));
});
