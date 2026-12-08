# Contributing to Classroom Stack

Thank you for helping. Classroom Stack is for busy teachers, so every change should make a school day
easier, work on a school computer, and keep students' information safe.

## Set up

```sh
npm install
npm run dev            # the app at http://localhost:5173
npm run verify:quick   # lint, typecheck, unit tests and the provenance check: run before every commit
```

Turn on the pre-commit hook once: `git config core.hooksPath .githooks`. It runs the provenance check on
what you're committing.

## The rules

1. **Only original work.** Never copy code, art, text, sounds or data from other classroom tools
   (ClassroomScreen, TeacherStack, Toy Theater and the like). Ideas are fine; build your own version.
   Open-source material is welcome when its licence allows it: credit it in `THIRD_PARTY_NOTICES.md`.
   `npm run provenance` must pass, and the check is never weakened to make something pass.
2. **No embedded activities from other sites.** The Embed, Video and Link tools are for addresses the
   teacher chooses.
3. **Privacy first.** No analytics or third-party network calls from the app. Students never need
   accounts. Class lists, attendance and behaviour notes stay on the device unless the teacher turns on
   syncing for that class. Tests and screenshots use made-up names only.
4. **All storage goes through `packages/core`** (the repo API). Components never call IndexedDB or
   `fetch` for data directly.
5. **Canadian English and French.** Interface text goes through `t('area.key')` with the English in
   `apps/web/src/locales/en-CA.js` and the French in `apps/web/src/locales/fr-CA/`. Text that lives with
   data (tool names, settings choices, templates) uses `tx(english)`, with its French in
   `locales/fr-CA/phrases.js`. Spell it colour, centre, favourite, behaviour, grey. Counts use
   `{ one, other }`, and dates and numbers use `currentLocale()`.
6. **Free fonts only, and no font files in git.** The site (Inter Tight, Geist) and the app (Inter, Plus
   Jakarta Sans) use SIL Open Font License fonts from Fontsource packages, bundled at build time.

## Adding a tool

[Build a tool](docs/build-a-tool.md) walks through a whole example, and [the design principles](docs/design-principles.md) say what a tool has to do to be offered on the home page. In short:

1. Add it to `packages/catalog/src/tools.js` (name, icon, size, category, description, `status`).
2. Write `apps/web/src/components/widgets/<Name>Widget.vue`:
   - its root fills the widget (100% × 100%) and takes `props.widget`;
   - its state goes through `useWidgetState` (saved shortly after each change);
   - it uses pointer events, so it works with a mouse, a pen and touch;
   - it cleans up timers and sounds when it's removed.
3. Register it in `apps/web/src/widgets.js`, and add its English and French text.
4. Check it: `npm test`, `npm run shots -- overflow-en-CA overflow-fr-CA` (nothing spills out of the
   widget in either language), and the catalog's smoke test in `npm run e2e`.
5. To offer it on the home page, add its type to a group in `CLASSROOM_GROUPS` (`packages/catalog/src/index.js`).

## Tests and checks

| Command | What it checks |
|---|---|
| `npm test` | Unit tests in every workspace, including the French coverage test |
| `npm run e2e` | Playwright end-to-end tests, on a laptop and a touch screen |
| `npm run shots -- <view>` | Screenshots to `.shots/` for a visual check |
| `npm run provenance` | No captured third-party material |
| `node scripts/check-site.mjs` | The marketing site's links and claims |
| `npm run launch-check` | Every launch criterion |

Run one Playwright job at a time: two at once on a laptop cause timeouts that aren't real failures.

## Commits

Small commits, each with a message that says what changed and why. Keep `progress.md` current when a
backlog item moves. By contributing, you agree that your contribution is licensed under the project's
licence (to be chosen before the first public release).
