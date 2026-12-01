#!/usr/bin/env node
// Keep only what the server needs at run time in node_modules, for the Docker image.
//   node scripts/prune-server-deps.mjs        (the image's deps stage runs it after npm ci)
// npm's workspace install brings in more than the server uses: the other workspaces' build tools (vite,
// esbuild, typescript), some with native code. Those would make the image bigger and stop it building
// for arm64 (Raspberry Pi) without emulation. This walks the server's real dependencies (Node's own
// lookup, from server/package.json through the shared packages), removes every other package, and fails
// if one that's kept has native code (then the deps stage has to run as the target platform).
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = process.cwd();
const keep = new Set(); // real paths of the packages the server needs
const manifest = (dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));

/** Where Node would find `name` from `from`: its node_modules, then each parent's, up to the root. */
function lookup(name, from) {
  for (let dir = from; ; dir = dirname(dir)) {
    const candidate = join(dir, 'node_modules', name);
    if (existsSync(join(candidate, 'package.json'))) return candidate;
    if (dir === root || dir === dirname(dir)) return null;
  }
}
function need(dir) {
  const real = realpathSync(dir);
  if (keep.has(real)) return;
  keep.add(real);
  const p = manifest(real);
  const optional = p.optionalDependencies || {};
  for (const name of Object.keys({ ...p.dependencies, ...optional })) {
    const found = lookup(name, real);
    if (found) need(found);
    else if (!(name in optional)) throw new Error(`${p.name} needs ${name}, and it isn't installed.`);
  }
  // a peer dependency is used when it's there
  for (const name of Object.keys(p.peerDependencies || {})) { const found = lookup(name, real); if (found) need(found); }
}
need(join(root, 'server'));

let removed = 0;
function sweep(nodeModules) {
  if (!existsSync(nodeModules)) return;
  for (const entry of readdirSync(nodeModules)) {
    if (entry.startsWith('.')) continue; // .bin and npm's own records
    const dirs = entry.startsWith('@') ? readdirSync(join(nodeModules, entry)).map((e) => join(nodeModules, entry, e)) : [join(nodeModules, entry)];
    for (const dir of dirs) {
      let real;
      try { real = realpathSync(dir); } catch { rmSync(dir, { force: true }); continue; } // a dangling link
      if (keep.has(real)) { if (!lstatSync(dir).isSymbolicLink()) sweep(join(dir, 'node_modules')); continue; }
      rmSync(dir, { recursive: true, force: true }); // a link to another workspace goes, not the workspace
      removed++;
    }
  }
}
sweep(join(root, 'node_modules'));
for (const real of keep) if (!real.includes(`${'/'}node_modules${'/'}`)) sweep(join(real, 'node_modules')); // the workspaces' own
for (const ws of ['apps/web', 'apps/site']) rmSync(join(root, ws, 'node_modules'), { recursive: true, force: true });
for (const entry of readdirSync(join(root, 'node_modules'))) { // scopes left empty
  const dir = join(root, 'node_modules', entry);
  if (entry.startsWith('@') && readdirSync(dir).length === 0) rmSync(dir, { recursive: true });
}

// Native code would tie the image to the computer that built it.
const native = [];
function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue; // packages of their own, checked separately
    const path = join(dir, entry.name);
    if (entry.isDirectory()) scan(path);
    else if (/\.node$/.test(entry.name) || entry.name === 'binding.gyp') native.push(path);
  }
}
for (const real of keep) {
  const p = manifest(real);
  if (p.os || p.cpu) native.push(`${p.name} (only for ${[p.os, p.cpu].flat().filter(Boolean).join(', ')})`);
  scan(real);
}
if (native.length) {
  console.error('The server needs packages with native code:\n  ' + native.join('\n  ') + '\nBuild the deps stage as the target platform (remove its --platform in the Dockerfile).');
  process.exit(1);
}
console.log(`prune-server-deps: kept ${keep.size} packages (the server and what it uses), removed ${removed}`);
