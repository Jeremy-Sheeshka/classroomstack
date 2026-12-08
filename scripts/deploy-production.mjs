#!/usr/bin/env node
// Production deploy (W5-06): the site at classroomstack.com and the free app at app.classroomstack.com,
// both on Cloudflare Pages. It never deploys without the owner's say-so.
//   node scripts/deploy-production.mjs              a dry run: build both, serve them here the way Pages does
//                                                   (with their _headers files) and smoke-test them
//   node scripts/deploy-production.mjs --staging    the dry run, then both as previews (the "staging" branch),
//                                                   smoke-tested there
//   node scripts/deploy-production.mjs --production --confirm=classroomstack.com
//                                                   the owner's go-ahead: from a clean main that CI has passed,
//                                                   the dry run, then both to production, smoke-tested live
// The site is built with the account availability set in apps/site/src/site.js. Cloudflare:
// `npx wrangler login` once (owner action O02), or CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID (the
// Deploy action). The Pages projects: classroomstack-site and classroomstack-app (docs/admin-runbook.md).
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { CLASSROOM_TOOLS } from '../packages/catalog/src/index.js';

const args = process.argv.slice(2);
const mode = args.includes('--production') ? 'production' : args.includes('--staging') ? 'staging' : 'dry run';
const SITE = { name: 'site', dir: 'apps/site/dist', project: 'classroomstack-site', live: 'https://classroomstack.com/' };
const APP = { name: 'app', dir: 'apps/web/dist', project: 'classroomstack-app', live: 'https://app.classroomstack.com/' };
const WRANGLER = ['--yes', 'wrangler@4'];
const run = (cmd, a, opts = {}) => spawnSync(cmd, a, { encoding: 'utf8', ...opts });
const stop = (msg) => { console.error(`deploy (${mode}): ${msg}`); process.exit(1); };
/** Cloudflare's bot check (JavaScript detections, which Bot Fight Mode turns on): an inline script it adds
 *  to each page it serves, unless the page is marked no-transform, as the _headers files mark them. */
const BOT_CHECK = /<script>(?:(?!<\/script>)[\s\S])*__CF\$cv\$params(?:(?!<\/script>)[\s\S])*<\/script>/g;
const withoutBotCheck = (html) => html.replace(BOT_CHECK, '');

if (mode === 'production' && !args.includes('--confirm=classroomstack.com')) {
  stop('production needs the owner\'s go-ahead: --production --confirm=classroomstack.com');
}

// ---- before production: a clean main, the same as GitHub's, that CI has passed
if (mode === 'production') {
  if (run('git', ['status', '--porcelain']).stdout.trim()) stop('there are uncommitted changes: deploy from a clean main');
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();
  if (branch !== 'main') stop(`this is ${branch}, not main`);
  run('git', ['fetch', '-q', 'origin', 'main']);
  const head = run('git', ['rev-parse', 'HEAD']).stdout.trim();
  if (head !== run('git', ['rev-parse', 'origin/main']).stdout.trim()) stop('main isn\'t the same as GitHub\'s: push or pull first');
  const ci = run('gh', ['run', 'list', '--workflow', 'CI', '--commit', head, '--limit', '1', '--json', 'status,conclusion']);
  const last = ci.status === 0 ? JSON.parse(ci.stdout || '[]')[0] : null;
  if (!last || last.conclusion !== 'success') stop(`CI hasn't passed for ${head.slice(0, 7)} (${last ? `${last.status} ${last.conclusion || ''}`.trim() : 'no run found'})`);
}
if (mode !== 'dry run') {
  const signedIn = process.env.CLOUDFLARE_API_TOKEN || run('npx', [...WRANGLER, 'whoami']).status === 0;
  if (!signedIn) stop('Cloudflare isn\'t signed in here: `npx wrangler login` once (owner action O02), or set CLOUDFLARE_API_TOKEN');
}

// ---- build both, with the checks a build must pass
console.log('Building the open-source site and browser app.');
for (const ws of ['apps/site', 'apps/web']) if (run('npm', ['run', 'build', '-w', ws, '--silent'], { stdio: 'inherit' }).status !== 0) stop(`${ws} didn't build`);
for (const t of [SITE, APP]) if (!existsSync(join(t.dir, '_headers'))) stop(`${t.dir}/_headers is missing`);
for (const [script, ...more] of [['scripts/check-site.mjs', '--no-build'], ['scripts/check-budgets.mjs']]) {
  if (run('node', [script, ...more], { stdio: 'inherit', env: process.env }).status !== 0) stop(`${script} failed`);
}

// ---- the dry run: both served here the way Pages serves them, then the smoke tests
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain', '.wasm': 'application/wasm' };
/** Pages' _headers file: a path pattern (* for anything, :name for one part), then its headers, indented. */
function headerRules(dir) {
  const rules = [];
  for (const line of readFileSync(join(dir, '_headers'), 'utf8').split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      const pattern = line.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/:\w+/g, '[^/]+');
      rules.push({ re: new RegExp(`^${pattern}$`), headers: {} });
    } else {
      const at = line.indexOf(':');
      rules.at(-1).headers[line.slice(0, at).trim().toLowerCase()] = line.slice(at + 1).trim();
    }
  }
  return rules;
}
/** Serves a build the way Pages does: its _headers, folders' index.html, and for a missing page the
 *  404.html with a 404 (or, with no 404.html, the app's index.html: a single-page app). */
function servePages(dir) {
  const rules = headerRules(dir);
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = join(dir, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    let status = 200;
    if (path.includes('..') || !existsSync(file) || basename(file).startsWith('_')) {
      if (existsSync(join(dir, '404.html'))) { file = join(dir, '404.html'); status = 404; } else file = join(dir, 'index.html');
    }
    const headers = { 'content-type': TYPES[extname(file)] || 'application/octet-stream' };
    for (const r of rules) if (r.re.test(path)) Object.assign(headers, r.headers);
    res.writeHead(status, headers);
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}

/** The smoke tests, over the network: both answer, with their headers, and the app starts in a browser. */
async function smoke(siteUrl, appUrl, { https }) {
  const problems = [];
  const get = async (url) => {
    try { return await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20_000) }); } catch (e) { problems.push(`${url}: ${e.cause?.code || e.message}`); return null; }
  };
  const SECURITY = ['content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy', ...(https ? ['strict-transport-security'] : [])];
  const headersOn = (res, what) => {
    for (const h of SECURITY) if (!res.headers.get(h)) problems.push(`${what}: no ${h} header`);
    // pages are marked no-transform, so Cloudflare adds nothing to them (its _headers file)
    if (!/no-transform/.test(res.headers.get('cache-control') || '')) problems.push(`${what}: its page isn't marked no-transform (${res.headers.get('cache-control')})`);
  };
  const keptAYear = async (url, what) => {
    const res = await get(url);
    if (res && (res.status !== 200 || !/immutable/.test(res.headers.get('cache-control') || ''))) problems.push(`${what} isn't kept for a year (${res.status}, ${res.headers.get('cache-control')})`);
    // and it is the file itself: a page served in its place would be kept for a year too
    const type = res ? res.headers.get('content-type') || '' : '';
    if (res && res.status === 200 && !(url.endsWith('.js') ? /javascript/ : /css/).test(type)) problems.push(`${what} answers as ${type}, not the file: purge Cloudflare's cache for it`);
  };

  // the site: every page in its sitemap, a missing page, the headers, and what's open
  const home = await get(siteUrl);
  const homeHtml = home ? await home.text() : '';
  if (home) { if (home.status !== 200) problems.push(`site: ${home.status}`); headersOn(home, 'site'); }
  const sitemap = await get(siteUrl + 'sitemap.xml');
  const pages = sitemap && sitemap.ok ? [...(await sitemap.text()).matchAll(/<loc>https:\/\/classroomstack\.com(\/[^<]*)<\/loc>/g)].map((m) => m[1]) : [];
  // every offered tool has its own page, beside the home page and the site's other pages
  const toolPages = CLASSROOM_TOOLS.map((t) => `/tools/${t.type}/`);
  const unlisted = toolPages.filter((p) => !pages.includes(p));
  if (pages.length < toolPages.length + 5 || unlisted.length) problems.push(`site: its sitemap lists ${pages.length} pages${unlisted.length ? `, without ${unlisted.join(', ')}` : ''}`);
  for (const p of pages) { const res = await get(new URL(p.slice(1), siteUrl).href); if (res && res.status !== 200) problems.push(`site ${p}: ${res.status}`); }
  const missing = await get(siteUrl + 'no-such-page/');
  if (missing && missing.status !== 404) problems.push(`site: a missing page answers ${missing.status}, not 404`);
  const siteAsset = (homeHtml.match(/\/_astro\/[^"'\s]+\.(?:css|js)/) || [])[0];
  if (siteAsset) await keptAYear(new URL(siteAsset.slice(1), siteUrl).href, `site ${siteAsset}`);

  // the free app: the page and its headers (the same as the Classroom Stack server's), the join page,
  // the offline copy's files, and no server mark (there's no server behind it)
  const app = await get(appUrl);
  const appHtml = app ? await app.text() : '';
  if (app) {
    if (app.status !== 200 || !appHtml.includes('<div id="app">')) problems.push(`app: ${app.status}, ${appHtml.includes('<div id="app">') ? '' : 'not the app\'s page'}`);
    headersOn(app, 'app');
    const csp = headerRules(APP.dir).find((r) => r.re.test('/')).headers['content-security-policy'];
    if (app.headers.get('content-security-policy') !== csp) problems.push('app: its Content-Security-Policy isn\'t the one in apps/web/public/_headers');
    if (/<meta name="classroomstack-server"/.test(appHtml)) problems.push('app: it has a server mark, but the free app has no server');
  }
  if ([homeHtml, appHtml].some((html) => html !== withoutBotCheck(html))) problems.push('Cloudflare is adding its bot check (JavaScript detections) to the pages, and the app\'s Content-Security-Policy blocks it (an error on each page load): turn it off in the Cloudflare dashboard, classroomstack.com → Security → Settings → Bot traffic (Bot fight mode, and JavaScript detections where it\'s listed)');
  for (const p of ['join/', 'sw.js', 'manifest.webmanifest']) { const res = await get(appUrl + p); if (res && res.status !== 200) problems.push(`app ${p}: ${res.status}`); }
  const appAsset = (appHtml.match(/\/assets\/[^"'\s]+\.js/) || [])[0];
  if (appAsset) await keptAYear(new URL(appAsset.slice(1), appUrl).href, `app ${appAsset}`); else problems.push('app: no /assets/ script on its page');

  // the app in a browser: the tools home page, the stacks workspace and a tool on its own all start, with no errors
  try {
    const { chromium } = await import('@playwright/test');
    const executablePath = process.env.CS_CHROMIUM || (process.env.CI ? undefined : '/usr/bin/chromium');
    const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), args: ['--no-sandbox'] });
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(appUrl);
    await page.getByRole('heading', { name: 'Classroom tools' }).waitFor({ timeout: 20_000 });
    await page.locator('main a[href*="solo=grow-tree"]').waitFor({ timeout: 20_000 });
    await page.goto(appUrl + '?workspace');
    await page.getByRole('button', { name: 'New stack' }).first().waitFor({ timeout: 20_000 });
    await page.goto(appUrl + '?solo=timer');
    await page.locator('.solo-widget[data-widget-type="timer"]').waitFor({ timeout: 20_000 });
    await browser.close();
    if (errors.length) problems.push(`app: errors in the browser: ${errors.slice(0, 3).join(' | ')}`);
  } catch (e) { problems.push(`app: it didn't start in a browser (${e.message.split('\n')[0]})`); }
  return { problems, pages: pages.length };
}

function report(where, { problems, pages }) {
  if (problems.length) {
    console.log(problems.map((p) => '  ✗ ' + p).join('\n'));
    stop(`${where}: ${problems.length} problem(s)`);
  }
  console.log(`deploy (${mode}): ${where}: PASS (the site's ${pages} pages, the free app, the headers, the browser)`);
}

const site = await servePages(SITE.dir);
const app = await servePages(APP.dir);
report('served here the way Pages does', await smoke(site.url, app.url, { https: false }));
site.server.close();
app.server.close();
if (mode === 'dry run') process.exit(0);

// ---- deploy: previews on the staging branch, or production
function deploy(t, branch) {
  const d = run('npx', [...WRANGLER, 'pages', 'deploy', t.dir, `--project-name=${t.project}`, `--branch=${branch}`, '--commit-dirty=true']);
  process.stdout.write(d.stdout + d.stderr);
  const url = (d.stdout.match(/https:\/\/[\w.-]+\.pages\.dev\S*/) || [])[0];
  if (d.status !== 0 || !url) stop(`the ${t.name} didn't deploy (does the Pages project ${t.project} exist? docs/admin-runbook.md)`);
  return url.replace(/\/?$/, '/');
}
if (mode === 'staging') {
  const siteUrl = deploy(SITE, 'staging');
  const appUrl = deploy(APP, 'staging');
  report('the staging previews', await smoke(siteUrl, appUrl, { https: true }));
  writeFileSync('staging.json', JSON.stringify({ site: siteUrl, app: appUrl }, null, 2) + '\n');
  console.log('deploy (staging): wrote staging.json; `node scripts/check-staging.mjs` will read it');
  process.exit(0);
}
deploy(SITE, 'main');
deploy(APP, 'main');
// the real addresses serve what was just built (give Pages a minute), then the smoke tests there.
// Cloudflare's bot check is left out of the comparison: the smoke tests report it.
for (const t of [SITE, APP]) {
  const built = readFileSync(join(t.dir, 'index.html'), 'utf8');
  let live = '';
  for (let i = 0; i < 30 && live !== built; i++) {
    try { live = withoutBotCheck(await (await fetch(t.live, { signal: AbortSignal.timeout(10_000) })).text()); } catch { /* not yet */ }
    if (live !== built) await new Promise((r) => setTimeout(r, 2000));
  }
  if (live !== built) stop(`${t.live} isn't serving the new ${t.name} yet: check the Pages project's custom domain`);
}
// The app's new main script answers as JavaScript before anything asks for it at its real address.
// These checks carry a query of their own, so one that reaches the old deployment while the new one
// spreads can't leave a wrong answer cached under the address browsers use.
{
  const main = (readFileSync(join(APP.dir, 'index.html'), 'utf8').match(/\/assets\/[^"'\s]+\.js/) || [])[0];
  let ok = !main;
  for (let i = 0; i < 30 && !ok; i++) {
    try {
      const res = await fetch(new URL(`${main.slice(1)}?deploy-check=${Date.now()}`, APP.live), { signal: AbortSignal.timeout(10_000) });
      ok = res.ok && /javascript/.test(res.headers.get('content-type') || '');
    } catch { /* not yet */ }
    if (!ok) await new Promise((r) => setTimeout(r, 2000));
  }
  if (!ok) stop(`${APP.live} isn't serving its new script (${main}) yet`);
  await new Promise((r) => setTimeout(r, 15_000)); // a little longer, for the rest of the network
}
report('classroomstack.com and app.classroomstack.com', await smoke(SITE.live, APP.live, { https: true }));
