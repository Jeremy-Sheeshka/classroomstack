// The hosted service's payments, end to end (B03, B05, B07), against a server with BILLING=on and the
// stand-in Stripe in e2e/fakes.mjs: sign-up shows the terms, Free asks for Pro before a live poll, paying
// turns Pro on, a failed payment emails the teacher, and cancelling goes back to Free with the work kept.
import { test, expect } from '@playwright/test';
import { settle, widget } from './helpers.mjs';

const SERVER = 'http://127.0.0.1:4175';
const FAKES = 'http://127.0.0.1:4176';
test.use({ baseURL: SERVER });
test.describe.configure({ timeout: 90_000 });
const PW = 'correct horse battery';
const email = () => `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@school.example`;

test.beforeEach(async ({ page }) => { page.on('dialog', (d) => d.accept()); });

async function settings(page) {
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}
async function mailTo(request, to, subject) {
  let found;
  await expect.poll(async () => {
    const list = await (await request.get(`${FAKES}/mail?to=${encodeURIComponent(to)}`)).json();
    found = list.filter((m) => m.subject.includes(subject)).pop();
    return Boolean(found);
  }, { timeout: 15_000 }).toBe(true);
  return found;
}

test('sign up, pay for Pro, get a payment-failed email, cancel, and keep everything', async ({ page, request }) => {
  const me = email();
  await page.goto('/');
  await settings(page);
  await page.getByRole('button', { name: 'Make an account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Make an account' });
  // the paid service's terms, linked at sign-up (a school's own server doesn't show this)
  await expect(dialog.getByText(/By making an account, you agree to the/)).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Terms of use' })).toHaveAttribute('href', 'https://classroomstack.com/terms/');
  await expect(dialog.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', 'https://classroomstack.com/privacy/');
  await dialog.getByLabel('Email').fill(me);
  await dialog.getByLabel('Password').fill(PW);
  await dialog.getByRole('button', { name: 'Make my account' }).click();
  await expect(page.getByText('Your account: ' + me)).toBeVisible();
  await expect(page.getByText('Your plan: Free')).toBeVisible();
  expect((await mailTo(request, me, 'Welcome to Classroom Stack')).text).toContain('Your account is ready');

  // a stack to keep, and a poll that can't go live on Free
  await page.getByRole('button', { name: 'My stacks' }).first().click();
  await page.getByRole('button', { name: 'New stack' }).first().click();
  await page.getByRole('button', { name: 'Add Poll', exact: true }).click();
  await settle(page);
  await expect(widget(page, 'poll')).toBeVisible();

  // pay yearly on the (stand-in) Stripe page, and come back to Pro
  await settings(page);
  await page.getByRole('button', { name: /Pro: .*36.* a year/ }).click();
  await expect(page.getByRole('heading', { name: 'Test checkout' })).toBeVisible();
  await expect(page.getByText(`price_e2e_year, for ${me}`)).toBeVisible();
  await page.getByRole('button', { name: 'Pay' }).click();
  await expect(page.getByText('Thank you! Pro is on.')).toBeVisible();
  await settings(page);
  await expect(page.getByText('Your plan: Pro')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Manage your plan' })).toBeVisible();

  // a failed payment: Pro stays on while Stripe retries, and the teacher gets an email
  await page.getByRole('button', { name: 'Manage your plan' }).click();
  await expect(page.getByRole('heading', { name: 'Test billing portal' })).toBeVisible();
  await page.getByRole('button', { name: 'Fail a payment' }).click();
  const failed = await mailTo(request, me, 'payment didn');
  expect(failed.text).toContain('Manage your plan');
  await settings(page);
  await expect(page.getByText('Your plan: Pro')).toBeVisible();

  // cancel: back to Free, with the stack still there
  await page.getByRole('button', { name: 'Manage your plan' }).click();
  await page.getByRole('button', { name: 'Cancel plan' }).click();
  await settings(page);
  await expect(page.getByText('Your plan: Free')).toBeVisible();
  await page.getByRole('button', { name: 'My stacks' }).first().click();
  await expect(page.locator('.deck-card')).toHaveCount(1);
});

test('on Free, the Class quiz offers Pro, and the server agrees', async ({ page }) => {
  const made = await page.request.post('/api/v1/auth/signup', { headers: { origin: SERVER }, data: { email: email(), password: PW } });
  expect(made.status()).toBe(201);
  await page.goto('/?solo=quiz-game');
  await page.locator('.solo-widget[data-widget-type="quiz-game"]').getByRole('button', { name: /Start the game/ }).click();
  await expect(page.getByText("Playing on students' devices comes with Pro.")).toBeVisible();
  await expect(page.getByRole('button', { name: 'Get Pro' })).toBeVisible();
  const room = await page.request.post('/api/v1/rooms', { headers: { origin: SERVER }, data: { kind: 'quiz', widgetId: 'w-quiz', questions: [{ q: 'Is this Pro?', options: ['Yes', 'No'], answer: 0 }] } });
  expect(room.status()).toBe(403);
  expect((await room.json()).error.code).toBe('pro_needed');
});
