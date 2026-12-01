#!/usr/bin/env node
// Classroom Stack on this laptop, for the classroom (W5-01, W5-02).
//   npm run classroom                       the app at http://localhost:4173, for this computer
//   npm run classroom -- --network          the full server for the room: phones and tablets join polls
//                                           and exit tickets by code (it prints their address and a QR code)
//   npm run classroom -- --stop             stops it
//   npm run classroom -- --install-launcher adds both to the app launcher (Linux)
// Both modes use the same address on this computer (localhost:4173), because a browser keeps each
// address's stacks separately: switching modes keeps everything. It builds the app first when the
// code has changed. Options: --open (open the browser), --port N, --data DIR, --join URL, --no-build.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync, readdirSync, rmSync, openSync } from 'node:fs';
import { networkInterfaces, homedir, platform } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const PORT = Number(opt('--port', '4173'));
const DATA = opt('--data', join(ROOT, '.classroom-data'));
const PIDFILE = join(DATA, `server-${PORT}.pid`);
const LOCAL = `http://localhost:${PORT}`;
// On Windows npm is npm.cmd, which only starts through a shell, and a process tree stops with taskkill.
const WIN = platform() === 'win32';

async function running() {
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/`, { signal: AbortSignal.timeout(1500) });
    const html = await res.text();
    return { network: html.includes('classroomstack-join'), server: html.includes('classroomstack-server') };
  } catch { return null; }
}
function stop() {
  if (!existsSync(PIDFILE)) return false;
  const pid = Number(readFileSync(PIDFILE, 'utf8'));
  if (WIN) spawnSync('taskkill', ['/pid', String(pid), '/t', '/f'], { stdio: 'ignore' });
  else try { process.kill(-pid, 'SIGTERM'); } catch { try { process.kill(pid, 'SIGTERM'); } catch { /* already gone */ } }
  rmSync(PIDFILE, { force: true });
  return true;
}
async function waitFor(up = true, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (!!(await running()) === up) return true; await new Promise((r) => setTimeout(r, 250)); }
  return false;
}
function openBrowser(url) {
  const cmd = platform() === 'darwin' ? ['open', [url]] : platform() === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref();
}
/** This laptop's address on the classroom network (the first private IPv4 address). */
function lanAddress() {
  const all = Object.values(networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal);
  const priv = all.find((a) => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address));
  return (priv || all[0] || { address: '127.0.0.1' }).address;
}
/** Build the app when it's missing or older than its code. */
function buildIfNeeded() {
  const dist = join(ROOT, 'apps/web/dist/index.html');
  const newest = (dir) => { let n = 0; for (const f of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, f.name); n = Math.max(n, f.isDirectory() ? newest(p) : statSync(p).mtimeMs); } return n; };
  const src = Math.max(...['apps/web/src', 'packages/core/src', 'packages/catalog/src', 'packages/templates/src'].map((d) => newest(join(ROOT, d))));
  if (existsSync(dist) && statSync(dist).mtimeMs >= src) return;
  console.log('Building Classroom Stack (a minute or two)…');
  const r = spawnSync('npm', ['run', 'build', '-w', 'apps/web', '--silent'], { cwd: ROOT, stdio: 'inherit', shell: WIN });
  if (r.status !== 0) process.exit(r.status || 1);
}

if (flag('--install-launcher')) {
  const apps = join(process.env.XDG_DATA_HOME || join(homedir(), '.local/share'), 'applications');
  mkdirSync(apps, { recursive: true });
  const icon = join(ROOT, 'apps/web/public/pwa-512.png');
  const entry = (file, name, comment, extra) => writeFileSync(join(apps, file), `[Desktop Entry]\nType=Application\nName=${name}\nComment=${comment}\nExec=sh -c 'cd "${ROOT}" && node scripts/classroom.mjs --open${extra}'\nIcon=${icon}\nTerminal=false\nCategories=Education;\n`);
  entry('classroomstack.desktop', 'Classroom Stack', 'Your classroom screen, on this laptop', '');
  entry('classroomstack-network.desktop', 'Classroom Stack (classroom network)', 'Students join polls and exit tickets from their devices', ' --network');
  console.log(`Added "Classroom Stack" and "Classroom Stack (classroom network)" to ${apps}`);
  process.exit(0);
}
if (flag('--stop')) { console.log(stop() ? 'Stopped.' : 'Nothing was running.'); process.exit(0); }

mkdirSync(DATA, { recursive: true });
const network = flag('--network');
const now = await running();
if (now && now.network === network) {
  console.log(`Classroom Stack is already running at ${LOCAL}`);
  if (flag('--open')) openBrowser(LOCAL);
  process.exit(0);
}
if (now) { stop(); await waitFor(false); }
if (!flag('--no-build')) buildIfNeeded();

const join_ = opt('--join', `http://${lanAddress()}:${PORT}`);
// It keeps running after this script ends (the launcher has no terminal): its messages go to a log file.
const LOG = join(DATA, `server-${PORT}.log`);
const out = openSync(LOG, 'a');
const child = network
  ? spawn(process.execPath, ['server/src/index.ts'], {
    cwd: ROOT, detached: true, windowsHide: true, stdio: ['ignore', out, out],
    env: { ...process.env, HOST: '0.0.0.0', PORT: String(PORT), AUTH_MODE: 'single', DATA_DIR: join(DATA, 'server'), JOIN_URL: join_, LOG_LEVEL: process.env.LOG_LEVEL || 'warn' },
  })
  : spawn('npm', ['run', 'preview', '-w', 'apps/web', '--silent', '--', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: ROOT, detached: true, windowsHide: true, shell: WIN, stdio: ['ignore', out, out] });
writeFileSync(PIDFILE, String(child.pid));
console.log('Starting Classroom Stack…');
// the first start after a build can be slow on a school laptop
if (!(await waitFor(true, 90000))) { console.error(`Classroom Stack did not start. Is something else using port ${PORT}? See ${LOG}`); process.exit(1); }
console.log(`\nClassroom Stack is running. On this computer: ${LOCAL}`);
if (network) {
  console.log(`Students join at ${join_}/join/ (or scan the code on a poll or an exit ticket).`);
  try {
    const QR = createRequire(join(ROOT, 'apps/web/package.json'))('qrcode');
    console.log(await QR.toString(`${join_}/join/`, { type: 'terminal', small: true }));
  } catch { /* no QR in the terminal: the address above is enough */ }
  console.log('If phones can\'t reach it, the school network may keep devices apart: see docs/self-host.md, Classroom network.');
}
if (flag('--open')) openBrowser(LOCAL);
console.log('Stop it with: npm run classroom -- --stop');
child.unref();
process.on('SIGINT', () => { stop(); process.exit(0); });
