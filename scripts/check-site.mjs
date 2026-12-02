#!/usr/bin/env node
// The marketing site's claims audit and link check (M02, M05, M10, M11): node scripts/check-site.mjs
// Builds apps/site, then checks the built pages:
// - every internal link, image and script resolves, and no link is a dead "#";
// - every page has one h1, a title, a description, a canonical address, a social image and en-CA;
// - every image has alt text;
// - tool counts agree with the catalog and the named tools exist;
// - the product is free and open source, and sign-in appears only for a server with accounts;
// - the sitemap includes every page.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { TOOLS } from '../packages/catalog/src/index.js';
import { HOSTED_ACCOUNTS } from '../apps/site/src/site.js';

const DIST = 'apps/site/dist';
const problems = [];
const fail = (page, msg) => problems.push(`${page}: ${msg}`);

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

// What the product is: the stable tools on the site, and the availability of a school server. Counts are of the tools that are free in
// a browser (apps/site/src/site.js); the ones that need a server (the Class quiz) are listed apart.
const tools = TOOLS.filter((t) => t.status === 'stable' && t.launch !== false && t.category !== 'activity' && t.needs !== 'server');
const stableNames = new Set(TOOLS.filter((t) => t.status === 'stable').map((t) => t.name.toLowerCase()));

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
  const signIn = /href="[^"]*\?signin"/.test(html);
  if (HOSTED_ACCOUNTS !== signIn) fail(page, HOSTED_ACCOUNTS ? 'missing the configured sign-in link' : 'a sign-in link to a static installation');
  if (/\b(get Pro|Stripe|subscription|school plans?|pricing)\b/i.test(words)) fail(page, 'commercial copy on the open-source site');
  for (const [, n, kind] of words.matchAll(/\b(\d{2,3})\+? (widgets|tools)\b/gi)) {
    if (Number(n) !== tools.length) fail(page, `says "${n} ${kind}", but there are ${tools.length} stable tools`);
  }
  const mathTools = tools.filter((t) => t.category === 'math').length;
  for (const [, n] of words.matchAll(/\b(\d+) math tools\b/gi)) if (Number(n) !== mathTools) fail(page, `says "${n} math tools", but there are ${mathTools}`);

}

// The only fonts are the free ones the build bundles (CLAUDE.md rule 3), each with its licence served beside it.
for (const f of walk(DIST).filter((f) => /\.(woff2?|ttf|otf|eot)$/i.test(f))) {
  if (!/^(inter-tight|geist)-latin(-ext)?-wght-normal\.[\w-]+\.woff2$/.test(f.split('/').pop())) fail('fonts', `${f} isn't one of the site's free fonts`);
}
for (const l of ['inter-tight-OFL.txt', 'geist-OFL.txt']) if (!existsSync(join(DIST, 'licenses', l))) fail('fonts', `licenses/${l} is missing`);

if (!exists('/shots/paper-bridge.webp')) fail('home', 'missing the classroom example');
console.log('check-site: ' + pages.length + ' pages and ' + tools.length + ' browser tools checked');
if (problems.length) {
  console.log(problems.map((p) => '  ✗ ' + p).join('\n'));
  console.log(`check-site: FAIL (${problems.length})`);
  process.exit(1);
}
console.log('check-site: PASS');
