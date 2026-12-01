#!/usr/bin/env node
// D16: the docs are complete and still true. node scripts/check-docs.mjs
// - every doc a release needs exists, with the sections people look for;
// - every local link in them resolves;
// - every `npm run …` and admin command they mention exists;
// - every server setting is documented, and no doc names a setting the server doesn't have;
// - the release notes have a section for the version in package.json.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const problems = [];
const read = (p) => readFileSync(p, 'utf8');

// The docs, and headings each must have (matched case-insensitively, anywhere in a heading).
const DOCS = {
  'README.md': ['quick start', "what's where", 'docs', 'licence'],
  'CONTRIBUTING.md': ['set up', 'the rules', 'adding a tool', 'tests and checks'],
  'docs/self-host.md': ['what you need', 'start it', 'one teacher, or a whole school', 'student information', 'settings', 'passwords', 'backups', 'updates'],
  'docs/admin-runbook.md': ['deploy', 'settings', 'payments', 'email', 'backups', 'restore', 'updates', 'watching it', 'when something goes wrong', 'the app is down', 'suspected data breach'],
  'docs/privacy-pia.md': ["what's collected", 'who else is involved', 'security', 'retention and deletion', 'questions a pia usually asks'],
  'docs/architecture.md': ['the data model', 'the app', 'accounts and sync', 'the server', 'checks'],
  'docs/security-checklist.md': [],
  'docs/release-notes.md': [],
  'THIRD_PARTY_NOTICES.md': ['fonts', 'packages'],
};

const root = JSON.parse(read('package.json'));
const workspaceScripts = (ws) => {
  for (const dir of [ws, `apps/${ws}`, `packages/${ws}`]) if (existsSync(join(dir, 'package.json'))) return JSON.parse(read(join(dir, 'package.json'))).scripts || {};
  return null;
};
const adminSrc = read('server/src/admin.ts');
const adminCommands = new Set([...adminSrc.matchAll(/command === '([a-z-]+)'/g)].map((m) => m[1]));
const configSrc = read('server/src/config.ts');
const envBlock = configSrc.slice(configSrc.indexOf('const Env = z.object({'), configSrc.indexOf('});', configSrc.indexOf('const Env = z.object({')));
const SETTINGS = new Set([...envBlock.matchAll(/^\s{2}([A-Z][A-Z0-9_]+):/gm)].map((m) => m[1]));
// The compose files. The classroomstack service's environment is the server's settings, so every key
// set there must be a real one. Any other ${NAME} is read by Docker Compose itself (DOMAIN,
// CLASSROOMSTACK_VERSION) and counts as known; a setting passed through to the server doesn't, so a
// doc naming a setting the server dropped still fails.
const serverEnv = new Set();
const composeVars = new Set();
for (const f of ['docker-compose.yml', 'docker-compose.hosted.yml']) {
  let service = null, inEnv = false;
  for (const line of read(f).split('\n')) {
    for (const [, name] of line.matchAll(/\$\{([A-Z][A-Z0-9_]*)/g)) composeVars.add(name);
    if (/^\S/.test(line)) { service = null; inEnv = false; }
    else if (/^ {2}[\w-]+:\s*$/.test(line)) { service = line.trim().slice(0, -1); inEnv = false; }
    else if (/^ {4}\S/.test(line)) inEnv = /^ {4}environment:\s*$/.test(line);
    else if (inEnv && service === 'classroomstack') { const m = line.match(/^ {6}([A-Z][A-Z0-9_]*):/); if (m) serverEnv.add(m[1]); }
  }
}
if (!serverEnv.size) problems.push('docker-compose.yml: no environment found for the classroomstack service');
for (const name of serverEnv) if (!SETTINGS.has(name)) problems.push(`docker-compose: the classroomstack service sets ${name}, which isn't a server setting`);
const COMPOSE_ONLY = new Set([...composeVars].filter((n) => !serverEnv.has(n)));
const NOT_SETTINGS = new Set(['HTTPS', 'HTTP', 'SMTP', 'API', 'PIA', 'CSV', 'PDF', 'GST', 'HST', 'PST', 'CAD', 'DNS', 'SSH', 'SPF', 'DKIM', 'DMARC', 'JSON', 'OWASP', 'ASVS', 'PWA', 'URL', 'CSP', 'BC', 'CS', 'SVG', 'ID', 'OK', 'SQL', 'TS', 'DB', 'UTC', 'AGPL', 'MIT', 'ISC', 'OFL', 'BSD', 'CC', 'LTS', 'OIPC', 'PIPA', 'CIPO', 'USPTO', 'FIPPA', 'SHA', 'IP', 'ZIP', 'YAML', 'CDN', 'CI', 'MB', 'GB', 'KB', 'AM', 'PM', 'TODO', 'TBD', 'README', 'CLAUDE', 'NOTICE', 'LICENSE', 'NODE_ENV', 'O01', 'S10']);

// Not the server's either: the site's launch switch (apps/site/src/site.js), set for a site build, the
// Deploy action's Cloudflare secrets (scripts/deploy-production.mjs), and the backup scripts' settings
// (scripts/backup-offsite.sh, scripts/restore-drill.sh).
const SITE_BUILD = new Set(['LAUNCH', 'OPEN', 'CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'BUCKET', 'KEEP_DAYS', 'LOCAL_COPY', 'APP_DIR']);

for (const [file, headings] of Object.entries(DOCS)) {
  if (!existsSync(file)) { problems.push(`${file} is missing`); continue; }
  const md = read(file);
  const heads = [...md.matchAll(/^#{1,4}\s+(.+)$/gm)].map((m) => m[1].toLowerCase());
  for (const h of headings) if (!heads.some((x) => x.includes(h))) problems.push(`${file}: no "${h}" section`);
  if (/\b(TBD|FIXME|lorem ipsum)\b/i.test(md)) problems.push(`${file}: has a placeholder (TBD, FIXME or lorem ipsum)`);

  // Local links resolve (relative to the doc).
  for (const [, target] of md.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
    if (/^(https?:|mailto:)/.test(target)) continue;
    if (!existsSync(resolve(dirname(file), target))) problems.push(`${file}: link to ${target}, which doesn't exist`);
  }

  // Commands they tell people to run.
  for (const m of md.matchAll(/npm run ([\w:-]+)((?: -w [\w/-]+)?)/g)) {
    const script = m[1], ws = m[2] ? m[2].replace(' -w ', '') : '';
    const scripts = ws ? workspaceScripts(ws) : root.scripts;
    if (!scripts) problems.push(`${file}: npm run ${script} -w ${ws}: no such workspace`);
    else if (!scripts[script]) problems.push(`${file}: "npm run ${script}${ws ? ' -w ' + ws : ''}" isn't a script`);
  }
  for (const [, cmd] of md.matchAll(/admin\.ts ([a-z][a-z-]+)/g)) if (!adminCommands.has(cmd)) problems.push(`${file}: admin command "${cmd}" doesn't exist`);
  for (const [, script] of md.matchAll(/scripts\/([\w-]+\.mjs)/g)) if (!existsSync(join('scripts', script))) problems.push(`${file}: scripts/${script} doesn't exist`);

  // Settings named in tables or code: they must be real.
  if (/self-host|admin-runbook/.test(file)) {
    for (const [, name] of md.matchAll(/`([A-Z][A-Z0-9_]{2,})(?:=[^`]*)?`/g)) {
      if (!SETTINGS.has(name) && !COMPOSE_ONLY.has(name) && !NOT_SETTINGS.has(name) && !SITE_BUILD.has(name)) problems.push(`${file}: names a setting ${name} the server doesn't have`);
    }
  }
}

// Every server setting is documented somewhere a server's owner reads.
const opsDocs = ['docs/self-host.md', 'docs/admin-runbook.md'].filter(existsSync).map(read).join('\n');
for (const s of SETTINGS) if (!opsDocs.includes(s)) problems.push(`server setting ${s} isn't in docs/self-host.md or docs/admin-runbook.md`);

// The release notes cover this version.
const version = root.version || '0.0.0';
const major = version.startsWith('0.') ? '1.0' : version.split('.').slice(0, 2).join('.');
if (existsSync('docs/release-notes.md') && !new RegExp(`^##\\s+${major.replace('.', '\\.')}\\b`, 'm').test(read('docs/release-notes.md'))) problems.push(`docs/release-notes.md: no "## ${major}" section`);

console.log(`check-docs: ${Object.keys(DOCS).length} docs, ${SETTINGS.size} server settings, admin commands: ${[...adminCommands].join(', ')}`);
if (problems.length) {
  console.log(problems.map((p) => '  ✗ ' + p).join('\n'));
  console.log(`check-docs: FAIL (${problems.length})`);
  process.exit(1);
}
console.log('check-docs: PASS');
