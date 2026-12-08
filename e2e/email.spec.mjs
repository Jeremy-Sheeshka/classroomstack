// Account email, end to end (B05), through the stand-in email server in e2e/fakes.mjs: a forgotten
// password is reset from the emailed link, and the old password stops working.
import { test, expect } from '@playwright/test';

const SERVER = 'http://127.0.0.1:4174';
const FAKES = 'http://127.0.0.1:4176';
test.use({ baseURL: SERVER });
test.describe.configure({ timeout: 60_000 });
const PW = 'correct horse battery';
const NEW_PW = 'a brand new passphrase';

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

test('a forgotten password is reset from the emailed link', async ({ page, request }) => {
  page.on('dialog', (d) => d.accept());
  const me = `reset-${Date.now()}@school.example`;
  await page.goto('/?workspace');
  await settings(page);
  await page.getByRole('button', { name: 'Make an account' }).click();
  let dialog = page.getByRole('dialog', { name: 'Make an account' });
  // a school runs its own sign-up
  await expect(dialog.getByText(/you agree to the/)).toHaveCount(0);
  await dialog.getByLabel('Email').fill(me);
  await dialog.getByLabel('Password').fill(PW);
  await dialog.getByRole('button', { name: 'Make my account' }).click();
  await expect(page.getByText('Your account: ' + me)).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();

  await page.getByRole('button', { name: 'Sign in' }).click();
  dialog = page.getByRole('dialog', { name: 'Sign in' });
  await dialog.getByRole('button', { name: 'Forgot your password?' }).click();
  dialog = page.getByRole('dialog', { name: 'Forgot your password?' });
  await dialog.getByLabel('Email').fill(me);
  await dialog.getByRole('button', { name: 'Email me a link' }).click();
  await expect(dialog.getByText(/a link is on its way/)).toBeVisible();

  const mail = await mailTo(request, me, 'Reset your Classroom Stack password');
  const link = mail.text.match(/https?:\/\/\S+\?reset=\S+/)[0];
  await page.goto(link);
  dialog = page.getByRole('dialog', { name: 'Choose a new password' });
  await dialog.getByLabel('New password').fill(NEW_PW);
  await dialog.getByRole('button', { name: 'Save the new password' }).click();
  await expect(dialog).toBeHidden();
  await settings(page);
  await expect(page.getByText('Your account: ' + me)).toBeVisible();
  // the used link is gone from the address (the workspace stays open)
  expect([...new URL(page.url()).searchParams.keys()]).toEqual(['workspace']);

  // the link works once, and the new password is the one that signs in
  const again = await request.post(`${SERVER}/api/v1/auth/signin`, { headers: { origin: SERVER }, data: { email: me, password: PW } });
  expect(again.status()).toBe(401);
  const ok = await request.post(`${SERVER}/api/v1/auth/signin`, { headers: { origin: SERVER }, data: { email: me, password: NEW_PW } });
  expect(ok.status()).toBe(200);
});

test('sign in with an emailed link, after saying yes, and from the site\'s Sign in button', async ({ page, request, browser }) => {
  page.on('dialog', (d) => d.accept());
  const me = `link-${Date.now()}@school.example`;
  await page.goto('/?workspace');
  await settings(page);
  await page.getByRole('button', { name: 'Make an account' }).click();
  const make = page.getByRole('dialog', { name: 'Make an account' });
  await make.getByLabel('Email').fill(me);
  await make.getByLabel('Password').fill(PW);
  await make.getByRole('button', { name: 'Make my account' }).click();
  await expect(page.getByText('Your account: ' + me)).toBeVisible();

  // another computer, from the site's "Sign in" button (?signin): the sign-in dialog is open
  const other = await browser.newContext({ baseURL: SERVER });
  try {
    const tab = await other.newPage();
    await tab.goto('/?signin');
    let dialog = tab.getByRole('dialog', { name: 'Sign in' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Email me a sign-in link instead' }).click();
    dialog = tab.getByRole('dialog', { name: 'Sign in with an email link' });
    await dialog.getByLabel('Email').fill(me);
    await dialog.getByRole('button', { name: 'Email me a link' }).click();
    await expect(dialog.getByText(/a sign-in link is on its way/)).toBeVisible();

    const mail = await mailTo(request, me, 'Sign in to Classroom Stack');
    const link = mail.text.match(/https?:\/\/\S+\?signin=\S+/)[0];
    await tab.goto(link);
    // nothing happens until the teacher says yes (an email scanner opening the link can't use it up)
    dialog = tab.getByRole('dialog', { name: 'Sign in' });
    await expect(dialog.getByText('Sign in to Classroom Stack on this computer?')).toBeVisible();
    await dialog.getByRole('button', { name: 'Sign in' }).click();
    await settings(tab);
    await expect(tab.getByText('Your account: ' + me)).toBeVisible();
    expect([...new URL(tab.url()).searchParams.keys()]).toEqual(['workspace']);
  } finally {
    await other.close();
  }
});

test('sign in with Google makes an account and comes back signed in; cancelling says so', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  const me = `google-${Date.now()}@school.example`;
  await page.goto('/?workspace');
  await settings(page);
  await page.getByRole('button', { name: 'Sign in' }).click();
  let dialog = page.getByRole('dialog', { name: 'Sign in' });
  if (process.env.SHOTS) await dialog.screenshot({ path: '.shots/signin-google.png' });
  await dialog.getByRole('link', { name: 'Continue with Google' }).click();
  // the stand-in Google: cancel first
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('Google sign-in was cancelled.')).toBeVisible();
  // then for real
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await page.getByRole('button', { name: 'Sign in' }).click();
  dialog = page.getByRole('dialog', { name: 'Sign in' });
  await dialog.getByRole('link', { name: 'Continue with Google' }).click();
  await page.getByLabel('Email').fill(me);
  await page.getByRole('button', { name: 'Continue' }).click();
  await settings(page);
  await expect(page.getByText('Your account: ' + me)).toBeVisible();
  // an account made with Google has no password to change
  await expect(page.getByRole('button', { name: 'Change password' })).toHaveCount(0);
});
