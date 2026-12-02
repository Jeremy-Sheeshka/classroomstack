// Routines (W6-01, W6-02) and the number-key quick timer (W6-14). The clock is Playwright's: it starts
// on Wednesday 28 October 2026 before 8:45 and is moved on by hand, so a routine's steps happen on cue.
import { test, expect } from '@playwright/test';
import { settle, underPresentBar } from './helpers.mjs';

const WED = (h, m, s = 0) => new Date(2026, 9, 28, h, m, s);

/** A class, the Morning meeting stack (a starter template), and the Routines tab open. */
async function setUp(page) {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.getByRole('button', { name: /Morning meeting/ }).click();
  await expect(page.locator('.stack-tabs')).toBeVisible();
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await page.getByRole('button', { name: 'My class' }).first().click();
  await page.getByRole('button', { name: 'Make a class' }).click();
  await page.getByRole('tab', { name: 'Routines' }).click();
}

/** A routine at 8:45 that opens Morning meeting, shows a 5-minute timer and a message, made in the editor. */
async function makeArrival(page) {
  await page.getByRole('button', { name: '+ New routine' }).click();
  const ed = page.getByRole('dialog', { name: 'New routine' });
  await ed.getByLabel('Name').fill('Arrival');
  await ed.getByLabel('Time').fill('08:45');
  for (let i = 0; i < 3; i++) await ed.getByRole('button', { name: '+ Add a step' }).click();
  await ed.getByLabel('Step 1: what happens').selectOption('open');
  await ed.getByLabel('Step 1: Stack').selectOption({ label: 'Morning meeting' });
  await ed.getByLabel('Step 2: what happens').selectOption('timer');
  await ed.getByLabel('Step 2: What the timer is for').fill('Bell work');
  await ed.getByLabel('Step 3: what happens').selectOption('message');
  await ed.getByLabel('Step 3: The message').fill('Good morning, Div 3!');
  await ed.getByRole('button', { name: 'Save routine' }).click();
  await expect(ed).toHaveCount(0);
  await settle(page);
}

test('a routine opens its stack, shows its timer and message, and a reload part-way shows the same', async ({ page }) => {
  await page.clock.install({ time: WED(8, 30) });
  await setUp(page);
  await makeArrival(page);
  const card = page.locator('.card').filter({ hasText: 'Arrival' });
  await expect(card).toContainText('Weekdays at 8:45');
  await expect(card).toContainText('Morning meeting');
  await expect(page.locator('.timeline')).toContainText('Arrival');
  await expect(page.locator('.rl-chip')).toContainText('Next: 8:45 Arrival');

  await page.clock.pauseAt(WED(8, 45, 1));
  await page.clock.runFor(2500);
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await expect(page.getByText('Arrival: Morning meeting is on the board')).toBeVisible();
  const timer = page.getByRole('timer', { name: 'Bell work' });
  await expect(timer).toContainText(/04:5\d/);
  await expect(page.getByRole('status').filter({ hasText: 'Good morning, Div 3!' })).toBeVisible();

  // two minutes later, after a reload: the same timer, further along, and the same message
  await page.clock.pauseAt(WED(8, 47, 0));
  await page.reload();
  await page.clock.runFor(2500);
  await expect(page.getByRole('timer', { name: 'Bell work' })).toContainText(/02:5\d/);
  await expect(page.getByRole('status').filter({ hasText: 'Good morning, Div 3!' })).toBeVisible();
  await expect(page.locator('.stack-view.presenting')).toHaveCount(0); // the stack opened once; a reload doesn't open it again

  // hide the message: it stays hidden (a paused clock freezes animation frames, which clicks wait for)
  await page.clock.resume();
  await page.getByRole('button', { name: 'Hide this message' }).click();
  await expect(page.getByText('Good morning, Div 3!')).toHaveCount(0);
  await page.clock.pauseAt(WED(8, 48, 0));
  await page.clock.runFor(2000);
  await expect(page.getByText('Good morning, Div 3!')).toHaveCount(0);

  // after its five minutes the timer reaches zero and goes away
  await page.clock.pauseAt(WED(8, 50, 2));
  await page.clock.runFor(1500);
  await expect(page.getByRole('timer', { name: 'Bell work' })).toContainText("Time's up!");
  await page.clock.runFor(10000);
  await expect(page.getByRole('timer', { name: 'Bell work' })).toHaveCount(0);
});

test('try a routine now, skip a step, pause for the day and resume', async ({ page }) => {
  await page.clock.install({ time: WED(8, 30) });
  await setUp(page);
  // an idea fits the class's periods: tidy-up two minutes before Period 1 ends (recess comes next)
  await page.getByRole('button', { name: 'Tidy-up before a break' }).click();
  await page.getByRole('dialog', { name: 'New routine' }).getByRole('button', { name: 'Save routine' }).click();
  const card = page.locator('.card').filter({ hasText: 'Tidy-up before a break' });
  await expect(card).toContainText('Weekdays, 2 min before Period 1 ends');

  await card.getByRole('button', { name: '▶ Try it now' }).click();
  await page.clock.runFor(2000);
  await expect(page.getByRole('timer', { name: 'Tidy up' })).toContainText(/01:5\d/);
  await expect(page.getByRole('status').filter({ hasText: 'Materials away' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.music)).toBe('builtin:upbeat');
  await card.getByRole('button', { name: '■ Stop trying it' }).click();
  await page.clock.runFor(1500);
  await expect(page.getByRole('timer', { name: 'Tidy up' })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.music || '')).toBe('');

  // the chip: what's next, skip it, pause today, resume
  const chip = page.locator('.rl-chip');
  await expect(chip).toContainText('Next: 9:58 Tidy-up before a break');
  await chip.click();
  await page.getByRole('button', { name: 'Skip the next step' }).click();
  await expect(chip).toContainText('Next: 9:58'); // three steps start together; one was skipped
  await chip.click();
  await page.getByRole('dialog', { name: 'Coming up' }).getByRole('button', { name: 'Pause today' }).click();
  await expect(chip).toContainText('Routines paused');
  await expect(page.getByRole('status').filter({ hasText: 'Routines are paused for today.' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).first().click();
  await expect(chip).toContainText('Next: 9:58');

  // switched off, it doesn't run today
  await card.getByRole('switch').click();
  await expect(page.locator('.rl-chip')).toHaveCount(0);
});

test('number keys start a timer over the board while presenting; 0 stops it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Templates' }).first().click();
  await page.locator('.tc-card', { hasText: 'Quiet work time' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Use template' }).click();
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(page.locator('.stack-view.presenting')).toBeVisible();
  await page.keyboard.press('3');
  const timer = page.getByRole('timer', { name: '3 minutes' });
  await expect(timer).toContainText(/0[23]:\d\d/);
  await timer.getByRole('button', { name: 'One minute more' }).click();
  await expect(timer).toContainText(/0[34]:\d\d/);
  // presenting's buttons move out from under the timer
  await page.mouse.move(600, 400);
  await expect.poll(() => underPresentBar(page, '[data-overlay]')).toBe(0);
  await page.keyboard.press('0');
  await expect(timer).toHaveCount(0);
});
