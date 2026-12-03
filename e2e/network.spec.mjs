// W5-01 and W5-02: the classroom launcher on the teacher's laptop, then classroom network mode at the
// same address, so the stacks made before are still there; a student's device votes in a poll at the
// network address (here 127.0.0.1 stands in for the laptop's address on the classroom network).
import { test, expect } from '@playwright/test';
import { addFromCatalog } from './helpers.mjs';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const PORT = 4179;
const DATA = '.tmp/e2e-classroom';
const TEACHER = `http://localhost:${PORT}`;
const JOIN = `http://127.0.0.1:${PORT}`;
const launch = (...more) => {
  const r = spawnSync(process.execPath, ['scripts/classroom.mjs', '--port', String(PORT), '--data', DATA, '--no-build', ...more], { encoding: 'utf8', timeout: 60_000 });
  if (r.status !== 0) throw new Error(`classroom.mjs ${more.join(' ')} failed: ${r.stdout}\n${r.stderr}`);
  return r.stdout;
};

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test('the launcher, then classroom network mode at the same address: the stacks stay, and a phone votes', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'one server on one port: the laptop project runs it');
  rmSync(DATA, { recursive: true, force: true });
  try {
    // the launcher (this computer only): make a stack
    launch();
    await page.goto(TEACHER + '/');
    await page.getByRole('button', { name: /Morning meeting/ }).click();
    await expect(page.locator('.stack-tabs')).toBeVisible();
    await page.waitForFunction(() => document.documentElement.dataset.saveState === 'idle');

    // classroom network mode, same address
    launch('--stop');
    const out = launch('--network', '--join', JOIN);
    expect(out).toContain(`Students join at ${JOIN}/join/`);
    const made = await page.request.post(TEACHER + '/api/v1/auth/setup', { headers: { origin: TEACHER }, data: { email: 'teacher@school.example', password: 'correct horse battery' } });
    expect(made.status()).toBe(201);
    await page.goto(TEACHER + '/');
    // a new account takes this computer's work without asking; one that has work of its own asks first
    const add = page.getByRole('button', { name: 'Add them to my account' });
    if (await add.isVisible().catch(() => false)) await add.click();
    await expect(page.getByText('synced')).toBeVisible({ timeout: 15000 }); // the app found the server at the same address
    await expect(page.locator('.deck-card', { hasText: 'Morning meeting' })).toBeVisible(); // still there

    // a live poll, joined from a phone at the network address
    await page.locator('.deck-card', { hasText: 'Morning meeting' }).click();
    await addFromCatalog(page, 'poll');
    const w = page.locator('.widget[data-widget-type="poll"]');
    await w.getByRole('button', { name: 'Yes or no?' }).click();
    await w.getByRole('button', { name: 'Start voting' }).click();
    await w.getByRole('button', { name: /Students vote on their devices/ }).click();
    await expect(w.locator('.pw-code')).toHaveText(/^\d{6}$/);
    await expect(w).toContainText('127.0.0.1:4179/join/'); // the network address, not localhost
    const code = (await w.locator('.pw-code').textContent()).trim();
    const phone = await (await browser.newContext()).newPage();
    try {
      await phone.goto(`${JOIN}/join/?code=${code}`);
      await phone.getByRole('button', { name: 'Yes', exact: true }).click();
      await expect(phone.getByRole('heading', { name: 'Thanks for voting!' })).toBeVisible();
    } finally {
      await phone.context().close();
    }
    await expect(w).toContainText('1 device voted');
  } finally {
    launch('--stop');
  }
});
