// Screenshots for visual review, kept apart from the test suite: npm run shots -- [view ...]
// Every view at three widths (1024, 1366, 1920) into .shots/, plus the catalog of tools.
import { defineConfig, devices } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import base from './playwright.config.mjs';

// The webcam's picture shows a document camera pointed at our own example handout, on a desk: made here
// from docs/examples/two-gardens.pdf (with pdftoppm and ffmpeg, if they're installed) and played to
// Chromium as its stand-in camera. Without them, the stand-in camera's test pattern shows instead.
function docCamera() {
  const out = '.tmp/doc-camera.mjpeg';
  if (existsSync(out)) return out;
  mkdirSync('.tmp', { recursive: true });
  const page = spawnSync('pdftoppm', ['-png', '-r', '150', '-singlefile', 'docs/examples/two-gardens.pdf', '.tmp/doc-camera']);
  if (page.status !== 0) return null;
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0x9c8a74:s=1280x720', '-i', '.tmp/doc-camera.png',
    '-filter_complex', '[1]scale=1040:-1,pad=iw+16:ih+16:8:8:color=0x00000033,rotate=-0.025:c=none:ow=rotw(-0.025):oh=roth(-0.025)[p];[0][p]overlay=(W-w)/2:(H-h)/2+6,eq=brightness=0.02:saturation=0.92',
    '-frames:v', '1', '-q:v', '3', out]);
  return existsSync(out) ? out : null;
}
const camera = docCamera();
const args = [...base.use.launchOptions.args, ...(camera ? ['--use-file-for-fake-video-capture=' + camera] : [])];

export default defineConfig({
  ...base,
  testDir: 'e2e-shots',
  testMatch: '**/*.shots.mjs',
  timeout: 180_000,
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  projects: [{ name: 'shots', use: { ...devices['Desktop Chrome'], launchOptions: { ...base.use.launchOptions, args } } }],
});
