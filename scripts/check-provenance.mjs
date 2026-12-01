#!/usr/bin/env node
// Provenance guard: fails if anything that looks like captured third-party material
// (ClassroomScreen, Toy Theater, Code This Lab, TeacherStack mirrors) or a font file is in the
// repo, or a font other than the open-licence ones the builds bundle is in a build output.
//
// Usage:
//   node scripts/check-provenance.mjs              scan files git would commit (tracked + untracked, not ignored)
//   node scripts/check-provenance.mjs <path>...    also scan these files/folders (e.g. apps/web/dist)
//   node scripts/check-provenance.mjs --self-test  prove the guard catches a planted fingerprint
//   node scripts/check-provenance.mjs --staged     pre-commit mode: scan exactly what is staged
//   node scripts/check-provenance.mjs --history [ref]   every line ever added on a branch (default HEAD):
//                                                  run it on the branch you're about to make public
//
// It looks for fingerprints of captured code (domains, API names, file layouts, tracking
// tokens), not brand names, so docs and the marketing site can still mention competitors.

import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join, relative, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const FINGERPRINTS = [
  [/toytheater\.com/i, 'Toy Theater domain'],
  [/toytheater_free/i, 'Toy Theater WordPress theme'],
  [/wp-content\//i, 'captured WordPress asset path'],
  [/codethislab|ctl_utils|CCreditsPanel/i, 'Code This Lab game code'],
  [/be16a1d157e744d4a0ba042ab5b205ee/, 'captured site analytics token'],
  [/xWMo4QmV-Et_qhHPvZxALXwreIbeUwNc1lNcJir-Ns8/, 'captured site verification tag'],
  [/firebaseio\.com/i, 'ClassroomScreen Firebase host'],
  [/on_call_v4|on_request_v4/i, 'ClassroomScreen API endpoint'],
  [/\bonCall[A-Z][A-Za-z]*(Insert|Update|Get|List|Trash|ByTeam|Create)\b/, 'ClassroomScreen callable function name'],
  [/crsTheme|crsBackground|crs-id-token/i, 'ClassroomScreen internal field'],
  [/\/fn\/https-v4\/|poll-(get-session|create-vote)|\/_get\?path=|\/user-state\//, 'ClassroomScreen poll API (the old join page)'],
  [/(functions|assets(-us|-eu)?|dp|static|join)\.classroomstack\.com/i, 'rewritten ClassroomScreen host'],
  [/(assets|dp|functions)\.classroomscreen\.com/i, 'ClassroomScreen asset host'],
  [/app\.teacherstack\.com|teacherstack-offline/i, 'TeacherStack mirror'],
  [/_nuxt\//, 'captured Nuxt bundle path'],
];

// Prose files that describe the rules (and this script) may name the things they forbid.
const PROSE_ALLOW = new Set(['scripts/check-provenance.mjs', 'CLAUDE.md', 'progress.md', 'docs/provenance.md']);
const FONT_EXT = new Set(['.woff', '.woff2', '.ttf', '.otf', '.eot']);
// Fonts may appear in BUILD OUTPUTS only when they are the open-licence (SIL OFL) Fontsource fonts that
// Vite bundles: Inter and Plus Jakarta Sans in the app, Inter Tight and Geist on the site (Astro names
// them name.hash.woff2). They may never be committed to git.
const BUILD_FONT_ALLOW = /^(inter|inter-tight|plus-jakarta-sans|geist)-[\w.-]+\.woff2?$/i;
// pdf.js's own standard fonts (Liberation Sans, SIL OFL; licences ship beside them), copied into the
// web build's pdfjs/standard_fonts/ by apps/web/vite.config.js for PDFs that don't embed their fonts.
const PDFJS_FONT_ALLOW = /^apps\/web\/dist\/pdfjs\/standard_fonts\/LiberationSans-(Regular|Bold|Italic|BoldItalic)\.ttf$/;
const MAX_BYTES = 5 * 1024 * 1024;
const SIZE_ALLOW = new Set([]); // add repo-relative paths here only with a recorded reason
const SKIP_DIRS = new Set(['node_modules', '.git']);

function gitFiles() {
  const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: ROOT, encoding: 'utf8' });
  return out.split('\0').filter(Boolean).map((f) => join(ROOT, f));
}

function walk(p, acc = []) {
  let st;
  try { st = statSync(p); } catch { return acc; }
  if (st.isDirectory()) {
    for (const name of readdirSync(p)) {
      if (SKIP_DIRS.has(name)) continue;
      walk(join(p, name), acc);
    }
  } else if (st.isFile()) acc.push(p);
  return acc;
}

function isBinary(buf) {
  const n = Math.min(buf.length, 8000);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
  return false;
}

export function scan(files, { root = ROOT, buildFiles = new Set() } = {}) {
  const problems = [];
  for (const abs of files) {
    const rel = relative(root, abs).split(sep).join('/');
    let st;
    try { st = statSync(abs); } catch { continue; }
    const ext = extname(abs).toLowerCase();
    const base = abs.split(sep).pop();
    if (FONT_EXT.has(ext) && !(buildFiles.has(abs) && (BUILD_FONT_ALLOW.test(base) || PDFJS_FONT_ALLOW.test(rel)))) {
      problems.push(`${rel}: font file (fonts come from Fontsource packages at build time; see CLAUDE.md rule 3)`);
    }
    if (ext === '.php') problems.push(`${rel}: .php file (captured page)`);
    if (st.size > MAX_BYTES && !SIZE_ALLOW.has(rel)) problems.push(`${rel}: ${(st.size / 1048576).toFixed(1)} MB is over the 5 MB limit`);
    if (PROSE_ALLOW.has(rel)) continue;
    let buf;
    try { buf = readFileSync(abs); } catch { continue; }
    if (isBinary(buf)) continue;
    const lines = buf.toString('utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      for (const [re, why] of FINGERPRINTS) {
        if (re.test(lines[i])) problems.push(`${rel}:${i + 1}: ${why}`);
      }
    }
  }
  return problems;
}

function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), 'cs-prov-'));
  try {
    writeFileSync(join(dir, 'planted.js'), "fetch('/on_call_v4_main_proxy?fn=onCallWidgetsBothInsert')\n");
    writeFileSync(join(dir, 'clean.js'), 'export const ok = true;\n');
    writeFileSync(join(dir, 'font.woff2'), 'x');
    const problems = scan(walk(dir), { root: dir });
    const caughtApi = problems.some((p) => p.startsWith('planted.js:1'));
    const caughtFont = problems.some((p) => p.startsWith('font.woff2'));
    const cleanOk = !problems.some((p) => p.startsWith('clean.js'));
    if (caughtApi && caughtFont && cleanOk) {
      console.log('provenance self-test: PASS (caught planted API name and font file; clean file passed)');
      return 0;
    }
    console.error('provenance self-test: FAIL', problems);
    return 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Pre-commit mode: scan exactly what is staged (the index versions), nothing else.
function staged() {
  const list = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'], { cwd: ROOT, encoding: 'utf8' })
    .split('\0').filter(Boolean);
  if (!list.length) { console.log('provenance (staged): nothing staged'); return 0; }
  const dir = mkdtempSync(join(tmpdir(), 'cs-prov-staged-'));
  try {
    execFileSync('git', ['checkout-index', `--prefix=${dir}/`, '--', ...list], { cwd: ROOT });
    const problems = scan(list.map((f) => join(dir, f)), { root: dir });
    if (problems.length) {
      console.error(`provenance (staged): FAIL (${problems.length} problem${problems.length === 1 ? '' : 's'})`);
      for (const p of problems.slice(0, 200)) console.error('  ' + p);
      return 1;
    }
    console.log(`provenance (staged): PASS (${list.length} files)`);
    return 0;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// History mode: every line ever added in the commits reachable from `ref`, plus every font or .php file
// ever added. A file that was removed later is still in the history anyone can clone.
function history(ref) {
  const log = execFileSync('git', ['log', ref, '-p', '--no-color', '--no-ext-diff', '--format=commit %h', '--diff-filter=AM'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1024 * 1024 * 1024 });
  const problems = new Set();
  let commit = '', file = '', commits = 0;
  for (const line of log.split('\n')) {
    if (line.startsWith('commit ')) { commit = line.slice(7); commits++; continue; }
    if (line.startsWith('+++ b/')) {
      file = line.slice(6);
      const ext = extname(file).toLowerCase();
      if (FONT_EXT.has(ext)) problems.add(`${commit} ${file}: font file`);
      if (ext === '.php') problems.add(`${commit} ${file}: .php file (captured page)`);
      continue;
    }
    if (!line.startsWith('+') || line.startsWith('+++') || PROSE_ALLOW.has(file)) continue;
    for (const [re, why] of FINGERPRINTS) if (re.test(line)) problems.add(`${commit} ${file}: ${why}`);
  }
  if (problems.size) {
    console.error(`provenance (history of ${ref}): FAIL (${problems.size} problem${problems.size === 1 ? '' : 's'})`);
    for (const p of [...problems].slice(0, 200)) console.error('  ' + p);
    return 1;
  }
  console.log(`provenance (history of ${ref}): PASS (${commits} commits)`);
  return 0;
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  if (argv.includes('--staged')) return staged();
  if (argv.includes('--history')) return history(argv[argv.indexOf('--history') + 1] || 'HEAD');
  const extra = argv.filter((a) => !a.startsWith('--')).flatMap((p) => walk(join(ROOT, p)));
  const tracked = gitFiles();
  const trackedSet = new Set(tracked);
  const buildFiles = new Set(extra.filter((f) => !trackedSet.has(f)));
  const files = [...new Set([...tracked, ...extra])];
  const problems = scan(files, { buildFiles });
  if (problems.length) {
    console.error(`provenance: FAIL (${problems.length} problem${problems.length === 1 ? '' : 's'})`);
    for (const p of problems.slice(0, 200)) console.error('  ' + p);
    if (problems.length > 200) console.error(`  ...and ${problems.length - 200} more`);
    return 1;
  }
  console.log(`provenance: PASS (${files.length} files scanned)`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2));
}
