# Classroom Stack: working rules

Start every session by reading `progress.md`. It holds the goal, the launch criteria, the backlog and the working loop. Continue the loop from "Next up", and keep `progress.md` current after every item.

## What this is
Classroom Stack is a classroom screen for busy teachers. It's one web app, used three ways:
- **Free:** in the browser, with no account; data lives in IndexedDB.
- **Pro:** hosted by the owner on a Canadian server, paid with Stripe.
- **Self-host:** an open-source Docker image of the same server.

Owner: Jeremy Sheeshka, a grade 4/5 teacher in Prince Rupert, BC. Domain: classroomstack.com.

## Layout
- `apps/web`: the Vue 3 + Vite app (plain JS `<script setup>`, which may import TS from packages).
- `apps/site`: the Astro marketing site.
- `packages/core`: data model (zod), the Store interface and drivers, the repo (domain operations), backup zip, legacy import (TypeScript).
- `packages/catalog`: metadata for every widget, tool and activity. It feeds the dock, the picker, the site catalog and the parity check.
- `packages/templates`: starter templates (JSON).
- `server`: Hono + SQLite + auth + Stripe + WebSocket polls (Pro and self-host).
- `scripts`: verify, provenance, launch-check, screenshots.
- `tools`: asset generators (e.g. `gen-artkit.py`).

## Hard rules
1. **No captured third-party material, ever.**
   - That means anything from ClassroomScreen (`webroot/`, `templates/`, `local-server.py`'s API names), Toy Theater, Code This Lab or TeacherStack (`~/Desktop/apps/teacherstack-offline`).
   - Build our own versions from scratch. Ideas are fine; code, art, text and data are not.
   - `npm run provenance` must pass. Never weaken it to make it pass.
2. **No iframes of other sites' activities.** The Embed, Video and Link widgets are for teacher-supplied URLs only.
3. **Free fonts only, and no font files in git.** Every font is under the SIL Open Font License and comes from a Fontsource npm package that the build bundles: Inter Tight (headings) and Geist (text) on the site, Inter and Plus Jakarta Sans in the app. No paid fonts: the owner's Parabolica and Helvetica Neue licences don't cover this project (owner, 2026-10-31), so the site moved to these look-alikes. A new font needs its OFL text beside the others (`apps/site/public/licenses/`, `apps/web/public/licenses/`) and a line in `scripts/notices.mjs`.
4. **All storage goes through `packages/core`.** Use the repo API, never fetch or IndexedDB directly from components.
5. **Widget contract:**
   - The root fills 100% × 100%, takes `props.widget`, and keeps state through `useWidgetState` (`patchWidgetData`).
   - Use pointer events (not mouse-only) and `px` units in styles.
   - Clean up timers and audio on unmount.
6. **Canadian spelling in user-facing text:** colour, centre, favourite, behaviour, grey. Code identifiers may use US spelling.
   - New interface text goes through `t('area.key')` (`apps/web/src/kit/i18n.js`), with the English in `apps/web/src/locales/en-CA.js` and the French in `apps/web/src/locales/fr-CA/` (`app.js`, `widgets.js`).
   - Text that lives with its data (catalog names and descriptions, settings labels and choices, starter templates) is shown with `tx(english)`. Its French goes in `locales/fr-CA/phrases.js`, keyed by the English.
   - Counts use `{ one, other }` forms in both languages; French counts 0 and 1 as singular. Dates, numbers and money use `currentLocale()` and `decimalMark()`, never a hard-coded `'en-CA'`.
   - `npm test` fails on a missing key or phrase, on French that lacks an English key or has a different shape, and on English typed straight into `aria-label`, `placeholder` or `title`.
   - `npm run shots -- overflow-en-CA overflow-fr-CA` fails if any tool's content spills out of its widget in either language.
7. **Privacy:**
   - No analytics or third-party network calls from the app.
   - Students never need accounts.
   - Class lists can stay on the device.
   - Test fixtures use made-up names only.
8. **Never without asking the owner:**
   - making the repo, site or app public;
   - spending money or creating accounts;
   - contacting anyone;
   - production deploys.

   Allowed without asking: pushing to the PRIVATE GitHub repo, private staging deploys (Cloudflare preview), local Docker staging, and installing directly applicable Claude skills after reviewing them.

## Commands
- `npm install`
- `npm run dev`: the web app.
- `npm run verify:quick`: lint, typecheck, unit tests and the provenance check (CI runs the same, then the builds and the end-to-end tests).
- `npm run verify`: everything, including builds.
- `npm run e2e`: Playwright with system Chromium at `/usr/bin/chromium`.
- `npm run launch-check`: launch criteria, PASS/FAIL. It also refreshes the status block in `progress.md`.
- `npm run shots -- <view>`: screenshots to `.shots/`. Look at them and fix what looks wrong.

## Where the files are
- `~/Desktop/projects/classroomstack/` (this folder) is the **only** working copy. Everything is built here.
- `~/Desktop/projects/classroomstack-archive/` holds the old, retired copies (reference only, never copied):
  - `classroom-stack/`: the old Vue app, Python server and captured material (the legacy importer's source).
  - `classroom-stack-astro/`: the old site.
  - `classroomstack-private/`: the retired licensed fonts (unused since 2026-10-31).
- `~/cs-sandbox/` is competitor recon material (ClassroomScreen/TeacherStack captures and notes), not a version of the app.
