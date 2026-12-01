#!/usr/bin/env node
// D18: the staging copies are up and answer like the real thing. node scripts/check-staging.mjs
// Reads the addresses from staging.json (written by scripts/deploy-staging.mjs or
// scripts/deploy-production.mjs --staging), or from STAGING_SITE_URL and STAGING_APP_URL, and needs both.
// Checks, over the network:
// - the site: every page in its sitemap answers, the pricing matches the plans, and nothing is broken;
// - the app (W10-05): when the hosted service isn't open yet (LAUNCH.paid off in apps/site/src/site.js),
//   the free app's Pages preview answers like the free app (the page, its headers, the join page, the
//   offline files, and no server mark); when it is open, the app server: /health, the server mark,
//   the join page, the security headers, and that a sign-in attempt with no account is refused properly.
import { existsSync, readFileSync } from 'node:fs';
import { PLAN_BY_ID } from '../packages/catalog/src/index.js';
import { OPEN } from '../apps/site/src/site.js';

const saved = existsSync('staging.json') ? JSON.parse(readFileSync('staging.json', 'utf8')) : {};
const SITE = process.env.STAGING_SITE_URL || saved.site;
const APP = process.env.STAGING_APP_URL || saved.app;
const problems = [];
const notes = [];

async function get(url, init) {
  try { return await fetch(url, { redirect: 'manual', ...init, signal: AbortSignal.timeout(15_000) }); }
  catch (e) { problems.push(`${url}: ${e.cause?.code || e.message}`); return null; }
}

// Staging means both: the site as a Cloudflare preview, and the app. While the hosted service isn't
// open yet, that app half is the free app's own Pages preview; once it opens, an app server.
if (!SITE) problems.push('no site preview yet: node scripts/deploy-staging.mjs --site (needs owner action O02)');
if (!APP) problems.push(OPEN.paid
  ? 'no staging app server yet: node scripts/deploy-staging.mjs --local-app, or --app <url> (O04)'
  : "no free app preview yet: node scripts/deploy-production.mjs --staging (W10-05)");

if (SITE) {
  const base = SITE.replace(/\/?$/, '/');
  const sitemap = await get(base + 'sitemap.xml');
  const pages = sitemap && sitemap.ok ? [...(await sitemap.text()).matchAll(/<loc>https:\/\/classroomstack\.com(\/[^<]*)<\/loc>/g)].map((m) => m[1]) : [];
  if (!pages.length) problems.push(`${base}sitemap.xml: no pages listed`);
  for (const p of pages) {
    const res = await get(new URL(p.slice(1), base).href);
    if (res && res.status !== 200) problems.push(`${p}: ${res.status}`);
  }
  const pricing = await get(base + 'pricing/');
  const text = pricing ? await pricing.text() : '';
  // the prices once the hosted service is open; before that (LAUNCH in apps/site/src/site.js), none
  const open = !text.includes('Tell me when it opens');
  for (const amount of [PLAN_BY_ID.pro.monthly, PLAN_BY_ID.pro.yearly]) {
    if (open !== text.includes(`$${amount}`)) problems.push(open ? `pricing: $${amount} isn't on the page` : `pricing: $${amount} is on the page, but Pro isn't open yet`);
  }
  const missing = await get(base + 'no-such-page/');
  if (missing && missing.status !== 404) problems.push(`a missing page answers ${missing.status}, not 404`);
  notes.push(`site ${base}: ${pages.length} pages`);
}

if (APP && !OPEN.paid) {
  // The free app's Pages preview (W10-05): the same smoke tests as the deploy script's for the free app.
  const base = APP.replace(/\/?$/, '/');
  const home = await get(base);
  const html = home ? await home.text() : '';
  if (home) {
    if (home.status !== 200 || !html.includes('<div id="app">')) problems.push(`the free app page answers ${home.status}${html.includes('<div id="app">') ? '' : ", and isn't the app's page"}`);
    for (const header of ['content-security-policy', 'x-content-type-options', 'referrer-policy']) if (!home.headers.get(header)) problems.push(`the free app has no ${header} header`);
    if (base.startsWith('https:') && !home.headers.get('strict-transport-security')) problems.push('no strict-transport-security header over HTTPS');
    if (/<meta name="classroomstack-server"/.test(html)) problems.push('the free app has a server mark, but a Pages preview serves no server');
  }
  for (const p of ['join/', 'sw.js', 'manifest.webmanifest']) {
    const res = await get(base + p);
    if (res && res.status !== 200) problems.push(`${p}: ${res.status}`);
  }
  notes.push(`app ${base}: the free app's preview${OPEN.code ? ' (code public)' : ''}`);
} else if (APP) {
  const base = APP.replace(/\/?$/, '/');
  const health = await get(base + 'health');
  const h = health && health.ok ? await health.json() : null;
  if (!h || !h.ok) problems.push(`${base}health: not ok`);
  const home = await get(base);
  if (home) {
    const html = await home.text();
    if (!/<meta name="classroomstack-server"/.test(html)) problems.push('the app page has no server mark (is it served by the Classroom Stack server?)');
    for (const header of ['content-security-policy', 'x-content-type-options', 'referrer-policy']) if (!home.headers.get(header)) problems.push(`the app page has no ${header} header`);
    if (base.startsWith('https:') && !home.headers.get('strict-transport-security')) problems.push('no strict-transport-security header over HTTPS');
  }
  const join = await get(base + 'join/');
  if (join && join.status !== 200) problems.push(`join page: ${join.status}`);
  const signin = await get(base + 'api/v1/auth/signin', { method: 'POST', headers: { 'content-type': 'application/json', origin: base.slice(0, -1) }, body: JSON.stringify({ email: 'nobody@staging.example', password: 'not the password at all' }) });
  if (signin && signin.status !== 401) problems.push(`signing in to no account answers ${signin.status}, not 401`);
  notes.push(`app ${base}: ${h ? `version ${h.version}, ${h.auth}, billing ${h.billing ? 'on' : 'off'}` : 'down'}`);
}

console.log(`check-staging: ${notes.join('; ') || 'nothing deployed'}`);
if (problems.length) {
  console.log(problems.map((p) => '  ✗ ' + p).join('\n'));
  console.log(`check-staging: FAIL (${problems.length})`);
  process.exit(1);
}
console.log('check-staging: PASS');
