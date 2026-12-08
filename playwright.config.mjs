// End-to-end tests run against the production build of the web app (vite preview),
// in the system Chromium. Two projects: a Chromebook-sized laptop with a mouse, and a touch screen.
import { defineConfig, devices } from '@playwright/test';

// Locally: the system Chromium. In CI: Playwright's own Chromium (installed by the workflow).
const chromium = process.env.CS_CHROMIUM || (process.env.CI ? undefined : '/usr/bin/chromium');
// The classroom launcher owns 4173 and may be running yesterday's build.
const previewPort = 4183;
const previewURL = 'http://127.0.0.1:' + previewPort;

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: previewURL,
    // A fake camera and microphone (test patterns), allowed without a prompt, for the webcam and noise meter.
    launchOptions: { ...(chromium ? { executablePath: chromium } : {}), args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
    { name: 'touch', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, hasTouch: true } },
    // A second engine, on request (E2E_FIREFOX=1 npx playwright test --project firefox): Playwright's Firefox,
    // with its own fake camera and microphone.
    ...(process.env.E2E_FIREFOX ? [{
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1366, height: 768 }, launchOptions: { firefoxUserPrefs: { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true } } },
    }] : []),
  ],
  webServer: [
    {
      command: 'npm run build -w apps/web --silent && npm run preview -w apps/web -- --host 127.0.0.1 --port ' + previewPort + ' --strictPort',
      url: previewURL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    // The same app on a Classroom Stack server (accounts and sync), for e2e/server.spec.mjs. It starts
    // with an empty database each run and serves the build above.
    {
      command: 'rm -rf .tmp/e2e-server && PORT=4174 AUTH_MODE=multi DATA_DIR=.tmp/e2e-server SMTP_URL=smtp://127.0.0.1:4177'
        + ' GOOGLE_CLIENT_ID=e2e-google-client.apps GOOGLE_CLIENT_SECRET=e2e-google-secret GOOGLE_ISSUER=http://127.0.0.1:4176/google'
        + ' ADMIN_EXPORT=on ADMIN_EMAILS=admin@school.example LOG_LEVEL=warn node server/src/index.ts',
      url: 'http://127.0.0.1:4174/health',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    // Local stand-ins for email and Google sign-in.
    {
      command: 'node e2e/fakes.mjs',
      url: 'http://127.0.0.1:4176/health',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
