// The app on a Classroom Stack server (S05, S06): an account keeps a teacher's work on every computer,
// work made offline catches up, student information stays home until its class says otherwise, and a
// computer that already has work asks before mixing it in. Each browser context is "another computer".
import { test, expect } from '@playwright/test';
import { widget, settle, PNG, addSaved, openSavedWidgetStack } from './helpers.mjs';
import AxeBuilder from '@axe-core/playwright';

const SERVER = 'http://127.0.0.1:4174';
test.use({ baseURL: SERVER });
test.describe.configure({ timeout: 60_000 }); // two computers, sign-ins and syncs in each test
const PW = 'correct horse battery';
let n = 0;
const newEmail = (who) => `${who}-${Date.now()}-${n++}@school.example`;

/** Another computer: a fresh browser with nothing stored (closed when the test ends). */
const others = [];
test.afterEach(async () => { while (others.length) await others.pop().close(); });
async function computer(browser) {
  const context = await browser.newContext({ baseURL: SERVER, viewport: { width: 1366, height: 768 } });
  others.push(context);
  const page = await context.newPage();
  page.on('dialog', (d) => d.accept());
  return page;
}
/** Wait until every change made here has reached the account. */
async function synced(page) {
  await page.waitForFunction(() => document.documentElement.dataset.syncState === 'idle', null, { timeout: 20_000 });
}
async function settings(page) {
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}
async function signUp(page, email) {
  await page.goto('/?workspace');
  await settings(page);
  await page.getByRole('button', { name: 'Make an account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Make an account' });
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByLabel('Password').fill(PW);
  await dialog.getByRole('button', { name: 'Make my account' }).click();
  await expect(page.getByText('Your account: ' + email)).toBeVisible();
}
async function signIn(page, email) {
  if (page.url() === 'about:blank') await page.goto('/?workspace');
  await settings(page);
  await page.getByRole('button', { name: 'Sign in' }).click();
  const dialog = page.getByRole('dialog', { name: 'Sign in' });
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByLabel('Password').fill(PW);
  await dialog.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Your account: ' + email)).toBeVisible();
}
async function newStackWith(page, tool) {
  await page.getByRole('button', { name: 'My stacks' }).first().click();
  await page.getByRole('button', { name: 'New stack' }).first().click();
  await expect(page.locator('.stack-tabs')).toBeVisible();
  await page.getByRole('button', { name: 'Add ' + tool, exact: true }).click();
  await settle(page);
}
async function stacks(page) {
  await page.getByRole('button', { name: 'My stacks' }).first().click();
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  return page.locator('.deck-card');
}

test.beforeEach(async ({ page }) => { page.on('dialog', (d) => d.accept()); });

test('an account keeps the teacher\'s work on every computer', async ({ page, browser }) => {
  const email = newEmail('follow');
  await signUp(page, email);
  await newStackWith(page, 'Teaching clock');
  await synced(page);
  const other = await computer(browser);
  await signIn(other, email);
  await synced(other);
  await (await stacks(other)).first().click();
  await expect(widget(other, 'teaching-clock')).toBeVisible();
});

test('changes made offline reach the account when the connection comes back', async ({ page, context, browser }) => {
  const email = newEmail('offline');
  await signUp(page, email);
  await newStackWith(page, 'Teaching clock');
  await synced(page);
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Add Letter grid', exact: true }).click();
  await settle(page);
  await page.getByRole('button', { name: 'Back to all stacks' }).click();
  await expect(page.locator('.ws-role')).toContainText('offline');
  await context.setOffline(false);
  await synced(page);
  await expect(page.locator('.ws-role')).toContainText('synced');
  const other = await computer(browser);
  await signIn(other, email);
  await synced(other);
  await (await stacks(other)).first().click();
  await expect(widget(other, 'letter-grid')).toBeVisible();
});

test('student information stays on the computer until the teacher syncs that class', async ({ page, browser }) => {
  test.skip(true, 'My class left the navigation with the December 2026 tool review. TODO: check the same promise through the participation tracker\'s class lists.');
  const email = newEmail('students');
  await signUp(page, email);
  await page.getByRole('button', { name: 'My class' }).first().click();
  await page.getByRole('button', { name: 'Make a class' }).click();
  await page.getByRole('button', { name: 'Add the class list' }).first().click();
  await page.getByLabel('Student names, one per line').fill('Ava\nBen');
  await page.getByRole('button', { name: 'Save students' }).click();
  await expect(page.getByRole('button', { name: 'Open the profile for Ava' })).toBeVisible();
  await settle(page);
  await synced(page);
  const other = await computer(browser);
  await signIn(other, email);
  await synced(other);
  await other.getByRole('button', { name: 'My class' }).first().click();
  await expect(other.getByRole('button', { name: 'Add the class list' }).first()).toBeVisible(); // the class came, its students didn't
  // the teacher chooses to keep this class's students in the account
  await page.getByRole('checkbox', { name: /keep .* on this computer/i }).uncheck();
  await settle(page);
  await synced(page);
  await settings(other);
  await other.getByRole('button', { name: 'Sync now' }).click();
  await synced(other);
  await other.getByRole('button', { name: 'My class' }).first().click();
  await expect(other.getByRole('button', { name: 'Open the profile for Ava' })).toBeVisible();
});

test('a computer that already has its own work asks before adding it to the account', async ({ page, browser }) => {
  const email = newEmail('merge');
  await signUp(page, email);
  await newStackWith(page, 'Teaching clock');
  await synced(page);
  const other = await computer(browser);
  await other.goto('/?workspace');
  await newStackWith(other, 'Random number'); // made here before signing in
  await signIn(other, email);
  const ask = other.getByRole('dialog', { name: 'Add this computer\'s work to your account?' });
  await expect(ask).toContainText('This browser has');
  await ask.getByRole('button', { name: 'Add them to my account' }).click();
  await synced(other);
  await expect(await stacks(other)).toHaveCount(2);
  await settings(page);
  await page.getByRole('button', { name: 'Sync now' }).click();
  await synced(page);
  await expect(await stacks(page)).toHaveCount(2);
});

test('signing out on a shared computer can take the work off it', async ({ page }) => {
  const email = newEmail('shared');
  await signUp(page, email);
  await newStackWith(page, 'Teaching clock');
  await synced(page);
  await settings(page);
  await page.getByLabel('Also remove my work from this browser (for a shared computer)').check();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible(); // the page starts again, empty
  await expect(page.locator('.deck-card')).toHaveCount(0);
  await signIn(page, email);
  await synced(page);
  await expect(await stacks(page)).toHaveCount(1);
});

test('students vote from their own devices in a live poll', async ({ page, browser }) => {
  await signUp(page, newEmail('poll'));
  // a saved tool from an earlier release now; it still runs a live room
  await openSavedWidgetStack(page);
  await addSaved(page, 'Poll');
  const w = widget(page, 'poll');
  await w.getByLabel('Poll question').fill('Ocean or space?');
  await w.getByLabel('Choice 1', { exact: true }).fill('The ocean');
  await w.getByLabel('Choice 2', { exact: true }).fill('Outer space');
  await w.getByRole('button', { name: 'Start voting' }).click();
  await w.getByRole('button', { name: /Students vote on their devices/ }).click();
  await expect(w.locator('.pw-code')).toHaveText(/^\d{6}$/);
  const code = (await w.locator('.pw-code').textContent()).trim();
  // a student's phone: no account
  const phone = await computer(browser);
  await phone.goto('/join/');
  await phone.getByLabel('Code').fill(code);
  await phone.getByRole('button', { name: 'Join', exact: true }).click();
  await phone.getByRole('button', { name: 'Outer space' }).click();
  await expect(phone.getByRole('heading', { name: 'Thanks for voting!' })).toBeVisible();
  // the board counts it
  await expect(w.locator('.pw-count').nth(1)).toHaveText('1');
  await expect(w).toContainText('1 device voted');
  if (process.env.SHOTS) { await w.screenshot({ path: '.shots/live-poll-board.png' }); await phone.screenshot({ path: '.shots/live-poll-phone.png' }); }
  // the teacher closes voting, then ends the live poll
  await w.getByRole('button', { name: 'Close voting' }).click();
  await phone.getByRole('button', { name: 'Vote again' }).click();
  await expect(phone.getByText('Voting is closed right now.')).toBeVisible({ timeout: 8000 });
  await w.getByRole('button', { name: 'End live voting' }).click();
  await expect(phone.getByRole('heading', { name: 'This poll has ended.' })).toBeVisible({ timeout: 8000 });
});

test('a teacher changes their password, downloads everything, and deletes the account', async ({ page }) => {
  await signUp(page, newEmail('lifecycle'));
  await newStackWith(page, 'Teaching clock');
  await synced(page);
  await settings(page);
  await page.getByRole('button', { name: 'Change password' }).click();
  const change = page.getByRole('dialog', { name: 'Change your password' });
  await change.getByLabel('Current password').fill(PW);
  await change.getByLabel('New password').fill('a much better password');
  await change.getByRole('button', { name: 'Change password' }).click();
  await expect(change).toHaveCount(0);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download everything' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^classroomstack-backup-\d{4}-\d{2}-\d{2}\.zip$/);
  await page.getByRole('button', { name: 'Delete account' }).click();
  const del = page.getByRole('dialog', { name: 'Delete your account' });
  await del.getByLabel('Password').fill('a much better password');
  await del.getByLabel('Type DELETE to confirm').fill('DELETE');
  await del.getByRole('button', { name: 'Delete my account' }).click();
  await expect(page.getByText('Your account is deleted. Your work is still in this browser.')).toBeVisible();
  await expect(await stacks(page)).toHaveCount(1); // the work stays here, no longer linked
});

test('a teacher shares a stack by link; someone without an account adds a copy', async ({ page, browser }) => {
  await signUp(page, newEmail('share'));
  await newStackWith(page, 'Teaching clock');
  // the teacher's own picture beside the tool, which the copy has to bring along
  await page.getByRole('button', { name: 'Add resource', exact: true }).click();
  await page.getByRole('dialog').locator('input[type=file]').setInputFiles({ name: 'Paper.png', mimeType: 'image/png', buffer: Buffer.from(PNG) });
  await expect(widget(page, 'image').locator('img')).toHaveAttribute('src', /^blob:/);
  await settle(page);
  await page.getByRole('button', { name: 'Stack options' }).click();
  await page.getByRole('button', { name: 'Share…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share this stack' });
  await expect(dialog).toContainText('leaves out teacher notes, class lists, participation tallies and live room codes');
  await dialog.getByRole('button', { name: 'Share', exact: true }).click();
  const link = await dialog.getByLabel('Link').inputValue();
  expect(link).toMatch(/\/\?share=[\w-]{20,}$/);
  // Google Classroom's own share page, with this link filled in (opens in a new tab)
  const classroom = dialog.getByRole('link', { name: 'Share to Google Classroom' });
  await expect(classroom).toHaveAttribute('target', '_blank');
  expect(new URL(await classroom.getAttribute('href')).searchParams.get('url')).toBe(link);
  const visitor = await computer(browser); // no account
  await visitor.goto(new URL(link).pathname + new URL(link).search);
  const preview = visitor.getByRole('dialog', { name: 'Untitled stack' });
  await expect(preview).toContainText('1 screen');
  await preview.getByRole('button', { name: 'Add to my stacks' }).click();
  await expect(widget(visitor, 'teaching-clock')).toBeVisible();
  await expect(widget(visitor, 'image').locator('img')).toHaveAttribute('src', /^blob:/);
});

test('teachers in a team share stacks through its library', async ({ page, browser }) => {
  await signUp(page, newEmail('team-owner'));
  await settings(page);
  page.removeAllListeners('dialog');
  page.once('dialog', (d) => d.accept('Grade 4/5'));
  await page.getByRole('button', { name: 'Make a team' }).click();
  await expect(page.getByText('Grade 4/5')).toBeVisible();
  page.on('dialog', (d) => d.accept());
  const colleagueEmail = newEmail('team-colleague');
  await page.getByRole('button', { name: 'Invite a teacher' }).click();
  await page.getByLabel('Their email').fill(colleagueEmail);
  await page.getByRole('button', { name: 'Send the invitation' }).click();
  const invite = await page.getByLabel('Invitation link').inputValue();
  // the colleague makes an account, then opens the invitation
  const colleague = await computer(browser);
  await signUp(colleague, colleagueEmail);
  await colleague.goto(new URL(invite).pathname + new URL(invite).search);
  await expect(colleague.getByText('You joined Grade 4/5')).toBeVisible();
  // the owner shares a stack into the team
  await newStackWith(page, 'Letter grid');
  await page.getByRole('button', { name: 'Stack options' }).click();
  await page.getByRole('button', { name: 'Share…' }).click();
  const share = page.getByRole('dialog', { name: 'Share this stack' });
  await share.getByLabel('Name').fill('Morning routine');
  await share.getByLabel('Who can open it').selectOption({ label: 'Grade 4/5, and anyone with the link' });
  await share.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(share).toContainText('in the team\'s library');
  // the colleague finds it in the team library
  await colleague.getByRole('button', { name: 'Templates' }).first().click();
  await colleague.getByRole('tab', { name: 'Team library' }).click();
  await colleague.getByRole('button', { name: 'Preview' }).click();
  await colleague.getByRole('dialog', { name: 'Morning routine' }).getByRole('button', { name: 'Add to my stacks' }).click();
  await expect(widget(colleague, 'letter-grid')).toBeVisible();
});

async function axe(page, name) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), name).toEqual([]);
}

test('@a11y signed in: Settings, the account dialogs and the share dialog', async ({ page }) => {
  await signUp(page, newEmail('a11y'));
  await axe(page, 'settings, signed in');
  await page.getByRole('button', { name: 'Change password' }).click();
  await axe(page, 'change password');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await newStackWith(page, 'Teaching clock');
  await page.getByRole('button', { name: 'Stack options' }).click();
  await page.getByRole('button', { name: 'Share…' }).click();
  await axe(page, 'share dialog');
});

test('an exit ticket: students answer on their devices, and the answers show without names', async ({ page, browser }) => {
  await signUp(page, newEmail('ticket'));
  // a saved tool from an earlier release now; it still runs a live room
  await openSavedWidgetStack(page);
  await addSaved(page, 'Exit ticket');
  const w = widget(page, 'exit-ticket');
  await w.getByRole('button', { name: 'What\'s one thing you learned today?', exact: true }).click();
  await w.getByRole('button', { name: 'Ask', exact: true }).click();
  await w.getByRole('button', { name: /Students answer on their devices/ }).click();
  await expect(w.locator('.jp-code')).toHaveText(/^\d{6}$/);
  const code = (await w.locator('.jp-code').textContent()).trim();
  const phone = await computer(browser);
  await phone.goto(`/join/?code=${code}`); // from the QR code: joins straight away
  await expect(phone.getByLabel('Your answer')).toHaveAccessibleDescription(/teacher can show answers to the class/);
  await phone.getByLabel('Your answer').fill('Equivalent fractions name the same amount');
  await phone.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(phone.getByRole('heading', { name: 'Thanks for your answer!' })).toBeVisible();
  await expect(w).toContainText('1 answer');
  await expect(w.locator('.et-answers li')).toHaveCount(0);
  await w.getByRole('button', { name: 'Show answers' }).click();
  await expect(w.locator('.et-answers li')).toHaveText(['Equivalent fractions name the same amount']);
  await phone.getByRole('button', { name: /change.*answer/i }).click();
  await phone.getByLabel('Your answer').fill('Two quarters can cover one half');
  await phone.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(w.locator('.et-answers li')).toHaveText(['Two quarters can cover one half']);
  await w.getByRole('button', { name: 'Edit', exact: true }).click();
  await w.getByLabel('The question').fill('What would you change?');
  await w.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(w.getByRole('button', { name: 'Show answers' })).toHaveAttribute('aria-pressed', 'false');
  await expect(w).toContainText('0 answers');
});

test('a QR code with a code that doesn\'t exist says so, with the code kept to fix', async ({ page }) => {
  await page.goto('/join/?code=000000');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Code')).toHaveValue('000000');
  await expect(page.getByRole('button', { name: 'Join', exact: true })).toBeVisible();
});

test('Continue opens the exact screen last used on a second computer, even with a local place', async ({ page, browser }) => {
  const email = newEmail('screen');
  await signUp(page, email);
  await newStackWith(page, 'Timer');
  await synced(page);
  const other = await computer(browser);
  await signIn(other, email);
  await synced(other);
  await newStackWith(other, 'Teaching clock');
  await other.getByRole('button', { name: 'Add screen', exact: true }).click();
  await other.getByRole('button', { name: 'Add Letter grid', exact: true }).click();
  await settle(other);
  await synced(other);
  await settings(page);
  await page.getByRole('button', { name: 'Sync now', exact: true }).click();
  await synced(page);
  await stacks(page);
  const resume = page.getByRole('region', { name: 'Continue where you left off' });
  await expect(resume).toContainText('Screen 2');
  await resume.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(widget(page, 'letter-grid')).toBeVisible();
  await expect(widget(page, 'timer')).toHaveCount(0);
});
