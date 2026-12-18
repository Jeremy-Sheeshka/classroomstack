#!/usr/bin/env node
// The marketing site's claims audit and link check (M02, M05, M10, M11): node scripts/check-site.mjs
// Builds apps/site, then checks the built pages:
// - every internal link, image and script resolves, and no link is a dead "#";
// - every page has one h1, a title, a description, a canonical address, a social image and en-CA (fr-CA under /fr/);
// - every image has alt text;
// - tool counts agree with the catalog and the named tools exist;
// - the product is free and open source, and sign-in appears only for a server with accounts;
// - the sitemap includes every page.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CLASSROOM_TOOLS as tools, CLASSROOM_GROUPS } from '../packages/catalog/src/index.js';
// tools that work beside other tools open on a new stack (?add=) rather than on their own (?solo=)
const onStack = new Set(CLASSROOM_GROUPS.filter((g) => g.onStack).flatMap((g) => g.types));
import { HOSTED_ACCOUNTS, TOOL_TINT } from '../apps/site/src/site.js';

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

// Check the public directory and every direct-launch link against the reviewed catalogue.
const directory = readFileSync(join(DIST, 'tools/index.html'), 'utf8');
const ideas = readFileSync(join(DIST, 'lesson-ideas/index.html'), 'utf8');
for (const tool of tools) {
  const url = `/tools/${tool.type}/`;
  if (!exists(url)) {
    fail('tools', `missing ${tool.name}`);
    continue;
  }
  if (!ideas.includes(`href="${url}"`)) fail('lesson-ideas', `missing idea for ${tool.name}`);
  const detail = readFileSync(join(DIST, url, 'index.html'), 'utf8');
  if (!detail.includes(`?add=${tool.type}"`)) fail(url, 'missing new stack link');
  if (!onStack.has(tool.type) && !detail.includes(`?solo=${tool.type}"`)) fail(url, 'missing standalone link');
  if (!directory.includes(`?${onStack.has(tool.type) ? 'add' : 'solo'}=${tool.type}"`)) fail('tools', `missing direct launch for ${tool.name}`);
}
for (const match of directory.matchAll(/\?(?:solo|add)=([a-z0-9-]+)"/g)) {
  if (!tools.some(tool => tool.type === match[1])) fail('tools', `unlisted tool ${match[1]}`);
}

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
    if (/^[\w-]+\.md(?:#|$)/.test(url)) fail(page, `repository link "${url}" will not resolve on the website`);
    if (url === '#' || url === '') fail(page, `a dead ${attr}="${url}"`);
    else if (url.startsWith('/') && !url.startsWith('//') && !exists(url)) fail(page, `${attr}="${url}" doesn't exist`);
    else if (url.startsWith('#') && url.length > 1 && !new RegExp(`id="${url.slice(1)}"`).test(html)) fail(page, `link to ${url}, which isn't on the page`);
  }
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(img)) fail(page, `an image without alt text: ${img.slice(0, 80)}`);

  // Page basics.
  const h1s = (html.match(/<h1\b/g) || []).length;
  if (h1s !== 1) fail(page, `${h1s} h1 headings (one, please)`);
  const lang = page.startsWith('/fr/') ? 'fr-CA' : 'en-CA'; // the French home page (src/i18n.js)
  if (!html.includes(`<html lang="${lang}"`)) fail(page, `not marked lang="${lang}"`);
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
  for (const [, n] of words.matchAll(/\b(\d{2,3}) outils\b/gi)) if (Number(n) !== tools.length) fail(page, `says "${n} outils", but there are ${tools.length} stable tools`);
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

// every tool has a colour of its own, and the hero's tiles and the closing rings agree on it (TOOL_TINT in site.js)
for (const t of tools) if (!TOOL_TINT[t.type]) fail('home', `${t.type} has no colour in TOOL_TINT (site.js)`);
for (const [, type, tint] of readFileSync(new URL('../apps/site/src/components/Hero.astro', import.meta.url), 'utf8').matchAll(/tool: '([a-z0-9-]+)', (?:tint|lg): '([a-z]+)'/g)) {
  if (TOOL_TINT[type] !== tint) fail('home', `the hero's ${type} is ${tint}, but TOOL_TINT (site.js, the rings) has ${TOOL_TINT[type]}`);
}
// the home page's clips of the app in a lesson (npm run shots -- site-demos), each with its poster
for (const d of ['science', 'words', 'tree', 'map']) for (const ext of ['mp4', 'webp']) if (!exists(`/demos/${d}.${ext}`)) fail('home', `missing the ${d} demo (/demos/${d}.${ext})`);
if (!exists('/tools/random-number.webp')) fail('home', 'missing the bingo caller picture');
console.log('check-site: ' + pages.length + ' pages and ' + tools.length + ' browser tools checked');
if (problems.length) {
  console.log(problems.map((p) => '  ✗ ' + p).join('\n'));
  console.log(`check-site: FAIL (${problems.length})`);
  process.exit(1);
}
console.log('check-site: PASS');
