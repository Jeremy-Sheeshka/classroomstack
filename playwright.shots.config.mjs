// Screenshots for visual review, kept apart from the test suite: npm run shots -- [view ...]
// Every view at three widths (1024, 1366, 1920) into .shots/, plus the catalog of tools.
import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.mjs';

export default defineConfig({
  ...base,
  testDir: 'e2e-shots',
  testMatch: '**/*.shots.mjs',
  timeout: 180_000,
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  projects: [{ name: 'shots', use: { ...devices['Desktop Chrome'] } }],
});
