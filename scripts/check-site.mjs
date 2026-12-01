#!/usr/bin/env node
// The marketing site's claims audit and link check (M02, M05, M10, M11): node scripts/check-site.mjs
// Builds apps/site, then checks the built pages:
// - every internal link, image and script resolves, and no link is a dead "#";
// - every page has one h1, a title, a description, a canonical address, a social image and en-CA;
// - every image has alt text;
// - the numbers on the site match the catalog and the plans (tool counts, prices, storage);
// - every tool the copy names by hand is a stable tool;
// - nothing the product doesn't do comes back (downloads, an admin dashboard, SSO, old prices…);
// - the sitemap lists every page.
// It also lists the promises that depend on the owner (O-actions), so they're done before launch.
// Both launch states (W5-05): run plainly, it checks the site as it would launch now (OPEN in
// apps/site/src/site.js: free-first) and then again with everything open; OPEN=... checks just that one.
// While the hosted service is closed nothing offers it (no Sign in, no prices); while the code is, the
// self-host page says it comes with the public release and nothing else offers a school's own server.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOLS, PLAN_BY_ID } from '../packages/catalog/src/index.js';
import { OPEN } from '../apps/site/src/site.js';

const DIST = 'apps/site/dist';
const problems = [];
const fail = (page, msg) => problems.push(`${page}: ${msg}`);

// The other launch state first (everything open, built for itself), so the build left in apps/site/dist
// is the one that launches.
const otherState = process.env.OPEN == null && !(OPEN.paid && OPEN.code)
  ? spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, OPEN: 'paid,code' }, stdio: 'inherit' }).status ?? 1
  : 0;

if (!process.argv.includes('--no-build')) {
  const b = spawnSync('npm', ['run', 'build', '-w', 'apps/site', '--silent'], { encoding: 'utf8' });
  if (b.status !== 0) { console.error(b.stdout, b.stderr); console.error('check-site: FAIL (the site did not build)'); process.exit(1); }
}

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const pages = walk(DIST).filter((f) => f.endsWith('.html'));
const route = (f) => '/' + f.slice(DIST.length + 1).replace(/index\.html$/, '').replace(/\.html$/, '');
const text = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

/** A site path exists in the build (a file, or a folder with index.html). */
function exists(path) {
  const clean = decodeURIComponent(path.split(/[?#]/)[0]);
  const p = join(DIST, clean);
  return existsSync(p) && (statSync(p).isFile() || existsSync(join(p, 'index.html')));
}

// What the product is: the stable tools on the site, and the plans. Counts are of the tools that are free in
// a browser (apps/site/src/site.js); the ones that need a server (the Class quiz) are listed apart.
const tools = TOOLS.filter((t) => t.status === 'stable' && t.launch !== false && t.category !== 'activity' && t.needs !== 'server');
const stableNames = new Set(TOOLS.filter((t) => t.status === 'stable').map((t) => t.name.toLowerCase()));
const cad = (n) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
const PRICES = new Set(['$0', ...(OPEN.paid ? [cad(PLAN_BY_ID.pro.monthly), cad(PLAN_BY_ID.pro.yearly), cad(PLAN_BY_ID.school.perTeacherYearly)] : [])]);
const gb = (mb) => (mb >= 1024 ? `${Math.round(mb / 1024)} GB` : `${mb} MB`);
const STORAGE = new Set(Object.values(PLAN_BY_ID).map((p) => gb(p.storageMb)));

// Tools the copy names by hand (in sentences, not from the catalog). Each must be a stable tool.
const NAMED = ['Timer', 'Poll', 'Noise meter', 'Name picker', 'Scoreboard', 'Fraction strips', 'Fraction circles', 'Base-ten blocks',
  'Hundreds chart', 'Canadian money', 'Geoboard', 'Algebra tiles', 'Exit ticket', 'Timetable', 'Clock', 'Groups', 'Traffic light',
  'Dice', 'Stopwatch', 'Spectrogram', 'Sound waves', 'Chords', 'Melody maker', 'Seating chart', 'Station rotation', 'Work symbols', 'Class quiz'];
for (const n of NAMED) if (!stableNames.has(n.toLowerCase())) fail('copy', `names "${n}", which isn't a stable tool`);

// Things the product doesn't do or offer. If any comes back, the copy is wrong.
const FALSE = [
  [/windows\s*(&|and)\s*mac/i, 'a Windows/macOS app'], [/download for your device|download the app|desktop app/i, 'a download'],
  [/admin dashboard/i, 'an admin dashboard'], [/\bSSO\b|single sign-on/i, 'single sign-on'], [/talk to sales/i, 'a sales team'],
  [/most popular/i, 'a popularity claim'], [/\$6\b/, 'the old $6 price'], [/testimonial/i, 'testimonials (none yet: O13)'],
  [/microsoft (sign|log)[ -]?in|sign in with microsoft/i, 'Microsoft sign-in (not offered)'],
  [/real-?time sync|instantly sync/i, 'real-time sync (it syncs in the background)'],
  [/\b\d{2,3}\+? (widgets|tools)\b/i, null], // checked against the catalog below
];

const sitemap = existsSync(join(DIST, 'sitemap.xml')) ? readFileSync(join(DIST, 'sitemap.xml'), 'utf8') : '';
if (!sitemap) fail('sitemap.xml', 'missing');

for (const file of pages) {
  const page = route(file);
  const html = readFileSync(file, 'utf8');
  const words = text(html);

  // Links, images and scripts.
  for (const [, attr, url] of html.matchAll(/\s(href|src)="([^"]*)"/g)) {
    if (url === '#' || url === '') fail(page, `a dead ${attr}="${url}"`);
    else if (url.startsWith('/') && !url.startsWith('//') && !exists(url)) fail(page, `${attr}="${url}" doesn't exist`);
    else if (url.startsWith('#') && url.length > 1 && !new RegExp(`id="${url.slice(1)}"`).test(html)) fail(page, `link to ${url}, which isn't on the page`);
  }
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(img)) fail(page, `an image without alt text: ${img.slice(0, 80)}`);

  // Page basics.
  const h1s = (html.match(/<h1\b/g) || []).length;
  if (h1s !== 1) fail(page, `${h1s} h1 headings (one, please)`);
  if (!/<html lang="en-CA"/.test(html)) fail(page, 'not marked lang="en-CA"');
  if (!/<title>[^<]{5,}<\/title>/.test(html)) fail(page, 'no title');
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (desc.length < 50 || desc.length > 170) fail(page, `the description is ${desc.length} characters (50–170)`);
  if (!/<link rel="canonical" href="https:\/\/classroomstack\.com\//.test(html)) fail(page, 'no canonical address');
  const og = (html.match(/<meta property="og:image" content="https:\/\/classroomstack\.com(\/[^"]+)"/) || [])[1];
  if (!og || !exists(og)) fail(page, 'no social image');
  if (!page.includes('404') && !sitemap.includes(`<loc>https://classroomstack.com${page}</loc>`)) fail(page, 'not in the sitemap');

  // Claims.
  for (const [re, what] of FALSE) {
    const m = what && words.match(re);
    if (m) fail(page, `claims ${what}: "${m[0]}"`);
  }
  // What isn't open yet isn't offered.
  if (!OPEN.paid && /href="[^"]*\?signin"/.test(html)) fail(page, 'a Sign in link while the hosted service is closed');
  if (!OPEN.paid && /get Pro\b/i.test(words)) fail(page, 'offers Pro while the hosted service is closed');
  if (!OPEN.code && page !== '/self-host/' && /classroom network mode on your laptop|run it on your school's own server, free\b(?!, with)/i.test(words)) fail(page, 'offers a school\'s own server while the code is closed');
  if (!OPEN.code && page === '/self-host/' && !/Coming with the public release/.test(words)) fail(page, 'no note that the code comes with the public release');
  for (const [, n, kind] of words.matchAll(/\b(\d{2,3})\+? (widgets|tools)\b/gi)) {
    if (Number(n) !== tools.length) fail(page, `says "${n} ${kind}", but there are ${tools.length} stable tools`);
  }
  const mathTools = tools.filter((t) => t.category === 'math').length;
  for (const [, n] of words.matchAll(/\b(\d+) math tools\b/gi)) if (Number(n) !== mathTools) fail(page, `says "${n} math tools", but there are ${mathTools}`);
  for (const [price] of words.matchAll(/\$\d+(?:\.\d\d)?/g)) if (!PRICES.has(price)) fail(page, `a price that isn't a plan: ${price}`);
  // (the self-host guide talks about server memory and upload limits, not plans)
  if (page !== '/self-host/') for (const [size] of words.matchAll(/\b\d+ (?:GB|MB)\b/g)) if (!STORAGE.has(size)) fail(page, `a storage amount that isn't a plan: ${size}`);
}

// The only fonts are the free ones the build bundles (CLAUDE.md rule 3), each with its licence served beside it.
for (const f of walk(DIST).filter((f) => /\.(woff2?|ttf|otf|eot)$/i.test(f))) {
  if (!/^(inter-tight|geist)-latin(-ext)?-wght-normal\.[\w-]+\.woff2$/.test(f.split('/').pop())) fail('fonts', `${f} isn't one of the site's free fonts`);
}
for (const l of ['inter-tight-OFL.txt', 'geist-OFL.txt']) if (!existsSync(join(DIST, 'licenses', l))) fail('fonts', `licenses/${l} is missing`);

// Promises the site makes that only the owner can make true (progress.md, Owner actions).
const OWNER = [
  ['O04', 'accounts are kept on servers in Canada', '/privacy/'],
  ['O06', 'account emails go out (welcome, resets, invitations, billing)', '/privacy/'],
  ['O08', 'the privacy policy and terms are reviewed (refunds, liability, PIPA)', '/terms/'],
  ['O16', `hello@classroomstack.com reaches you, and the About page is in your words`, '/about/'],
  ['O07', 'sign in with Google works on classroomstack.com (its OAuth client)', '/privacy/'],
  ['O17', 'server backups are deleted within 30 days of an account deletion', '/privacy/'],
];

const state = `hosted service ${OPEN.paid ? 'open' : 'closed'}, code ${OPEN.code ? 'public' : 'not public yet'}`;
console.log(`check-site (${state}): ${pages.length} pages, ${tools.length} tools, prices ${[...PRICES].join(' ')}`);
console.log('Owner promises the site makes (each needs its owner action before launch):');
for (const [id, what, where] of OWNER) console.log(`  ${id}: ${what} (${where})`);
if (problems.length) {
  console.log(problems.map((p) => '  ✗ ' + p).join('\n'));
  console.log(`check-site: FAIL (${problems.length})`);
  process.exit(1);
}
console.log(`check-site (${state}): PASS`);
if (otherState !== 0) process.exit(1);
