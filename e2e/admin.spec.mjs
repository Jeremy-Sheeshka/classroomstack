// The admin page (W4-07) on a school's own server (multi mode, ADMIN_EMAILS): add a teacher, turn them
// off and on again, download their work to hand over, and delete them. Teachers don't see it.
import { test, expect } from '@playwright/test';

const SERVER = 'http://127.0.0.1:4174';
test.use({ baseURL: SERVER });
test.describe.configure({ timeout: 90_000 });
const PW = 'correct horse battery';
const NEW_PW = 'their own new passphrase';
const ADMIN = 'admin@school.example';

async function signInAs(request, email, password = PW) {
  const headers = { origin: SERVER };
  const made = await request.post(`${SERVER}/api/v1/auth/signup`, { headers, data: { email, password } });
  if (made.status() === 409) expect((await request.post(`${SERVER}/api/v1/auth/signin`, { headers, data: { email, password } })).status()).toBe(200);
}
async function settings(page) {
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}

test('whoever runs the server adds, turns off, hands over and deletes a teacher', async ({ page, browser, request }) => {
  const lee = `lee-${Date.now()}@school.example`;
  page.on('dialog', (d) => (d.type() === 'prompt' ? d.accept(lee) : d.accept()));
  await signInAs(page.request, ADMIN);
  await page.goto('/?workspace');
  await settings(page);
  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: 'This server' }) });
  await expect(card).toBeVisible();

  // add a teacher: a temporary password, shown once
  await card.getByLabel("A teacher's email").fill(lee);
  await card.getByLabel('Name (if you like)').fill('Ms. Lee');
  await card.getByRole('button', { name: 'Add a teacher' }).click();
  const temp = (await card.getByRole('status').filter({ hasText: 'Temporary password for ' + lee }).locator('code').textContent()).trim();
  const signIn = (password) => request.post(`${SERVER}/api/v1/auth/signin`, { headers: { origin: SERVER }, data: { email: lee, password } });
  expect((await signIn(temp)).status()).toBe(200);
  if (process.env.SHOTS) await card.screenshot({ path: '.shots/admin-card.png' });

  // they don't see the admin page
  const theirs = await browser.newContext({ baseURL: SERVER });
  const their = await theirs.newPage();
  await signInAs(their.request, lee, temp);
  await their.goto('/?workspace');
  // a password someone else made: they choose their own first
  const change = their.getByRole('dialog', { name: 'Change your password' });
  await change.getByLabel('Current password').fill(temp);
  await change.getByLabel('New password').fill(NEW_PW);
  await change.getByRole('button', { name: 'Change password' }).click();
  await expect(change).toBeHidden();
  await settings(their);
  await expect(their.getByRole('heading', { name: 'This server' })).toHaveCount(0);
  await theirs.close();

  // turn them off (no sign-in), then on again
  await card.getByRole('button', { name: 'What to do for ' + lee }).click();
  await card.getByRole('button', { name: 'Turn off' }).click();
  await expect(card.getByText('Turned off')).toBeVisible();
  expect((await signIn(NEW_PW)).status()).toBe(403);
  await card.getByRole('button', { name: 'Turn on' }).click();
  await expect(card.getByText('Turned off')).toHaveCount(0);
  expect((await signIn(NEW_PW)).status()).toBe(200);

  // hand their work over, then delete the account (typing its email)
  const [download] = await Promise.all([page.waitForEvent('download'), card.getByRole('link', { name: 'Download their work' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^classroomstack-lee-\d+@school\.example-\d{4}-\d{2}-\d{2}\.zip$/);
  await card.getByRole('button', { name: 'Delete…' }).click();
  await expect(page.getByText(lee + ' was deleted.')).toBeVisible();
  await expect(card.getByRole('listitem').filter({ hasText: lee })).toHaveCount(0);
  await expect(card.getByText('Temporary password for ' + lee)).toHaveCount(0); // gone with the account
  expect((await signIn(NEW_PW)).status()).toBe(401);
});
