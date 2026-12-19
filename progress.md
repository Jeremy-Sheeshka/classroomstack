# Classroom Stack: progress

This is the single source of truth for building Classroom Stack to launch. It's written so a brand-new session can pick up from here: read **Resume here**, then follow **The loop**.

## Current work · 17 December 2026

**An SEO pass on the site (asked for by the owner, 17 December).** Mostly `apps/site`; the app gained one change (`?lang=`, below), and `check-site`, `lighthouse-site` and `docs/build-a-tool.md` follow the moved page. The app's uncommitted teaching clock work from 13 December (`TeachingClockWidget.vue`, the two `widgets.js` locales, `e2e/toolbox.spec.mjs`) was left as it was.
- **Structured data (JSON-LD), new:** `Layout.astro` takes a `jsonLd` list and writes it as one `@graph`.
  - The home page has `WebSite` and `WebApplication` nodes. They say: free (CA$0), in a browser, English and French, AGPL, for teachers. There are no ratings or reviews, because none exist yet (O13).
  - Every tool page has a `BreadcrumbList` (Classroom Stack › Classroom tools › the tool).
- **Titles:**
  - Tool pages read "Teaching clock · Free online classroom tool · Classroom Stack". Six use the everyday name of the thing: Random number generator, Random name picker, Group maker, Station rotation timer, Dice roller and Map of Canada quiz.
  - The tools page is "Free online classroom tools".
  - Headings on the pages are unchanged.
- **Head tags:** `robots: max-image-preview:large`, `og:locale en_CA` and alt text for the share image.
- **Then, asked for by the owner the same day:**
  - **"What it does" on the ten most-searched tool pages:** timer, name picker, random number, teaching clock, base-ten blocks, fraction strips, number line, hundreds chart, Canadian money and the map of Canada.
    - Each is two or three sentences (`toolGuide` in `apps/site/src/toolCopy.js`), written only from what the tool shows today.
    - The source was the committed `locales/en-CA/widgets.js`, not the uncommitted teaching clock change.
  - **Lesson ideas moved to `/lesson-ideas/`**, to match its title.
    - `/compare/` answers with a 301 (`apps/site/public/_redirects`).
    - Updated to match: the nav, the footer, `check-site`, `lighthouse-site` and `docs/build-a-tool.md`.
  - **A French home page at `/fr/`**, the same sections as the English one.
    - The words live in `apps/site/src/i18n.js`. Components show their English with `tr(lang, english)`, and tool names come from the app's `fr-CA/phrases.js`. A French page with an English string that has no French fails the build.
    - Both home pages carry hreflang links (en-CA, fr-CA, x-default). The footer has Français / English.
    - Its links open the app with `?lang=fr-CA`.
    - `check-site` expects `lang="fr-CA"` under `/fr/` and checks "N outils" against the catalogue.
    - The English pages are unchanged apart from the footer link and the home page's hreflang tags (compared page by page with the build before).
  - **The app reads `?lang=fr-CA` / `?lang=en-CA` on any address** (`apps/web/src/data/prefs.js`), as solo mode already did, and keeps the choice in Settings.
    - Checked in a browser on the dev server with a fresh profile: French from `?tools&lang=fr-CA`, still French on the next visit, English again with `?lang=en-CA`, and no page errors.
- **Checks:** `check-site` PASS (72 pages) and `verify:quick` green. CI passed for `b092623` (verify, and e2e: 449 passed, 5 skipped).
- **Deployed 18 December at the owner's request ("publish it"):** `b092623`, staging then production. Both live checks passed (the site's 71 pages, the free app, the headers, the browser), and Lighthouse's lowest score was performance 95. The live site serves `/fr/`, `/lesson-ideas/` and the 301 from `/compare/`.
  - **From a fresh clone of GitHub's main**, not this folder: the teaching clock work from 13 December is still uncommitted here, and the deploy needs a clean main. The clone was deleted afterwards.
  - **A clone has no `.tmp/lighthouse-site.json`,** so `check-budgets` stops until `node scripts/lighthouse-site.mjs` has run there.
  - **The first measurement was 77,** taken while another job had the computer busy (load 13). The budget rightly stopped it, and the remeasure on a quiet computer (load 1.4) passed.
- **19 December, at the owner's request ("can you do this for me"):**
  - **O20 done:** www now redirects (see the table).
  - **Smoother French on `/fr/`** (`885520e`).
  - **An IndexNow key** (`apps/site/public/02797ea4bd28999436dc9741184ec53d.txt`). After the deploy, the 72 sitemap and old addresses went to IndexNow, which answered 202, so Bing and the other IndexNow engines know the site without an account.
  - **Deployed** from a fresh clone: CI passed, staging and production both PASS.
  - **Watch out, the home page's Lighthouse score is unreliable.** On the same build it was 74 on some runs and 95 on others, with the English home page byte-identical to `b092623`. The 74 runs come from the demo clip starting to download (`demos/science.mp4`, 1.1 MB) during the measurement, which puts Largest Contentful Paint at 8.6 s. On a phone-sized screen the clip frame sits right at the 45% IntersectionObserver threshold when the page loads, so font timing decides whether it plays.
    - A run like that fails `check-budgets` for nothing; measuring again passes.
    - Real visitors on slow phones can also see that late paint.
    - Suggested fix: start the clips only after `load` (or after the first scroll), so they never compete with the first paint.
- **Left for the owner:**
  - O21 below.
  - The French on `/fr/` has had a careful pass (19 December), but a French-speaking colleague's read is still welcome, along with `french-review.csv`.
  - The rest of the site (tool pages, lesson ideas, about) is English only. French tool pages could follow, from the same `i18n.js` and phrases.

## Current work · 9 December 2026

**W11 (the owner's list of 9 December)** is in the table further down. Done: the 23-tool set (the number grid in; Work symbols, Noise meter, Webcam and Hot potato out at the owner's request), the pen, video and websites in stacks, drop and paste, the new dock, Word guess, Grow a tree in 3D with Water the tree, the letter grid's rounds and class best, and the site (no Prince Rupert line, hero, three recorded demos). Next:
0. **Deployed 9 December, evening:** `a830bcb` (the number grid), `d3d236b` (the home page as a short pitch, every tool's picture retaken), `dea59a5` (the owner's spinning icon rings back), then `71c5acb` (the hero's pieces kept off the words on any window; Hot potato out, 23 tools). Both CI green, staging then production, each checked live. The course presentation is handed in (9 December).
1. **Deployed 9 December, about 2:30 pm:** `b13fd86` (the round `47a9ee4`, then the presenting buttons kept off videos and YouTube in the Website tool), both CI green. Staging passed, then production passed its live smoke test (the site's 35 pages, the free app, the headers, a browser). The live home page serves the four demo clips and has no Prince Rupert line, and the app serves the new tools' pictures. The owner approved deploys whenever CI is green for this round.
2. Done: the owner's slideshow (clips re-recorded, deck rebuilt, a 4:49 test build) and the site's four demo clips, the map quiz among them.

## Current work · 8 December 2026

The owner's direction for this round (8 December): usability first. Offer only tools a teacher reaches for partway through a lesson, with nothing to type in first (agendas and routines belong on the whiteboard). Add Grow a tree, an anonymous class finishing tracker. Keep it open source and modular, so others can build tools on it. Keep course submissions out of the app and the site. Push, deploy, and leave no runtime errors. The ETEC 534 course records that sat in `docs/etec534/` (reading reviews, presentation notes, evidence screenshots) now live with the owner's coursework, outside the repository; the sample handout the tests use moved to `docs/examples/two-gardens.pdf`.

- **Ten tools in three groups** (`CLASSROOM_GROUPS`, packages/catalog): Games (random-number, dice, letter-grid), Math (teaching-clock, number-line, fraction-strips, base-ten), Your class (timer, participation, grow-tree). The home page shows each one as a picture of itself (`apps/web/public/tools/*.webp`, from `npm run shots -- site-tools`, which also makes the site's).
- **Grow a tree** (`GrowTreeWidget.vue`, `kit/tree.js` with `tree.test.js`):
  - The tree is procedural, from a seeded random number generator, and every finisher adds something visible to it. It blossoms at 100%.
  - It has Tree, Field and Graph views. The class-facing view hides the teacher's controls.
  - A double tap counts once (1.2 s rest), and no names are stored.
  - The field draws a third of each tree's leaves, so a year of trees stays light.
- **The dock** shows names under the icons when they fit, and only icons when they don't (`crowded`, measured, which also covers longer French names).
- **Fixed:** `readableDay` read a plain day (YYYY-MM-DD) as UTC midnight, so Canada saw the day before (`kit/day.test.js`).
- **Site:**
  - The tools section shows the pictures in the app's three groups, instead of an icon grid.
  - A Grow a tree section (`GrowTree.astro`, with `public/grow-a-tree.webp` cropped from the demo).
  - The tools page description now covers ten tools.
- **Docs:**
  - `docs/build-a-tool.md` walks through adding a tool.
  - `docs/design-principles.md` covers the ETEC 534 readings behind what's offered: Watters, Latour, McLuhan's tetrad, de Castell et al., and media ecology.
  - README for the ten tools, and release notes.
- **impeccable detect:** no findings in apps/web after replacing the dock collapse button's one-sided border with a divider. On the site it flags the pinned fonts (owner's choice, 31 October) and the logo's click animation (advisory). Both are kept.
- **Tests:** the end-to-end suite now covers the ten tools: a grouped home page, Grow a tree, dock labels, phone width, and the tracker's Class list step. The a11y audit covers all ten on one screen, with a 90 s limit. Skipped, with their reasons: the setup list and My class (wave6), and the birthday note (wave6).
- **The ETEC 534 video kit** (`~/Desktop/ubc/etec-534/final-project`):
  - The demo was recorded again, showing the new home page and Grow a tree. `cut-clips.py` now reads its cut points from `events.json`.
  - Script and slides updated, and slide 6 is now "How it's built".
  - `HANDOFF.md` and `presentation-transcript.md` added for the owner.

**Status:** pushed and deployed. CI passed for `a69120b` (the checks and the full browser suite), and the owner deployed it on 8 December: Cloudflare Pages lists both production deployments from `a69120b` (site `77373e2f`, app `ec63f659`). Before the push, the `docs/etec534/` course folder was taken out of the nine commits from 2–3 December that had never been pushed, so it never reached the public repository; the owner has a copy with their coursework, and the local branch `backup/before-history-cleanup-2026-12-08` keeps the original commits.

**Live check after the deploy:** every page in the sitemap (19), the security headers, year-long caching of build files, the join page and offline files, and the app's tools page, stacks workspace and a tool on its own all pass. One problem is left, and it's a Cloudflare setting, not the code: Bot Fight Mode is on for classroomstack.com (O18). It adds Cloudflare's bot check to every page. The app's Content-Security-Policy blocks it, which logs an error on each page load, and on the site it runs and leaves a `cf_clearance` cookie. It also kept the deploy's wait for the new build from ever passing, because that compared the live page with the build. The deploy script now leaves the bot check out of that comparison, and its smoke test names the setting.

**After Bot Fight Mode was turned off (owner, 8 December):** the bot check was still on both addresses 25 minutes later, so another setting adds it too (JavaScript detections). Cloudflare's documentation says it never adds the script to a response marked `Cache-Control: no-transform`, so the `_headers` files now mark the pages that way (the site's `/`, `/:page/` and `/tools/:tool/`; the app's `/` and `/join/`), with Pages' usual caching for pages kept: `public, max-age=0, must-revalidate, no-transform`. Build files keep their year-long caching. The smoke test checks for it. Checked on the staging previews (both PASS, and the headers on every kind of page as intended); it reaches classroomstack.com with the next production deploy (O19).

**Quality pass (8 December, later):**
- **Browser tests here:**
  - The laptop suite passed: 377 passed and 8 skipped.
  - The touch suite: 375 passed and 10 skipped. Nine tests failed while a staging build replaced the app's files under them, and those nine passed when run again on their own.
- **Live:** every page in the site's sitemap, the ten tools on their own, the tools page, the stacks workspace and the join page open in a browser with no errors other than Cloudflare's bot check (O19).
- **All tools** now groups the ten tools the way the tools page does (Games, Math, Your class), not by the older catalogue categories.
- **Removed** the old site screenshots, which drew from Morning meeting and routines (neither is offered any more) for pictures no page used: `e2e-shots/site.shots.mjs`, `apps/site/public/shots/`, and the unused Intro and Moments components. `npm run shots` passes again.
- **`check-visual-review`** asks for the ten offered tools in both languages, as `check-catalog` does.
- **The ETEC 534 demo clips** were cut again without the browser's blank loading pages or the jumps the screenshots left in the recording. Their lengths are unchanged.

**The last deploys (8 December, afternoon):**
- **The owner deployed `0d142e0`.** The pages lost Cloudflare's bot check (no-transform worked).
- **An outage followed.** Browsers then got the app's `index.html` in place of `/assets/main-D69RHH8g.js`, so the app didn't start. The site was fine.
- **The cause:**
  - Without a `404.html`, Pages answers any missing file with a 200 copy of `index.html` (the single-page-app fallback).
  - Under `/assets/*`, the `_headers` file marks that answer immutable for a year.
  - During the switch, one such answer was cached for the new main script. Browsers, which send `Origin`, got it; curl got the good copy.
- **The fix, in two deploys run by Claude, CI passing before each:**
  - `aa426f8`: an app `404.html`, so a missing file answers 404 with `no-store`. The deploy now waits until the new main script answers as JavaScript, checking under a `?deploy-check=` query of its own. The smoke test checks that a year-long file is the file itself.
  - `4b15e30`: a reload once per tab on `vite:preloadError`. It also gives the main script a new name, so the cached copy goes unused.
- **Live now:** both deploys passed the live checks. A browser sweep found no errors on any page in the sitemap, the ten tools, the tools page, the workspace or the join page.
- **Owner action, optional:** purge Cloudflare's cache once (Caching → Configuration → Purge Everything) to clear the unused bad copy. Nothing depends on it.

**The site's home page (8 December, evening, asked for by the owner):**
- The owner preferred the 1.0 home page's look (the tools floating in around "Classroom Stack" as the page loads) and most of its wording, and wanted to keep the newer call to action, the simple nav and the tools page.
- **Back from 1.0:** the floating hero (the same positions, timings and fly-in; its styles had stayed in `global.css`), "Plan. Stack. Teach.", the intro ("the single screen your whole lesson runs on", now with today's tools and the elapsed-time lesson picture), "A stack of tools, not a pile of tabs." over the tool pictures, and the closing orbit band ("Start your classroom stack").
- **Kept from 8 December:** the nav, the hero's buttons (Open my stacks, Try the teaching clock), How a lesson comes together, What's different, Grow a tree and the tool pictures. The band's button reads Open classroom tools.
- **Changed so it stays true:** the floating tiles show the ten tools (their own app icons, drawn white) and a teacher's files (PDF, picture, document), with no Pro or School plans, Morning meeting or 135 tools. "Your day runs on" became "your lessons run on".
- **Checks:** `check-site` PASS (20 pages), `verify:quick` green, no console errors at 1440, 1024 and 390 px; with reduced motion everything shows in place.
- **Deployed by Claude at the owner's request** (`2c2a62f`, CI passing first): staging, then production; the live checks passed (19 site pages, the free app, the headers, the browser), Lighthouse 90/100/100/100. The app is unchanged since `4b15e30`.

**Three tools changed, a forest and a skill file (8 December, late evening, asked for by the owner):**
- **The participation tracker's done list** (the owner: numbered seats were hard to use, they'd rather have names in a list the students tap, "i always forget to write their names though when it gets busy"):
  - What it does: a list of first names, by day and by name ("Finished spelling"), that each student taps on the board. It's built on the old Daily tasks data (`taskChecks`), which still opens.
  - Where it shows: the done list is the one part of the tracker on the projected screen. Turns stay at the desk.
  - The code: `parts/DoneList.vue` and `parts/participationRoster.js`, shared by the desk and the board. Widget data version 2 picks the first view.
  - The default view: a class with names opens on the done list, and numbered seats open on turns. So S4 and S5 keep their budgets (S5 now uses the done list).
- **The letter grid's word list:** words typed in as the class calls them out are checked against the grid (neighbouring tiles, each tile once, Qu as two letters: `findOnGrid` in `kit/data/letterGrid.js`). They light up in turn and join the list beside the grid, which a new grid clears. The default size is now 680 × 500, which still fits beside a PDF.
- **Grow a tree's forest** (the owner's idea, "a place to see all the trees that have been grown"):
  - The Field view is now **Forest**: every tree in three dimensions, the current one in front, at the stage each reached, with its plant marker. Distant cedar and spruce and the coast mountains stand behind them.
  - The code: three.js 0.187 (MIT), loaded only with the forest, in `kit/forest3d.js`, with plain shapes in `kit/tree3d.js` (unit tests).
  - Without a graphics chip (software WebGL, as in headless CI), it shows the flat field. Software rendering draws about one picture a second.
  - The tree view draws the latest earlier trees faintly behind today's.
  - The board gets See our forest and Back to our tree buttons.
- **`skills/build-a-tool/SKILL.md` and `AGENTS.md`:** steps a teacher's own AI assistant can follow in their copy, to build a tool that fits, change one, bring in another teacher's tool or share theirs. The README and `docs/build-a-tool.md` point to them.
- **Words updated to match:** the README, the design principles, the catalogue descriptions (English and French), the home page's one-liners, and the site's Why, compare and Grow a tree sections.
- **Checks:** `verify:quick` green. The full laptop e2e suite ran before pushing, and the seven failures it found are fixed: tests that expected the turns view with names, and the letter grid's new size beside a PDF, so 680 × 500. The overflow shots pass in English and French, and the budgets pass: three.js is the largest chunk at 138 KB gzip, and the offline copy is 2.2 of 2.5 MB.
- **`f2b6670`:** only one done list is open at a time. The desk's closes while the tracker is presented, because two copies of the list each saved over the other's taps, and reading the data directly lost a tap in quick succession.
- **Deployed by Claude at the owner's request** ("deploy when green"; `f2b6670`, CI passing first): staging, then production. The live checks passed: 19 site pages, the free app, the headers and the browser. A live browser check of the new word list, done list and 3D forest found no errors.

## W11 · A fuller, still uncluttered toolset (9 December 2026, the owner's list)

**The owner's direction:**
- More tools a teacher would genuinely reach for during a lesson (group games such as hangman, the poster maker and certificates), without clutter, and nothing that asks for an agenda, a bus schedule or a lunch menu first.
- Universal tools on the dock, such as drawing over the board.
- Stacks that put a video, a worksheet and a tool together, for example a phases-of-matter video beside a notes sheet you draw on.
- Grow a tree in 3D, gradual, with a longer cooldown and "Water the tree".
- The letter grid with a timer the teacher can set and the class's best.
- The website: no "made by a teacher in Prince Rupert", demos of the new stacks, and the hero's tools to match.
- Deploy whenever CI is green.

**Decisions (owner, 9 December):**
- The slideshow's example lesson becomes the science stack.
- Copyrighted material only in the owner's own slideshow, credited: a Bill Nye video and their Super Simple Sheets matter notes (the licence allows a credited reference with a link to the store).
- The public website uses openly licensed video and a sheet we write.

| # | Item | Done when | Status |
|---|---|---|---|
| W11-01 | Deploy the swipe and the tree-only board (`5ce9740`) | live checks pass | DONE |
| W11-02 | Re-audit all 137 tools against the owner's criteria; choose the ones to offer again | the list and its reasons are here | DONE |
| W11-03 | Dock: the board's own tools first (Add resource, Draw, Text), then the teacher's pins or else their most-used tools lately (filled out with six starters), then All tools by group | e2e and a look at 1366 and 1920 | DONE (9 Dec) |
| W11-04 | Drawing over the board, editing or presenting: pen, highlighter, eraser, five colours, Undo (Ctrl+Z), Clear. Ink on a PDF page saves with the PDF, page by page, and moves and zooms with it; the rest stays on the screen while the stack is open and shows on the projector | e2e | DONE (9 Dec), e2e to add |
| W11-05 | Video in a stack: a YouTube link (privacy-enhanced embed) or a file, beside a PDF. Add resource takes a pasted link: a YouTube or Vimeo link plays as a video, and any other website shows inside the screen (the Website tool, at the owner's request) | e2e | DONE (9 Dec), e2e to add |
| W11-06 | Bring back the chosen tools (now 26 with Website), each with a quality pass at board size in English and French: Word guess opens ready with a themed word and its clue, a secret word typed out of sight, and a new snowman; pictures for the home page and site, with the webcam showing a document camera on our own handout | overflow shots, a11y, e2e | DONE (9 Dec) |
| W11-07 | Grow a tree: the Tree view in 3D (the class's tree close up, earlier trees behind, the camera easing back as it grows); each watering rains on it and it grows over about four seconds; the button rests six seconds; Water the tree. The flat drawing (no graphics chip) grows gradually too | unit and e2e; 2D without a graphics chip | DONE (9 Dec), looked at in the recorded clip |
| W11-08 | Letter grid: a round of one to five minutes; at time's up the count, and the class best kept for each length of round (a new best is celebrated) | unit and e2e | DONE (9 Dec) |
| W11-09 | Site: the Prince Rupert line gone (footer, About; Terms says British Columbia), the hero floats only offered tools with their own icons, four demo clips in place of the bus-stop picture (science stack, word game, watering the tree, map quiz), Grow a tree copy updated, a lesson example for every tool on Choosing a tool, the tools page grouped | check-site, a look | DONE (9 Dec) |
| W11-10 | The owner's slideshow: slide 6 is the science stack (Super Simple Sheets p37 from the USB beside Bill Nye's official clip on heat, played and filled in with the pen); slide 7's letter grid runs to time's up and a class best; references and narration updated | test build about 5:00 | DONE (9 Dec): clips re-recorded, deck rebuilt, test build 4:49 |
| W11-11 | Review rounds: CI, deploy, the live check, and another look at each part | all green | DONE for this round (9 Dec): local e2e 391/391, CI green twice, deployed and checked live |
| W11-12 | The owner's afternoon list: Work symbols, Noise meter and Webcam out again (they won't use them); a new **Number grid** (the letter grid's game with numbers: choose a number to make, swipe neighbouring numbers that add, subtract, multiply or divide to it, each equation once; rounds and a class best); the site, README and GitHub description realigned (24 tools); the slideshow: slide 3 takes a timer from All tools (not fraction strips), slide 5 shows the poster maker (not the timer), slide 6 asks "How does heat change matter?" | unit (numberGrid.test.js), e2e, overflow, site check, a re-recorded slideshow | DONE (9 Dec): `a830bcb`, CI green, staging then production, checked live |
| W11-13 | The owner's evening list for the website, "the marketing elevator pitch for the free app": simple but marketable, nothing distracting. One way in ("Open my stacks"; no "Try the teaching clock" or "Open classroom tools"); the Grow a tree section off the home page (the tool stays in the app); one demo clip at a time with four to choose from; all 24 tools as pictures with names only (4 × 6), every picture retaken from the app as it is, closer up, Grow a tree in 3D and something in Video, Website and Poster maker; four short facts; a closing board with the app's own icons and names in two even rings (`CTA.astro`, from the catalogue). The share picture (og.png) still said 135 tools: remade | check-site, the pages looked at (wide and phone), CI, deploy, the live check | DONE (9 Dec): `d3d236b`, CI green, staging then production, checked live (24 pictures, 24 icons, the two buttons, the new share picture) |
| W11-14 | The owner's spinning icon rings at the foot of the home page, back as they were (they'd rather their animation be modified than redone): same four rings, speeds, colours and depth, with the app's own icons, spaced evenly so none sits on another, the near three rings sharper, and room above so they don't pass over the words | watched turning at 1440, 1920, 1024 and on a phone: no icon over the heading or the words above | DONE (9 Dec): `dea59a5`, CI green, staging then production, the rings watched turning on the live site |
| W11-15 | The owner's evening asks. The hero's flying-in pieces never under the words, on any window: in their own window (Firefox, about 1268 × 585) they had covered the menu and the paragraph. A script in `Hero.astro` fits the 1.0 drawing to the window, moves a piece that lands on words (or on another piece) to the nearest clear spot or leaves it out, and turns a fly-in that would cross words. Hot potato out ("i will never use this"): 23 tools, still opens from older stacks. The rings' room above is sized from the rings, so they stay clear of the words on a short, wide window | flying in and landed, Firefox and Chromium at 16 window shapes; the rings at 19; e2e toolbox, a11y and both Hot potato tests | DONE (9 Dec): `71c5acb`, CI green, staging then production, checked live in Firefox. The four tools removed that day kept answering at classroomstack.com (Cloudflare keeps an earlier deploy's files for about a day, served with noindex); `_redirects` now sends their pages to /tools/ |
| W11-16 | The owner's ask: install ponytail (DietrichGebert/ponytail) and use it to make the app better without breaking anything. The six ponytail skills went into ~/.claude/skills (not the plugin's always-on hooks or cost band). `/ponytail-audit` of the repo found three, each now fixed with a test that failed first: restoring a backup kept the copy saved more often, not the one changed last (`backup.ts`, now `updatedAt`, as sync does); live polls, tickets and clouds took any number of made-up devices into server memory (`rooms.ts`, now 1,000, as quizzes have 60); the clock's hour hand dragged past 12 didn't turn morning into afternoon (`TeachingClockWidget.vue`, now through `moveBy`) | the three new tests red then green; verify:quick; the full e2e suite | DONE (9 Dec): `e405ff4`, the full e2e suite (392 passed), CI green, staging then production |
| W11-17 | The owner's yes to a lean pass (`/ponytail-audit`): deleted what nothing reaches. The old My class area (ClassView, the classroom tabs, TodayPanel, GetReady, ProgressView, TipLine, data/routines.js, routineIdeas, starterTemplates.js; core/routines.ts down to parseClock and periodTimes, which the Agenda uses), its tips and getReady text in both languages, and two skip-forever tests for it. On the site: the 110 pictures of tools no longer offered, the noise meter's picture script, FAQ.astro, Products.astro, public/widgets and widgets-new, and 171 lines of styles no page uses. Kept after checking: locales/sheet.js (`npm run french-review` loads it by path) and the skipped server.spec test (its TODO is the browser half of the student-information promise). The owner decides on the 119 older tools, live rooms and the competitor check; they have a private page of every tool to look over (https://claude.ai/artifact/E5rDB84PcdkuUtjEawzcL6, also ~/Desktop/classroom-stack-tool-list) | all 33 site pages pixel-identical before and after at two sizes; verify:quick, check-site, check-docs; the full e2e suite | DONE (10 Dec): `72dc74a`, the full e2e suite (392 passed), CI green, staging then production, checked live |
| W12-01 | The owner's picks (10 Dec), from their review of every tool (the private tool-list page): bring back 37 older tools and offer them in groups: stations, lock, learning-goals (not checklist: the owner chose one of the two), flip-tiles, problem-generator, money, calculator, coordinate-grid, fraction-circles, geoboard, graph-maker, number-bonds ("how many ways can you make 20"), protractor, pattern-blocks, ruler, venn, word-builder, dots-boxes, connect-four, sudoku, quiz-board, tic-tac-toe, cover, draw (named "Drawing pad", so it isn't confused with the dock's Draw pen), link, sticky-notes, sticker, step-by-step, bubble-letters, piano, metronome, note-reading, pixel-art, rhythm-builder, tuner, xylophone, background (it already takes a picture; a picture beside tools is Add resource). New groups: Shapes and measuring, Words, Music and art. Each needs its toolbox line in English and French | home page shows every group; toolbox, a11y and catalog e2e | DONE (10 Dec): 61 tools in 10 groups (Your class, Games, Math, Shapes and measuring, Words, Show, Music and art, Maps, Make and print, On a stack); each toolbox line and group name in both languages; Draw renamed Drawing pad. The On a stack group (`onStack: true`) opens with ?add= on the home page, the site and the dock's groups; check-site accepts that |
| W12-02 | Lock screen: freezes the whole board (no touch, click or key does anything, editing or presenting) until the teacher holds the lock for 3 seconds (owner's choice); a tap shows how to unlock | e2e: a tap on a tool does nothing while locked; holding 3 s unlocks | DONE (10 Dec): LockWidget: a tap locks, a 3-second hold unlocks (pointer or Enter/Space), a bar fills while held; StackView makes the other tools inert and a tap on the cover points to the lock; ui.boardLocked makes the rail, sub-nav, brand toggle and overlays inert and stops App's shortcuts. e2e: taps on a timer and the rail do nothing; a quick tap stays locked; holding unlocks |
| W12-03 | Problem generator: a board of different problems (default 25, numbered) at the chosen operation and level, so each student takes one or two; answers hidden until shown; a new set | unit: all different, right answers; e2e | DONE (10 Dec): kit/data/problems.js (makeProblem, makeSet: 3 + 4 and 4 + 3 count as one) with a unit test; the set picks its columns for the biggest numbers; 10–50 problems, saved; e2e: 25 different, answers hidden then right, 30 kept after a reload |
| W12-04 | Math Champion as a Classroom Stack tool (the owner's blog game, jeremysheeshka public/games/math-champion.html, rebuilt as a widget; owner's choice): 2 or 3 players, difficulty, timer, streak to win, topics (addition, subtraction, repeated addition, 2x/5x/10x, odd and even); first right tap wins the round and stays, a streak makes the champion. English and French, offline, its own picture | unit for the questions; e2e for a round | DONE (10 Dec): MathChampionWidget + kit/data/mathChampion.js (the game's own ranges and near-miss answers) with a unit test; setup, countdown, a zone per player, freeze and shuffle on a wrong tap, champion and streak pips, Stay/Switch and Ready, milestones, pause, the end and its stats; a Trophy icon; e2e for a round |
| W12-05 | Pictures of every newly offered tool (app and site), looked at | shots, checked by eye | DONE (10 Dec): the 38 pictures (site and app) from `npm run shots -- site-tools`, with set-up steps for the 16 that opened empty; each looked at |
| W12-06 | Site: "Meet the stack" shows a dozen tools and links to the Tools page with all of them (owner's choice); Choosing a tool has a use for each new tool; the rings and the hero hold 61 tools; README, release notes, counts | check-site; pages looked at in Firefox at the owner's size | DONE (10 Dec): Meet the stack shows a dozen (FEATURED in site.js) and See all 61 tools; Choosing a tool has a use for each of the 38; the orbit's outer ring holds 10 (no overlaps at 1268×585 or 1920×1080); tool pages for On a stack tools say Open it on a new stack; README and release notes; check-site 71 pages PASS |
| W12-07 | Full checks, CI, staging, production, live check | all green | DONE (10 Dec): the full e2e suite (434 passed); `ea063ff` and `22814a6`, CI green on both; staging PASS, then production PASS on the owner's OK (the site's 70 pages, the free app, the headers, the browser). Checked live: the site says 61 tools, and every tool opens on app.classroomstack.com in English and French with no page errors (122 of 122). The offline copy came to 2,609 KB as downloaded, over its 2.5 MB budget: the 38 new home-page pictures (250 KB, pictures don't compress); nothing else in it is spare (the PDF reader and its fonts, the 3D forest, French), and re-encoding saved only 48 KB at lower quality, so the budget is 2.75 MB now |
| W13-01 | The owner's ask (10 Dec, evening): the letter grid shows how many answers are left, "so that students know their progress through the game" | unit (the lists, the counting, the planted words in the lists); e2e: the count goes down for listed words and not for others, "Every word found!" | DONE (10 Dec): `kit/data/letterGridWords/en.js` (6,957 words) and `fr.js` (4,969), our own lists of everyday words a grade 2–6 class knows with their usual forms, built from base words, verbs and adjectives written for this tool; each form checked against a spelling dictionary (en_CA hunspell for English, the MIT `an-array-of-french-words` list for French, accents aside), neither shipped. `wordsOnGrid` finds them on a board; a typical board holds about 45 English or 26 French. A word on the grid but not on the list stays on the class's list (dashed edge, a note) and the count stays. The lists load with the tool (18 KB and 13 KB as downloaded) |
| W13-02 | The same for the number grid: how many ways are left | unit; e2e: the count goes down with each way | DONE (10 Dec): ways with two or three numbers (`allWays(…, 3)`; longer ways stay on the list uncounted: hundreds of them). `wayOf` now counts a way's leading added or multiplied numbers once in either order (9 + 4 − 3 and 4 + 9 − 3), which took 10–25% off the counts |
| W13-03 | The owner's ask: the number grid "needs to have more than just make ten … not just be stuck at making ten" | unit: every number to make deals a grid with at least 6 ways; e2e: make 100 deals numbers of 10 or more | DONE (10 Dec): the number to make already had a list (14 numbers), but its arrow was hidden, so it looked stuck on 10. Now it shows an arrow, and the list is every number from 5 to 30, then 32 to 100 (46 in all); for a number over 20 the deal adds the tens below half of it and its factors from 10 to half of it (`numberPool`), so make 100 has about 9 to 18 ways with two or three numbers instead of 1 |
| W13-04 | The owner's ask: the site's science demo shows the lesson from their course presentation (Bill Nye's clip on heat beside their worksheet) instead of our heating-matter animation | check-site; the home page looked at | DONE (10 Dec): the presentation's slide 6 clip from the moment it's presented (22.8 s), its poster, the credit line under the clips, THIRD_PARTY_NOTICES.md (`scripts/notices.mjs`), and `site-demos` records our own science clip only when asked by name. See the Decisions log (10 Dec) |
| W13-05 | The owner's report (10 Dec): "some of the apps didn't appear when I clicked on them on the website" | every tool's Open it button on the live site opens it (a fresh browser); a link to a tool the saved copy lacks opens the new version | DONE (11 Dec): all 61 opened from the live site's buttons in a fresh browser, so it was the saved copy: the app waits for the teacher's Update before a new version (never mid-lesson), and the copy saved before 10 Dec didn't have the 38 tools (?add=lock did nothing, ?solo= said the tool was missing). Now a link to a tool this copy doesn't have takes the new version at once, at that link (`pwa.js`, `main.js`; only in the page's first half minute, then it's the usual toast), checked with a real update: one reload into the new version, none for a known tool. And a tool from a link, alone on its new stack, sits in the middle of the board (`App.vue`; e2e: the lock is centred) |
| W13-06 | The owner's ask: the closing rings' icons "need to be updated to represent what the tools actually are … don't change the animation, the float in or the rotating float" | no two tools share an icon; the hero's markup the same as the live site's; check-site | DONE (11 Dec): 22 tools shared one of 12 icons (six had the "Math" icon): 21 new glyphs in `icons.js` (Target, Letter Tiles, Sudoku, Tic Tac Toe, Connect Four, Dots and Boxes, Coordinate Grid, Fraction Circle, Problem Set, Calculator, Ruler, Protractor, Number Bond, Geoboard, Pattern Blocks, Pixel Art, Piano, Xylophone, Staff, Metronome, Sticky Note), measured into `iconBoxes.js` (only the new ones added), plus Flip tiles → Flash Cards and Drawing pad → Draw. The hero's 19 tiles and 4 cards keep their icons. The rings took colours by position; each tool now has one colour (`TOOL_TINT` in site.js: the hero's own for its tools and cards, no two alike side by side in a ring), and check-site compares them with Hero.astro. The rings' angles, sizes and spin are unchanged, and the built hero is byte for byte the live one |
| W13-07 | Checks, CI, staging, production, live check | all green | DONE (11 Dec): `a1cd71e`, CI green; staging PASS, then production PASS on the owner's OK. Checked live: the hero as before, the credit under the clips, the rings' 36 tools with their own icons, See all 61 tools, and every tool opens on app.classroomstack.com in English and French (122 of 122), with the grid games' counts in both languages |
| W13-08 | The owner's asks (11 Dec): the site's and GitHub's wording "more minimal and less AI generated feeling … much of it is good though"; and "the app does not work on iPads, it is supposed to be just for the teacher's computer/smart board" | the pages read through; check-site, check-docs; the live pages | DONE (12 Dec): `86acd33`: the home page's opening lines, Some of the tools (was Meet the stack), About in plain sentences, the self-host guide's labels, the README's status line and labels, and the repo's description on GitHub. `faa069b`: About says it's made for the teacher's computer and the smartboard (no iPads), and the README's Run it yourself line has no students' devices. CI green on both; staging PASS, then production PASS on the owner's OK (12 Dec; nothing in the app changed). Checked live: the new wording on the home page, About and the self-host guide, and no iPad anywhere on the site. Two docs left for the owner: see Known issues |

**W11-02 audit (9 December).** I looked at each candidate on a board, and kept to the review sheet's test: a teacher opens it halfway through a lesson and uses it with what's already on the desks, with nothing to type in first. The owner has since asked for hangman, group games, the poster maker and the certificates. The offered set grows from 10 to 25, in six groups:
- **Show:** Text, Video (a YouTube or Vimeo link, or a file) and Webcam (a document camera for the sheet on your desk). These are the review's "part of a tool" items. The pen that draws over the board is on the dock.
- **Your class:** Timer, Name picker, Groups, Done list (participation), Grow a tree, Work symbols and Noise meter. These are the most-used classroom-screen tools, and they work from the class list or need nothing at all.
- **Games:** Random number (bingo), Dice, Letter grid, Word guess (hangman, at the owner's request), Scoreboard (team games) and Hot potato. Each works straight away.
- **Math:** Teaching clock, Number line, Fraction strips, Base-ten blocks and the Hundreds chart.
- **Maps:** Map of Canada and World map, for a geography stack (map, video, worksheet).
- **Make and print:** Poster maker and Certificates, the owner's prep tools.

Left out again:
- Would you rather, Memory match, Four corners, Canadian money, QR code, Draw (the board pen covers it) and Stopwatch. They come next if a lesson needs them.
- Anything that needs a schedule, list or question bank typed in first.


## Current work · 7 December 2026

The ETEC 534 video is ready to record (studio at `~/Desktop/ubc/etec-534/final-project/video`, port 8534; its three demo clips were recorded from this working tree by `video/demo-tools/record-demo.cjs`). Changes made for it, each tested in a browser:

- **Add it to a stack** brings a tool as the teacher left it: the clock's time and hidden answer, the letters on the grid, the numbers already called (`data/carry.js`, one hand-off through the tab's session storage). The participation tracker starts fresh, so its records stay with their class list.
- **A stack's name is edited where it sits** (click it, or Stack options → Rename stack), instead of a browser prompt.
- **Default screen names follow their position** when a screen moves ("Screen 1", "Écran 2"…), like slide numbers; names a teacher chose stay (`packages/core` screens.move).
- **Fixed: a seat count typed into the participation tracker could be lost** when a save landed mid-typing (the Seats box now uses `v-keep-typing`, like Random number's range).
- **The site's home page** adds "How a lesson comes together" (three steps) and "What's different" (`apps/site/src/components/Why.astro`), with a new picture of the lesson; positioning notes are in `.agents/product-marketing.md` for the owner to review.
- **Tests brought up to date** with the four-tool review: the busy-teacher scenarios S1–S8 were rewritten (table below), and the library, legacy-import, quick-wins and board tests reach the tools the review hid through Saved tools, as existing teachers would.

**Tests retired with the review (skipped with their reason, not deleted):** the French starter inquiry (`inquiry.spec`), a starter template in French (`french.spec`), a template with lists in its data (`state.spec`, covered by `templates-all.spec`) and the Class quiz opened on its own (`quizgame.spec`). **To do:** `server.spec`'s "student information stays on the computer until the teacher syncs that class" was skipped because My class left the navigation; that privacy promise needs a new test through the participation tracker's class lists. The starters left the app on 5 December and only the four tools open on their own. If starter lessons come back, unskip them. The classroom-network test (`network.spec`) now checks that another device opens the app at the network address, in place of the live poll.

**Waiting on the owner:** commit these changes; push to the public GitHub repo (it and classroomstack.com still have the 1 December release, which says "135 free tools" and "the classroom screen your day runs on"); deploy the site and app.

## 5 December 2026

The home screen opens four standalone tools from the owner's classroom tool review (a spreadsheet kept outside git). Bingo defaults to a 1–100 round and shows every call. The teaching clock has linked hands, the letter grid opens ready for paper play, and participation supports numbered seats or a saved class list. Existing stacks and their original widgets are accessible through **Saved stacks**. The public tool directory uses the same four-tool catalogue.

## 3 December 2026

The proposal and instructor feedback now set the hand-in scope. A teacher can build, present and reopen one two-screen lesson with a personal file and timer. The five-minute rehearsal and current decisions use this workflow. A real-board teacher trial is the first post-course question.

Earlier in the day, four course-informed changes reached the app. The participation roster stays on the teacher’s desk during projection. New bridge lessons invite different results. Downloaded tallies explain missing marks. Class quiz offers teacher-paced discussion and explicit timed competition. The next product proposal is an offline, spoken route through the same quiz questions. Editable five-minute talk · Decision record and next options

## 2 December 2026

The subsequent course reading review follows one participation mark from the teacher’s device to the projected board and the CSV. Four design proposals are ready for the author’s consideration. Reading review · Proposals

Teachers can now retrace a lesson and its Library search with browser Back and Forward. The course log records the two-lesson rehearsal and the decision to keep presentation under teacher control. Navigation decision

The working product is free and open source. The current classroom decisions, software checks and remaining evidence are in the ETEC 534 log. The project evidence pack links the screenshots, readings, rubric notes and presentation outline. The pre-course code is preserved at commit `315ce0fdd070` and in the independent sibling directory `classroomstack-before-edtechdev`.

## Historical project journal through 1 December 2026

The entries below record earlier design and launch decisions for provenance. Use the entries above and the current self-host guide for today’s work.

### Earlier resume instructions
1. `cd ~/Desktop/projects/classroomstack && git pull && npm install`.
2. Read **Now**, then the first `DOING` or `TODO` item in **Backlog** whose dependencies are `DONE`.
3. Run `npm run verify:quick` to confirm the tree is green before starting.
4. Work the loop. Update this file after every item.

## Now
- **2026-12-01: the open-source class launch (ETEC 534), the owner's plan.** Public repo + live free app/site by Fri Dec 4; the paid SaaS waits until after the course. Done tonight: W10-05 (`check-staging` takes the free app's Pages preview while `LAUNCH.paid` is off; `deploy-production.mjs --staging` writes `staging.json`), `LAUNCH.code` is on (footer GitHub link, self-host guide open; contact is GitHub Issues, About/Privacy/Terms marked as drafts), version 1.0.0, and O14 — the public repo `Jeremy-Sheeshka/classroomstack` at tag v1.0.0, published from a fresh history (the P1 known issue is closed). This clone: `origin` = public repo, `archive` = the old private repo (full history on `private-main`). **Waiting on the owner:** `npx wrangler login` (the Cloudflare token expired) — then `deploy-production.mjs --staging`, and `--production --confirm=classroomstack.com` for the live addresses. W10-08 (the screenshot retake) still waits on a quiet moment for memory.
- **2026-10-31: the owner's answers (Decisions log), launching free-only first.** Done: the licence (O01, AGPL-3.0-only), free fonts on the site (O10 no longer needed), Cloudflare (O02; O05 was already done). Claude's own pass over the French (O15): 245 fixes, listed with their reasons in `docs/french-review-2026-10-31.csv` for the owner to look through. Also fixed: attendance marked on a weekend day was missing from the month and its CSV (CI found it on a Sunday). **Not done:** the screenshots for the visual review (W10-08), stopped for low memory. **Waiting on the owner:** O16 (hello@ and the About page), O08, O09, O13, the go for private previews (D18) and the free launch; prices (O12) and the hosted service come later.
- **Phase:** W5 + W6 (approved by the owner on 2026-10-26: "carry forth and continue working on the plan … make this a professional SaaS that is completed"). The app, server, billing and site are built; W5 gets the owner's classroom and course demo ready, W6 adds the owner's own ideas (their note "ideas for project", 2026-10-26) and the best ideas from Lesson Launchpad, the third competitor.
- **Current item (2026-10-27):** done since the last stop: W6-15, W6-16, W6-17 (the Class quiz), W6-18, W6-20, W5-01, W5-02, W5-03, W5-05, W5-06, W5-08, W5-10, W5-14, W6-21. **Next:** everything that doesn't need the owner is done. Waiting on the owner: O02 (Cloudflare, for staging and the deploy), O05 (DNS), O15 (the French review sheet), O16 (contact address, About page), O12 (prices), O01 and O14 (licence, going public), O03, O04, O06, O07 and O17 (the hosted service), W5-11 (an uptime service), W5-12 (Stripe test mode), W5-15 (a design for sharing templates).
- **Before 2026-10-26 (2026-10-16, evening):** W4 is done (W4-01 → W4-10), and everything that doesn't need the owner is done again. The launch check passes 18/20; the two left are D18 (the site preview needs O02) and D19 (the history P1, fixed by publishing from a fresh history at O14).
  - **Done that evening (W4, the strengtheners the owner chose):**
    - **Your old work comes over** (W4-01, W4-02): stacks, screens, files, wallpapers, saved widgets and class lists from the old app, from its backup zip or its data folder.
    - **Today on the home screen, quick wins, 53 templates in English and French** (W4-03 → W4-05).
    - **District-ready** (W4-06 → W4-08): sign in with Google (no Microsoft, by the owner's choice); Settings → This server for whoever runs it; a published image for Intel and ARM (a Raspberry Pi works).
    - **One tool on its own, and a page for every tool on the site** (W4-09).
    - **Fixed on the way:** CI (it had been cancelled at its time limit on every push since W4-01; now checks first, then e2e, green on every push since); changes made close together could overwrite each other (settings, widget data, attendance, planner: a compare-and-set now); solo mode's buttons covered tools' own controls; the offline copy was over budget.
    - **Checks:** unit tests; e2e on laptop and touch (474) and Firefox (239, 2 skipped by design); the visual review (logged); the site (105 pages); the launch check.
  - **Still open, all waiting on the owner:**
    - D18 staging needs O02 (Cloudflare) for the site preview; `--local-app` covers the app server.
    - The P1 history issue is fixed by the go-public procedure at O14 (docs/admin-runbook.md, Going public: rename this repo first and re-point the remotes, then the public repo publishes the image).
    - Google sign-in on the hosted service needs O07 (its OAuth client).
    - M09 waitlist needs O02.
  - **French:** a French-speaking colleague still needs to review the translation (owner action O15).
- **Launch check:** see the table under **Definition of done**. `npm run launch-check` refreshes it; it takes about an hour on the T460 (the full e2e suite on two projects, the Docker drill and Lighthouse). `-- --only D10,D16` checks just those, without refreshing the table.
- **Catalog** (`node scripts/check-catalog.mjs`, 2026-12-08): 10/10 offered tools stable, and their smoke test passes.
- **Parity** (`node scripts/check-parity.mjs --list`, 2026-12-08): 236/236 competitor features (ClassroomScreen, TeacherStack, Lesson Launchpad, Gynzy and TeacherScreen) covered by stable work.
- **Partly done:**
  - K06: `useWidgetState` saves after 120 ms, flushes when the page hides, copies with `plain()`, ignores saved values of the wrong kind (`kit/conform.js`), and brings older saved data up to date with versioned migrations (W5-14).
- **Next up (2026-12-08, late evening):** nothing that doesn't need the owner. The live site and app run `f2b6670`, with no errors in the browser. The owner records the course presentation (the kit's `HANDOFF.md`, outside the repo). After the course: a pilot with colleagues (O13), the French review (O15), O16, and the hosted service (O03, O04, O06, O07, O17).
- **Blocked on owner:** none yet (see **Owner actions**).
- **Gotchas for a fresh session:**
  - Build the web app with `npm run build -w apps/web`. `npx vite build apps/web` from the root fails, because Rollup inputs are relative to the current folder.
  - npm 12 blocks package install scripts (esbuild, sharp). The builds work without them.
  - Data coming from Vue components is usually a reactive proxy. Core copies everything with `plain()` (a JSON copy). Never `structuredClone` app data: it throws on proxies, and so does IndexedDB.
  - Store transactions are buffered units of work with an explicit `tx`. Never hold a native IndexedDB transaction across your own awaits: real browsers commit it when idle (`PrematureCommitError`), even though fake-indexeddb doesn't.
  - Playwright uses system Chromium (`/usr/bin/chromium`) locally and its own in CI. Every spec runs on two projects, laptop and touch. Touch drags go through CDP (`e2e/helpers.mjs`).
  - **"Target crashed" in a local e2e run** is memory pressure: the owner's Firefox uses about 4 GB of the laptop's 15. Re-run the spec; it isn't the code.
  - The full e2e suite now takes over 10 minutes. Run it with `run_in_background` and wait for the notification; don't rebuild the app while it runs.
  - The repo has a pre-commit provenance hook (`.githooks`, `core.hooksPath`). Commit messages end with the `Co-Authored-By` line.
  - **CI** (`.github/workflows/ci.yml`): checks first (provenance, lint, typecheck, unit tests, builds), then e2e on the laptop project for each push, and both projects on Mondays or when run by hand. One job running all 474 tests outgrew its 20-minute limit and was cancelled on every push from W4-01 on (2026-10-16), hiding a stale test in `e2e/import.spec.mjs`. `verify:quick` now typechecks too, so a type error can't reach CI unnoticed (W4-06's run failed on one). Actions minutes add up on a private repo: about 490 from 14 to 16 Oct, when each run took about 20.

## The goal
Launch Classroom Stack as a SaaS for teachers, also self-hostable. It should be genuinely useful for a busy teacher and better than ClassroomScreen and TeacherStack.

**The product:** one web app, used three ways.

| Mode | Who | Data | Price (placeholder, owner confirms) |
|---|---|---|---|
| Free | Any teacher, any computer (district Windows, Mac, Chromebook), no account | That browser (IndexedDB), linked Teaching folder, backup zips | Free, unlimited saved stacks |
| Pro | Teachers who want it everywhere | Owner's Canadian server: sign-in, sync, cloud library, live student polls, sharing, backups | CA$4/mo or CA$36/yr; School ~CA$20/teacher/yr |
| Self-host | Tech-savvy teachers, school or district IT | One Docker image, everything unlocked (`BILLING=off`) | Free (open source; licence pending owner, AGPL-3.0 recommended) |

**Launch scope:**
- Everything in waves 1, 2 and 3, plus the file library, server, billing, self-host image and marketing site.
- The standard is "genuinely useful for a busy teacher". When an item can't meet it, cut or redesign it rather than ship it half-done.

## Definition of done (launch-ready)
`npm run launch-check` evaluates `launch-criteria.json` and writes the table below. Launch-ready means every D criterion passes. **Launched** additionally needs every **Owner action** that's marked as required for launch.

<!-- launch-check:start -->
Last run: 2026-12-08, in parts (`npm run launch-check -- --only …` for D01, D02, D04 and D06–D20, `npm run verify:quick` for D03, and the two browser suites run separately for D05), so this table was written by hand from those results: **20/20 pass**. The next full `npm run launch-check` refreshes the block.

| ID | Criterion | Result | Note |
|---|---|---|---|
| D01 | No captured third-party material in repo or builds | PASS | provenance: PASS (1918 files scanned) |
| D02 | Every workspace builds | PASS | npm run build: every workspace builds |
| D03 | Lint and typecheck clean | PASS | npm run verify:quick: lint and typecheck PASS |
| D04 | Unit tests pass; core coverage >= 80% | PASS | unit tests: pass; core coverage: meets 80% (All files \| 94.09 \| 87.11 \| 93.72 \| 96.98 \|) |
| D05 | End-to-end suite passes | PASS | laptop: 377 passed, 8 skipped. touch: 375 passed, 10 skipped (nine failed while a staging build replaced the app's files under the run, and passed when run again on their own). CI's laptop run passed on every push |
| D06 | Every launch catalog item is stable and passes its smoke test | PASS | catalog: 10/10 reviewed tools stable, 0 problem(s) |
| D07 | Parity: every competitor feature (ClassroomScreen, TeacherStack, Lesson Launchpad, Gynzy, TeacherScreen) maps to stable items | PASS | parity: 236/236 competitor features covered by stable work |
| D08 | Busy-teacher scenarios S1-S8 within interaction budgets | PASS | scenarios: 8/8 written; tests pass (16 passed (49.7s)) |
| D09 | Accessibility: axe 0 serious/critical; keyboard-only works | PASS | 38 passed (2.7m) |
| D10 | Bundle budgets and site Lighthouse >= 90 | PASS | budgets: PASS (site Lighthouse 90/100/100/100 in the deploy dry run) |
| D11 | Free mode works fully offline | PASS | 2 passed (27.8s) |
| D12 | Server: API, isolation, auth, classroom access, poll load test | PASS | check-server: PASS |
| D13 | Self-host: docker compose up + backup/restore drill | PASS | check-selfhost: PASS |
| D14 | Security: audit clean, review resolved, ASVS L1 checklist | PASS | check-security: PASS |
| D15 | Site: builds, 0 broken links, claims audit, free classroom access | PASS | check-site: PASS |
| D16 | Docs complete | PASS | check-docs: PASS |
| D17 | Visual review of every view and activity, no open UX issues | PASS | check-visual-review: PASS (shots 2026-12-08, reviewed and logged) |
| D18 | Staging deployed and smoke-tested | PASS | check-staging: PASS (the staging previews of 2026-12-08) |
| D19 | No open P0/P1 known issues | PASS | none open |
| D20 | progress.md current; release notes written | PASS | docs/release-notes.md |
<!-- launch-check:end -->

| ID | Criterion | How it's checked |
|---|---|---|
| D01 | No captured third-party material in the repo or any build | `npm run provenance` |
| D02 | Every workspace builds | `npm run build` |
| D03 | Lint and typecheck are clean | `npm run lint && npm run typecheck` |
| D04 | Unit tests pass; `packages/core` coverage ≥ 80% | `npm test` + coverage report |
| D05 | The end-to-end suite passes on Chromium (plus Firefox/WebKit if installable) | `npm run e2e` |
| D06 | Every catalog item with `launch: true` is `status: 'stable'` and passes its smoke test (add, interact, reload keeps state, touch works) | `npm run e2e -- catalog` + `node scripts/check-catalog.mjs` |
| D07 | Parity: 100% of the competitors' features (ClassroomScreen, TeacherStack, Lesson Launchpad, Gynzy, TeacherScreen) map to stable items | `node scripts/check-parity.mjs` |
| D08 | Busy-teacher scenarios S1–S8 pass within their interaction budgets | `npm run e2e -- scenarios` |
| D09 | Accessibility: axe reports 0 serious or critical issues on every main view; keyboard-only run-through works | `npm run e2e -- a11y` |
| D10 | Performance: bundle budgets met; site Lighthouse ≥ 90 on all four categories | `node scripts/check-budgets.mjs` + Lighthouse |
| D11 | Offline: Free mode works with no network; offline reload works | `npm run e2e -- offline` |
| D12 | Server: API, isolation, auth, billing (stripe-mock) and the poll load test pass | `npm test -w server` + `npm run e2e -- server` |
| D13 | Self-host: `docker compose up` on a clean volume passes smoke tests; backup and restore drill passes | `node scripts/check-selfhost.mjs` |
| D14 | Security: no high/critical `npm audit` findings; security-review findings resolved; OWASP ASVS L1 checklist complete | `npm audit` + `docs/security-checklist.md` |
| D15 | Site: builds, 0 broken links, claims audit passes, pricing matches the plans config | `node scripts/check-site.mjs` |
| D16 | Docs complete: README, self-host, admin runbook, privacy and PIA helper, contributing, architecture | `node scripts/check-docs.mjs` |
| D17 | Visual review: screenshots of every view and activity reviewed, no open UX issues | the **Visual review log** below |
| D18 | Staging deployed and smoke-tested (local Docker + Cloudflare preview) | `node scripts/check-staging.mjs` |
| D19 | No open P0 or P1 issues in **Known issues** | the **Known issues** list below |
| D20 | `progress.md` is current and release notes are written | `docs/release-notes.md` exists |

### Busy-teacher scenarios (D08)
Interaction budgets count clicks, taps and key presses, measured by Playwright.

Rewritten 7 December 2026 for the four reviewed tools (the earlier set timed tools the classroom tool review left out: the timer, name picker, live poll and station rotation).

| ID | Scenario | Budget |
|---|---|---|
| S1 | First visit → the bingo caller's first number | ≤ 2 |
| S2 | Next day, from the home page → open the last stack and present | ≤ 2 |
| S3 | Telling time → a random time on the teaching clock, answer hidden | ≤ 2 |
| S4 | Number talk → record a contribution | ≤ 2 |
| S5 | Done list → check off one pupil's finished spelling | ≤ 5 |
| S6 | Find a PDF in the Teaching folder and show it on screen | ≤ 4 |
| S7 | Present a stack with the keyboard (→/←, Esc), no mouse | keyboard only |
| S8 | Word game → the letters up and a three-minute round started | ≤ 2 |

## Owner actions (only Jeremy can do these)
| ID | Action | Needed for | Status |
|---|---|---|---|
| O01 | Choose the licence (AGPL-3.0 recommended) before anything goes public | public release | DONE (owner, 2026-10-31): the GNU AGPL, version 3 only, in `LICENSE`, every `package.json` and the README |
| O02 | Cloudflare account + run `npx wrangler login` once on this machine | staging deploys (D18) | DONE (2026-10-31): the account exists, wrangler is signed in here, and Cloudflare's Claude Code plugin is installed. No Pages projects yet: staging waits for the owner's go |
| O03 | Stripe account; test-mode keys for staging, live keys at launch; confirm products and prices; Stripe Tax and GST/HST/PST registration (ask an accountant) | billing on staging; launch | TODO |
| O04 | Production hosting: Canadian VPS (DigitalOcean Toronto or OVHcloud Beauharnois) + SSH access | launch | TODO |
| O05 | classroomstack.com DNS (where is it registered?) moved to or pointed at Cloudflare | launch | DONE (found 2026-10-31): an active zone on Cloudflare's free plan (nameservers molly and tom.ns.cloudflare.com), with no records yet |
| O06 | Transactional email (Postmark or Amazon SES ca-central-1) + SPF/DKIM/DMARC records | launch | TODO |
| O07 | Google sign-in for the hosted service: a "Web application" OAuth client in Google Cloud (redirect URI `https://app.classroomstack.com/api/v1/auth/google/callback`), then `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the server's `.env`; Google may ask for app verification. No Microsoft (owner, 2026-10-16) | optional at launch (email sign-in works without) | TODO |
| O08 | Legal: review the privacy and terms drafts; BC business or trade name; accountant for taxes | launch | TODO (2026-10-31: no business or trade name registered yet) |
| O09 | Check the district conflict-of-interest policy before selling to colleagues | launch | TODO |
| O10 | Font licences: confirm the Parabolica + Helvetica Neue webfont licences cover classroomstack.com (and app.classroomstack.com if used); keep the files in `~/Desktop/projects/classroomstack-archive/classroomstack-private/fonts/` | site launch | NOT NEEDED (owner, 2026-10-31): the licences don't cover this project, so the site moved to free look-alikes, Inter Tight and Geist (SIL OFL) |
| O11 | Trademark search for "Classroom Stack" (CIPO / USPTO) | before branding spend | DONE (owner, 2026-10-31): nothing came up |
| O12 | Confirm pricing (placeholders CA$4/mo, CA$36/yr, School ~CA$20/teacher/yr). The site shows no prices until `LAUNCH.paid` is on (`apps/site/src/site.js`; the runbook's What the site offers) | launch | LATER (owner, 2026-10-31): revisit when the app is done; the free launch comes first |
| O13 | Pilot with colleagues; real testimonials with permission | marketing | TODO |
| O14 | Final go/no-go; make the repo, site and app public | launch | DONE (owner, 2026-12-01, for the ETEC 534 class launch): the public repo is `Jeremy-Sheeshka/classroomstack` at v1.0.0, published from a fresh one-commit history (`check-provenance --history` PASS); this clone's `origin` is the public repo and `archive` is the old private one (`private-main` branch keeps the full history) |
| O15 | Have a French-speaking colleague review the French interface: send them `french-review.csv` (`npm run french-review -- export`), and when it comes back, `npm run french-review -- import <file>` (or ask Claude: "apply the French review"). To see it all in place: `npm run shots -- catalog-fr` | French at launch | FIRST PASS DONE (2026-10-31, by Claude at the owner's request): 245 fixes, each with its reason, in `docs/french-review-2026-10-31.csv`. The owner looks through it; a French-speaking colleague's review is still welcome |
| O16 | Set up hello@classroomstack.com (the site's contact address; or change `CONTACT` in `apps/site/src/site.js`), and rewrite `/about/` in your own words (it's a short factual draft) | site launch | TODO |
| O17 | Hosting backups: a storage bucket in Canada and an rclone remote for it on the server; `scripts/backup-offsite.sh` (nightly) and `scripts/restore-drill.sh` (monthly) do the rest and keep the privacy policy's 30 days (runbook: Backups; `scripts/check-site.mjs` lists every promise the site makes that depends on you) | launch | TODO |
| O18 | Turn off Bot Fight Mode: Cloudflare dashboard → classroomstack.com → Security → Settings → Bot traffic → Bot fight mode. Its bot check is added to every page; the app's Content-Security-Policy blocks it (an error on each page load), and on the site it leaves a `cf_clearance` cookie | no errors in the browser; the deploy's live check | DONE (owner, 2026-12-08), but the bot check stayed: see O19 |
| O19 | Deploy again: `node scripts/deploy-production.mjs --production --confirm=classroomstack.com`. The pages are now marked no-transform, which keeps Cloudflare's bot check out of them whatever the dashboard says; the deploy's live check confirms it. If it still finds the bot check, turn off JavaScript detections in the same Bot traffic settings | no errors in the browser | DONE (2026-12-08): deployed by the owner (`0d142e0`) and then by Claude (`aa426f8`, `4b15e30`); the bot check is gone |
| O20 | Make www.classroomstack.com work: it has no DNS record, so typing "www" fails. In Cloudflare → classroomstack.com → DNS, add a proxied `CNAME www → classroomstack.com`, then Rules → Redirect Rules: `www.classroomstack.com/*` → `https://classroomstack.com/${1}`, 301, keep the query string | people who type www; one address for search engines | DONE (2026-12-19, by Claude at the owner's request): a proxied `CNAME www → classroomstack.com` and a Single Redirect rule ("www.classroomstack.com to classroomstack.com (owner action O20)") that sends every www address, http or https, to the same path on https://classroomstack.com with a 301 and the query string kept. Checked: `/`, `/tools/timer/?lang=fr-CA` and `http://www…/fr/` |
| O21 | Tell the search engines about the site: Google Search Console (a Domain property, verified with a DNS TXT record in Cloudflare) and Bing Webmaster Tools (it can import from Search Console; Bing also feeds ChatGPT and Copilot search). Submit `https://classroomstack.com/sitemap.xml` in both | being found in search | TODO (2026-12-17) |


### The launch path, in order
Everything that can be built is built and checked. The owner chose to launch free-only first (2026-10-31): the site and the free app, both static on Cloudflare Pages, with no server, no accounts and no prices. These are the steps left, in the order that unblocks the most:

1. **The words that are yours.**
   - Set up hello@classroomstack.com (O16). The domain is on Cloudflare, so Email Routing can forward it to the owner's own inbox for free. Rewrite `/about/` in your own words.
   - Look through the French (O15).
   - Have the privacy policy and terms reviewed (O08). For a free-only launch they're short: nothing leaves the computer.
2. **Try it privately (when the owner says go).** Make the two Pages projects (runbook: The site and the free app), then `node scripts/deploy-production.mjs --staging` puts both up as previews and smoke-tests them; put them behind Cloudflare Access. None of this needs the homelab. D18 still asks for an app server; it should accept the free app's preview while `LAUNCH.paid` is off (to do with this step).
3. **A pilot** with colleagues (O13). Fix what they find; real quotes only with permission.
4. **Launch the free app** on the owner's word: `node scripts/deploy-production.mjs --production --confirm=classroomstack.com`. That makes the site and app public, not the code.
5. **Later: the hosted service** (Pro and School) on the owner's homelab or a Canadian server (O03 Stripe, O04, O06 email, O07, O09, O12 prices, O17 backups; W5-09, W5-11, W5-12), then `LAUNCH.paid`.
6. **Later: the public code** (O14): publish from a fresh history (runbook: Going public), which closes the P1 known issue and D19, then `LAUNCH.code`.
## Decisions log
- **2026-10-13: shape of the product.** One web app with Free (browser), Pro (Stripe, Canadian hosting) and Self-host (Docker). No installers.
- **2026-10-13: repo.** A fresh monorepo with only the owner's own code. The old folders stay as local reference. Private GitHub repo until the licence is chosen.
- **2026-10-13: scope.** Launch includes waves 1–3. Billing uses Stripe.
- **2026-10-13: fonts.** Keep Parabolica + Helvetica Neue (bought webfont licences); keep them out of git. (Replaced on 2026-10-31, below.)
- **2026-10-13: app address.** The app lives at app.classroomstack.com (browser data is tied to the origin). The marketing site is at classroomstack.com.
- **2026-10-13: core stack.**
  - packages/core in TypeScript with zod.
  - Browser storage uses Dexie.
  - Server: Node + Hono + SQLite (prefer built-in `node:sqlite` if stable in Node 26 and the ORM supports it, else better-sqlite3), Better Auth, ws, Stripe SDK.
  - Tests: Vitest + Playwright (system Chromium).
  - Backups: fflate zip.
  - PDF: pdf.js.
- **2026-10-13: Fireact.** The suggested Fireact framework (React + Firebase + Stripe, MIT) isn't used: the app is Vue, and Firebase can't ship as one self-hostable Docker image. Its feature list (plans, billing portal, invoices, team invites, roles) is used as a SaaS checklist in B and S.
- **2026-10-13: data model renames.** folder → **class**, deck → **stack**, old "stack" → **screen**. Widget position lives at the top level, never in `data`. Widget types are short slugs (`timer`, `hundreds-chart`).

- **2026-10-14: skills installed** (reviewed in full first) into `~/.claude/skills`: `webapp-testing`, `frontend-design` (anthropics/skills @dbd4588, Apache-2.0); `verification-before-completion`, `systematic-debugging`, `test-driven-development` (obra/superpowers @bb92a77, MIT). Not installed: fireact-builder (React/Firebase), Composio automation skills (need Composio accounts), brand/theme skills (Anthropic branding).
- **2026-10-14: catalog clean-up (A18).**
  - **Themes widget retired** (status planned, still renders if present). It only switched the whole app's accent between four blues: Settings → Look does that, and the Background widget does the screen's look.
  - **Library leaves the rail until L04 makes it real.**
  - **The old activity picker and its empty `widgetCatalog` are gone.** The captured activity list was never copied. Activities arrive as real catalog tools in W1–W3, in All tools and Quick find.
- **2026-10-14: the Library's shape (L).**
  - PDF, Music and Slideshow (the `gallery` type) are the media widgets.
  - The Image, Video, Background and Slideshow widgets open one shared file picker (Library or "From this computer").
  - Retired from the catalog, as duplicates that would clutter All tools: Image library, Sticker library and PDF library. The `widget-library` tool becomes Saved widgets (L10), an app feature.
  - Linked folders are read-only and re-indexed when the Library opens. Reconnect is one tap per visit, because browsers ask again.
  - Read-aloud uses only voices built into the computer (`localService`), never an online voice.
- **2026-10-14: fonts in the app.** Inter and Plus Jakarta Sans (both SIL OFL 1.1, from Fontsource) are self-hosted: Latin and Latin Extended only, 184 KB, loaded through the FontFace API in `src/fonts.js`. The licence texts ship in `public/licenses/`, and `THIRD_PARTY_NOTICES.md` is generated by `npm run notices`.
- **2026-10-14: how TDD applies here.** Test-first for core, server, kit and activity logic. For UI, write the e2e or scenario first. Old components moved over get characterisation tests when refactored.
- **2026-10-14: provenance of the copied code.** Checked 1,911 distinctive lines and SVG paths from `vue-app/src` against the captured ClassroomScreen bundles and the Toy Theater captures. Matches: only generic CSS and one standard Web Audio line. Two of the owner's own lines appear inside `webroot/classroomstack.com/app2.html`, i.e. their code was copied into the capture, not the other way round. `public/art` comes from the owner's procedural `gen-artkit.py` / `gen-cast-sheet.py`. Not copied (awaiting owner check): `public/art-style/`, `.recraft/` (possibly restyled from Toy Theater art), `public/gemini/`.
- **2026-10-15: the server's foundations (S).**
  - **Runtime:** TypeScript run directly by Node (type stripping), with no build step. Hono is the web framework.
  - **Database:** SQLite through the built-in `node:sqlite`. npm here blocks install scripts, so native modules such as better-sqlite3 won't build, and the self-host image stays simple.
  - **Accounts:** our own small auth instead of Better Auth, which needs a database adapter this setup doesn't have.
    - scrypt passwords (OWASP settings); sessions and emailed tokens stored only as SHA-256 hashes.
    - An HttpOnly, SameSite=Lax cookie that renews as it's used, a same-origin check on every API write, and in-memory rate limits.
    - Google and Microsoft sign-in (O07) and magic links come later, through the same sessions.
  - **Modes:** single (one owner; the first visit or ADMIN_EMAIL/ADMIN_PASSWORD sets it up) or multi (open sign-up).
  - **Sync:** local-first. The browser keeps IndexedDB, pushes its changes, and pulls the server's by change number; removals travel as tombstones.
  - **The browser side** (`data/account.js`, `data/sync.js`; it loads only when there's a server or an earlier link):
    - **Outbox:** every local change goes into an outbox in its own IndexedDB (`classroomstack-sync`), and a Web Lock lets one tab sync.
    - **Timing:** it pushes soon after a change, pulls every 30 seconds and whenever the tab returns, and retries with backoff when offline.
    - **Files:** they upload before the document that uses them, and download the first time they're read (`base.blobs.get`).
    - **One account per browser:** linking is tied to one workspace; another account's work must be removed first.
    - **Settings:** default settings give way to the account's.
    - **Signing out** can remove this browser's copy (for shared computers).
    - **Tests:** `<html data-sync-state>` tells tests when everything has reached the account.
  - **Student information** (class lists, attendance, behaviour logs) syncs only for a class whose `syncStudents` is on. It's off by default.
    - The server refuses it otherwise, and forgets it as soon as a class turns syncing off.
    - Teachers turn it on per class (UI in S05).

- **2026-10-15: no waitlist (M09).** Pro is built, and Start free goes straight to the app, so the site has no email form to collect. Schools write to the contact address. This avoids a Pages Function, a mailing list and CASL consent records until there's something to announce.
- **2026-10-15: no Sentry (S13).** Errors stay in the server's own logs; sending them to a third party would break the privacy promise.
- **2026-10-15: school plans by invoice (B06).** Schools pay by invoice; the owner gives the plan by email with `admin.ts grant`. A self-serve seat screen can come later if schools ask.
- **2026-10-15: site claims are checked.** Counts, tools and prices on the site come from `packages/catalog`, and `scripts/check-site.mjs` fails on anything the product doesn't do.
- **2026-10-26: W5 approved, W6 added.** The owner asked to carry the plan forward to a finished, launch-ready product, to study Lesson Launchpad and other competitors, and to build their ideas note (see W6).
- **2026-10-26: Lesson Launchpad is studied for ideas only.** `~/lessonlaunchpad-clone` holds that company's production bundle and the source recovered from its public sourcemaps. It is third-party material like the ClassroomScreen and TeacherStack captures: features and workflows are ideas we may build our own way; its code, wording, layouts' details, pictures, sounds, template text and data are never copied into this repo. Our routine starters, prompts, music and sounds are written from scratch.
- **2026-10-26: routines, not "automation".** Lesson Launchpad's automation becomes **Routines** here: a tab in My class (no new navigation), steps at minute offsets from a start (a clock time, a period's start, or minutes before its end), on chosen weekdays. Timers and messages are worked out from the clock (so a reload or a projector window shows the same thing); opening a stack, music and sounds happen once, in one window (a Web Lock). It needs the browser open, like everything in Free mode; nothing runs on a server.
- **2026-10-26: skills.** Reviewed the owner's three suggestions: `borghei/Claude-Skills` saas-scaffolder (generates a new Next.js + Drizzle SaaS: not this stack, and the auth, billing, tenancy and webhook checks it describes are done here already; its pitfalls list was checked against ours), `jeffallan/claude-skills` (vue-expert-js, playwright-expert, feature-forge: generic, or interview-first, which this autonomous plan doesn't use) and `ComposioHQ/awesome-claude-skills` (webapp-testing is installed already; the rest need Composio accounts or are about brands). None installed; the five reviewed on 2026-10-14 cover this work.
- **2026-10-27: no ActivityShell for now (K06).** It was meant to frame activities (the `activity` kind in the catalog), and none are planned for launch: the one `activity` entry is a placeholder that isn't shown. Every tool already has its title and settings in the widget frame, and its description in All tools and on its page on the site. If activities come back, the shell comes with them. K06's other half, versioned widget state with migrations, is done (W5-14).
- **2026-10-27: Gynzy and TeacherScreen, studied for ideas only (W7).** Their public pages list their tools; we build our own versions of the ones teachers use on the board, written, drawn and sounding our own way, like the other three. Not matched, on purpose: **AI generation** (it needs an AI company's account and paid use, and would send teachers' and students' work to that company, which the privacy promise rules out; the owner can decide otherwise later), **tools that send the class's work to another company** (live weather, Wolfram Alpha, Google Translate: the same promise; Weather is a class-set board instead), **camera body tracking** (air writing, gesture and pose games: large on-device models, past our budgets, and cameras on students), **each company's own video games** (theirs to make; we have our own games), **TeacherScreen's design and animation studio** (a different kind of product from a board of tools), and **Gynzy's lesson library** (their content; our own templates instead). Fillable worksheets on students' devices, TeacherScreen's other large piece, wait for a design agreed with the owner, like sharing templates (W5-15); so do Gynzy's Google Classroom link (it needs a Google Cloud project and Google's review: class lists come in by paste or spreadsheet) and TeacherScreen's password-protected links and exports.
- **2026-10-31: the owner's answers to the next-steps list.**
  - **Licence: the GNU AGPL, version 3 only** (`AGPL-3.0-only`). "Only" rather than "or later", so a future version 4 can't change the terms without the owner choosing it; the owner can still offer other terms, as the only copyright holder. Contributions from others, once public, come under the same licence.
  - **Fonts: free look-alikes.** The owner's Parabolica and Helvetica Neue webfont licences don't cover this project. Compared in place on the home page with ten SIL OFL candidates: **Inter Tight** for headings (the title keeps nearly the same width and weight as Parabolica) and **Geist** for text (the closest to Helvetica Neue in width and colour). Both come from Fontsource packages, Latin and Latin Extended only, served from the site (`apps/site/src/styles/global.css`), with their licences at `/licenses/` and in `THIRD_PARTY_NOTICES.md`. The private fonts folder stays as the owner's; nothing reads it now. `scripts/og-image.mjs` retakes the share picture.
  - **Launch free-only first.** The site and the free app (static, on Cloudflare Pages) come before the hosted service. Staging is paused until the owner's homelab (Proxmox and Docker on a ThinkCentre) is running again; the hosted service may run there. Prices wait until the app is done (O12). The trademark search is clear (O11). The logo stays as it is for now. No business or trade name yet (O08).
  - **Cloudflare:** the account and `wrangler login` are done, classroomstack.com's DNS is already on Cloudflare (O05), and Cloudflare's Claude Code plugin (its skills and MCP server) is installed for the owner's user.
- **2026-12-10: the site's science clip shows the owner's own lesson.** The owner asked for the lesson from their ETEC 534 presentation in place of our heating-matter animation: Bill Nye's official clip on heat playing beside page 37 of their Super Simple Sheets unit, filled in with the pen. I raised the worksheet's licence (a Teachers Pay Teachers purchase) and Disney's footage before doing it; the owner's answer: "it is just a demonstration of the tool and what is shared would be unusable … under 10% of the original video, this qualifies for fair use for both". So `apps/site/public/demos/science.mp4` is the presentation's slide 6 clip from 12.5 s (22.8 s, 1280 × 720, no sound), credited under the site's clips and in THIRD_PARTY_NOTICES.md (not covered by the AGPL). The rest of the repo keeps the rule: no third-party material.
## Architecture notes
- **Store interface** (`packages/core/src/store.ts`): generic collections (`classes`, `stacks`, `screens`, `widgets`, `classLists`, `files`, `linkedRoots`, `events`, `settings`, `templates`) with get/list/put/patch (with version)/delete, plus blobs.
- **Store drivers:** memory (tests), Dexie (browser), SQLite (server), HTTP (browser talking to the server).
- **One contract test suite** runs against every driver.
- **Repo** (`packages/core/src/repo/*`): the domain operations, built on the Store. Components call the repo only.
- **Server:** thin. It validates every doc with the shared zod schemas, scopes every query to the signed-in workspace, enforces quotas and entitlements, and hosts poll rooms over WebSocket. Domain logic stays in core and runs in the browser in both modes.
- **Catalog** (`packages/catalog`): one entry per placeable item: `{type, kind: 'tool'|'activity', name, description, category, subcategory, grades, tags, icon, size, status: 'planned'|'beta'|'stable', launch, parity: [competitor feature ids]}`.

## The loop (per item)
1. Mark the item `DOING` in **Backlog** and add a line to **Session log**.
2. Write or extend tests first for logic. For UI, write the end-to-end test or scenario first.
3. Implement in small steps.
4. Run the item's check + `npm run verify:quick`.
5. For UI items, run `npm run shots -- <view>`, look at the PNGs, and fix layout, overflow, contrast, empty states, wording and touch-target problems. Log them in **Visual review log**.
6. Mark `DONE` with evidence (the command and its result) and the files touched. Add follow-ups as new items.
7. Commit `feat(<ID>): ...` (or `fix`/`chore`/`docs`) and push to the private repo.
8. **Checkpoints** (every ~5 items or at the end of a phase):
   - `npm run verify` and `npm run launch-check`.
   - Self-review the diff since the last checkpoint (code-review / security-review skills where applicable).
   - Update **Now**.
9. **Blocked on the owner:** mark `BLOCKED`, write the exact ask in **Owner actions**, and continue with other items. Stop and ask only when nothing unblocked remains.

## Backlog
Status values: `TODO`, `DOING`, `DONE`, `BLOCKED`. Sizes: S ≤ 1 day, M 2–5 days, L 1–3 weeks of focused work.

### F: Foundation and process
| ID | Item | Check | Status |
|---|---|---|---|
| F01 | Repo skeleton: workspaces, .gitignore, .editorconfig, .nvmrc, README, CLAUDE.md, progress.md | `npm install` OK; first commit | DONE |
| F02 | Private GitHub repo `Jeremy-Sheeshka/classroomstack` + push | `gh repo view --json visibility` = PRIVATE | DONE |
| F03 | Review and install applicable skills (webapp-testing, frontend-design, verification-before-completion, systematic-debugging, test-driven-development) into `~/.claude/skills` | each SKILL.md read in full; listed in Decisions | DONE |
| F04 | Provenance guard `scripts/check-provenance.mjs` + `.githooks/pre-commit` | fails on a planted fixture; passes on the repo | DONE |
| F05 | `scripts/verify.mjs` (`verify` and `verify:quick`) | exits 0 | DONE |
| F06 | `scripts/launch-check.mjs` + `launch-criteria.json`, writing the status block above | runs; table appears | DONE |
| F07 | Bind the old server to 127.0.0.1 (`classroomstack-archive/classroom-stack/local-server.py`, `rtdb-server.js`) | grep shows 127.0.0.1 defaults | DONE |
| F08 | The home-directory repo ignores the three project folders (`~/.gitignore`) | `git -C ~ check-ignore -v` | DONE |
| F09 | Playwright harness (system Chromium; try installing Firefox/WebKit) + smoke test | `npm run e2e` passes | DONE |
| F10 | Copy own code in: app → `apps/web`, site → `apps/site`, art → `apps/web/public/art`, `gen-artkit.py` → `tools/` (allowlist only) | provenance passes; both build | DONE |
| F11 | Private fonts folder + `CS_PRIVATE_FONTS` copy step in the site build | site builds with and without it | DONE (retired 2026-10-31: the site uses free fonts from npm) |
| F12 | GitHub Actions CI (verify + Chromium e2e) | `gh run list` green | DONE |
| F13 | `scripts/screenshots.mjs` (views × viewports → `.shots/`) | produces PNGs | DONE |

### C: Core data (`packages/core`)
| ID | Item | Check | Status |
|---|---|---|---|
| C01 | Package scaffold (TS, Vitest, exports) | `npm test -w packages/core` | DONE |
| C02 | zod schemas: class, stack, screen, widget, class list, file, linked root, event, settings, template, backup manifest | valid/invalid doc tests | DONE |
| C03 | Store interface + memory driver + reusable contract suite `runStoreContract()` | contract passes on memory | DONE |
| C04 | Repo: classes, stacks, screens (create, rename, reorder, duplicate, trash, restore, units, notes) | unit tests | DONE |
| C05 | Repo: widgets (add(placement, data), move, resize, patchData with only changed keys, z-order, lock, duplicate, trash, restore; screen-level vs stack-level) | tests incl. a stale-position regression test | DONE |
| C06 | Undo/redo history over repo operations | tests | DONE |
| C07 | Class lists per class; random pick without repeats; groups helper | tests | DONE |
| C08 | Templates: format v1, apply (clone with new ids), save-as-template | tests | DONE |
| C09 | Backup zip export/import (fflate; manifest, JSON, blobs; merge or replace; versioned) | round-trip test | DONE |
| C10 | Legacy importer for the old app's `/export-zip`: type map, renames, URL rewrite, skip captured stickers, flag remixed decks, class lists; report | synthetic fixture test | DONE |
| C11 | Settings and palette; preferences (en-CA, sounds, reduced motion) | tests | DONE |
| C12 | Search helpers (stacks, screens, widgets, files, activities) | tests | DONE |

### A: The app on the new core (`apps/web`)
| ID | Item | Check | Status |
|---|---|---|---|
| A01 | Data layer: Dexie driver (contract tests with fake-indexeddb), repo provider, live-query composable, save status, toasts | tests; the app boots with an empty DB | DONE |
| A02 | Remove `api.js` and the proxy; App, BoardView and AppSubNav on the repo (classes, stacks, units, notes, move) | e2e: create, rename, move | DONE |
| A03 | StackView on the repo: load, add, move, resize, delete + undo, z-order, lock, duplicate; screen tabs add/rename/reorder/delete | e2e: survives reload | DONE |
| A04 | Pointer events (`kit/usePointerDrag`) for drag, resize, annotate, Draw, Pixel art | touch e2e (hasTouch) | DONE |
| A05 | Widget settings on the repo; changes show without a reload | e2e | DONE |
| A06 | `packages/catalog`: tool metadata; dock and picker read it; `MissingWidget` fallback; catalog ↔ components test | unit test | DONE |
| A07 | Migrate widgets batch 1 (no saved data): clock, dice, draw, stopwatch, timetable, noise meter, work symbols, metronome, piano, tuner, calendar, countdown, music; fix unitless styles | catalog e2e | DONE |
| A08 | Migrate batch 2 (with saved data): text, timer, scoreboard, pixel art, problem generator, random name, group maker, class list, classroom jobs, journal, traffic light, visual timer, lock, background, themes | catalog e2e | DONE |
| A09 | Migrate batch 3 (media and links): image, sticker, video (nocookie), link, embed, QR, document, PDF, Kiddle (open in a new tab), library widgets | catalog e2e | DONE |
| A10 | Polls in Free mode: on-board voting (tap to vote, hands-up counter) + "live voting from devices with Pro or self-host" | e2e | DONE |
| A11 | Templates view: 12+ own starter templates (`packages/templates`), preview, apply, save as template, categories | e2e: apply → screen populated | DONE |
| A12 | Settings: Storage & backups (export/import zip, persistent storage, auto-backup to a linked folder, last-backup banner), palette, preferences | e2e: export → clear → import | DONE |
| A13 | Legacy import UI (old export zip → report) | e2e with a synthetic zip | DONE |
| A14 | Presentation mode: fullscreen, chrome hidden, keyboard navigation (←/→, Esc) | e2e (S7) | DONE |
| A15 | Home for busy teachers: "Continue <last stack>", today by class and unit, quick-start templates | S2 ≤ 2 | DONE |
| A16 | Global search (Ctrl/Cmd+K): stacks, screens, widgets, files, activities | e2e | DONE |
| A17 | Onboarding: first-run choice (template or blank), empty states, tips, shortcut sheet (?) | S1 ≤ 6 | DONE |
| A18 | Navigation polish: simplified rail, unfinished views hidden, responsive 1024–1920, Canadian spelling, fonts loaded | screenshots reviewed; axe | DONE |
| A19 | PWA: installable, offline (precache + lazy chunks), update prompt | offline e2e | DONE |
| A20 | Error handling: per-widget error boundary, global error toast, storage-full handling | e2e with a forced error | DONE |
| A21 | Accessibility pass: focus order, labels, contrast, reduced motion, widget names | axe + keyboard e2e | DONE |
| A22 | Performance: code-split views and activities; budgets enforced | `check-budgets` | DONE |
| A23 | i18n groundwork (vue-i18n; en-CA strings extracted; fr-CA in W3-23) | strings come from locale files | DONE |

### L: The teacher's file library
| ID | Item | Check | Status |
|---|---|---|---|
| L01 | Stored files (Dexie blobs) + quota meter | tests | DONE |
| L02 | Linked folders (File System Access): pick, keep handle, re-request permission, incremental index, ignore rules | e2e with an OPFS-backed test folder | DONE |
| L03 | Fallback folder import (`webkitdirectory`) | e2e | DONE |
| L04 | LibraryView: tree, breadcrumbs, grid/list, search, kind filters, favourites, recent, tags, "Show on screen" | S6 ≤ 4 | DONE |
| L05 | FilePicker modal wired into the image, PDF, video, music, document, background and sticker widgets | e2e | DONE |
| L06 | PDF via pdf.js (pages, zoom, fit, annotate overlay) | e2e with a 300-page PDF | DONE |
| L07 | Link files (.url, .webloc, .desktop, .gdoc, .gslides, .gsheet) → link cards; Office files → open/download card | unit tests | DONE |
| L08 | `.txt`/`.csv` lists as sources (flashcards, word search, bingo, name lists) | unit + e2e | DONE |
| L10 | Saved widgets: save a set-up widget and add it again anywhere (from the retired widget-library tool) | e2e | DONE |
| L09 | Auto-backup to a linked folder (split from A12): after the day's first change, keep the last 7 zips; Settings shows the folder and last run | e2e with an OPFS-backed test folder | DONE |

### K: Activity kit (`apps/web/src/kit`)
| ID | Item | Check | Status |
|---|---|---|---|
| K01 | usePointerDrag (snap, bounds), Piece, PieceTray (drag copies out), TrashZone | unit + touch e2e | DONE |
| K02 | useFitScale (design size → widget), GridBoard, CardDeck/Card, Spinner | unit | DONE |
| K03 | ActivityToolbar (reset, undo, shuffle, reveal, fullscreen), Celebrate (reduced motion), NumberPad, ColourPicker | visual review | DONE |
| K04 | Audio engine (shared context, unlock on gesture, synth voices, drum synth) + speech (en-CA/fr-CA voices) | unit (mocked) | DONE |
| K05 | Data: seeded random, Canadian money (5¢ rounding), Dolch lists (public domain), math facts generator | unit | DONE |
| K06 | useWidgetState (debounced save, versioned state, migrations) + ActivityShell (title, settings, help) | unit | DONE (2026-10-27, W5-14: versioned state with migrations; the ActivityShell isn't needed until activities exist, see Decisions) |
| K07 | Canadian money art (5¢, 10¢, 25¢, $1, $2; $5–$100 bills, stylised): drawn as SVG in `parts/MoneyPiece.vue`, not `gen-artkit.py`. No real designs, portraits or maple leaves; the bills say PLAY MONEY | visual review | DONE |

**A07–A09 acceptance (added 2026-10-14):** each widget's content scales with its size (CSS container query units), default sizes are readable from the back of a room on a 1080p projector, there's no clipping at default size, it's touch-friendly, and its catalog status is `stable` once its smoke test passes.

### W1: Wave 1 activities and tools
Each item means: catalog entry, component, settings, smoke e2e (add, interact, reload, touch) and screenshot review.

| ID | Item | Status |
|---|---|---|
| W1-01 | Webcam / document camera (device select, mirror, rotate, zoom, freeze, snapshot to library) | DONE |
| W1-02 | Checklist / routines (saved routines, daily reset, tap to check) | DONE |
| W1-03 | Check-in (mood; tap at the board; counts only; trend per class) | DONE |
| W1-04 | Class points / marble jar (class or team goals; no public per-student tallies) | DONE |
| W1-05 | Hundreds chart (1–100, 1–120, 0–99, hundredths grid; colour, hide, reveal, skip-count) | DONE |
| W1-06 | Teaching clock (geared hands, digital, 12/24 h, elapsed time) | DONE |
| W1-07 | Number line (whole, fraction, decimal, negative; jumps; hidden labels) | DONE |
| W1-08 | Fraction strips (halves to twelfths; compare; equivalence; fraction/decimal/percent) | DONE |
| W1-09 | Base-ten blocks and place-value disks (regroup; decimal mode) | DONE |
| W1-10 | Canadian money (drag coins and bills; total; make change; 5¢ rounding) | DONE |
| W1-11 | Flashcards (decks from lists or the library; Dolch; math facts; images; flip, shuffle, sort known) | DONE |
| W1-12 | Word builder / letter tiles (+ Elkonin boxes mode; digraph tiles) | DONE |
| W1-13 | Tic-tac-toe (teams; names from the class list) | DONE |
| W1-14 | Drum pad (8 pads; record a loop) | DONE |

### W2: Wave 2
| ID | Item | Status |
|---|---|---|
| W2-01 | Roll call (students tap their name at the board; optional attendance save) | DONE |
| W2-02 | Seating chart (drag desks and students; layouts; random seating; print) | DONE |
| W2-03 | Station rotation (groups × stations × timer; auto-advance) (S8) | DONE |
| W2-04 | Todos (teacher list; per stack or day) | DONE |
| W2-05 | Lunch choice (tap; counts; export) | DONE |
| W2-06 | Ten frames / double ten frames | DONE |
| W2-07 | Rekenrek and abacus | DONE |
| W2-08 | Arrays and area model | DONE |
| W2-09 | Geoboard | DONE |
| W2-10 | Pattern blocks | DONE |
| W2-11 | Sentence builder | DONE |
| W2-12 | Word search generator (printable) | DONE |
| W2-13 | Word guess (hangman-style, friendly visual) | DONE |
| W2-14 | Story / writing-prompt dice | DONE |
| W2-15 | Alphabet cards | DONE |
| W2-16 | Memory match (library images or words) | DONE |
| W2-17 | Quiz board (game-show style; teams; teacher questions; CSV import) | DONE |
| W2-18 | Connect four (teams) | DONE |
| W2-19 | Bingo caller (numbers or words; card printer) | DONE |
| W2-20 | Merge number game (2048-style, math-flavoured) | DONE |
| W2-21 | Would you rather / question of the day (teacher lists + starter set) | DONE |
| W2-22 | Xylophone (boomwhacker colours) | DONE |
| W2-23 | Rhythm maker (step sequencer) | DONE |

### W3: Wave 3
| ID | Item | Status |
|---|---|---|
| W3-01 | Planner (week: days × periods; link stacks, units and files; print) | DONE |
| W3-02 | Lessons (objectives, materials from the library, linked stacks; lesson templates) | DONE |
| W3-03 | Behaviour log (per student; on the device by default; tags; CSV/PDF export) | DONE |
| W3-04 | Prize store (points → rewards) | DONE |
| W3-05 | Attendance (from roll call; export) | DONE |
| W3-06 | Student profiles (groups, notes; privacy-first; on the device by default) | DONE |
| W3-07 | Algebra tiles | DONE |
| W3-08 | Tangrams | DONE |
| W3-09 | Protractor and metric ruler | DONE |
| W3-10 | Coordinate grid + battleship game | DONE |
| W3-11 | Graph maker (bar graph, pictograph, line plot) | DONE |
| W3-12 | Fraction circles | DONE |
| W3-13 | Spelling scramble | DONE |
| W3-14 | Word of the day | DONE |
| W3-15 | French word tools (fr-CA lists, read-aloud) | DONE |
| W3-16 | Checkers | DONE |
| W3-17 | Sudoku (4×4, 6×6, 9×9; one solution) | DONE |
| W3-18 | Playing cards (math games: war, make 10) | DONE |
| W3-19 | Dots and boxes | DONE |
| W3-20 | Note-reading quiz (own staff drawing) | DONE |
| W3-21 | Chrome Music Lab adaptations (Spectrogram, Sound Waves, Chords, Arpeggios, Melody Maker). Written from scratch with no Chrome Music Lab code or assets, so no NOTICE is needed | DONE (Chords covers arpeggios) |
| W3-22 | Presenter view (BroadcastChannel: controls on the laptop, board on the projector) | DONE |
| W3-23 | French interface (fr-CA): move the remaining text into `en-CA.js` (Settings, Templates, dialogs, widget internals, board undo labels, catalog names), translate `fr-CA.js` (owner or a French-speaking colleague reviews), and add the language choice in Settings | DONE (review: O15) |
| W3-24 | Exit ticket / quick check on student devices (Pro / self-host) | DONE (with S09) |

### S: Server (Pro and self-host)
| ID | Item | Check | Status |
|---|---|---|---|
| S01 | Scaffold `server/` (Hono, config, health, logging, serves the web build, graceful shutdown) | `curl /health` | DONE |
| S02 | SQLite + migrations + SQL store driver passing the contract suite (workspace-scoped) | contract tests | DONE (`node:sqlite`; tombstones and change numbers for sync) |
| S03 | Auth: email + password, magic link, sessions, reset; Google and Microsoft OAuth (config); `AUTH_MODE=single|multi` | API tests + Mailpit e2e | DONE except OAuth: passwords, sessions, resets, both modes, and sign-in by emailed link (`/auth/link/request`, `/auth/link`: 15 minutes, once, and the app asks before using it so email scanners can't). `?signin` opens the sign-in dialog (the site's Sign in button). Tested in `test/auth.test.ts` and `e2e/email.spec.mjs` (with the stand-in mail server). Google and Microsoft sign-in wait on O07 |
| S04 | REST API `/api/v1` with zod validation, If-Match versions, workspace scoping, quotas | API + isolation tests | DONE as sync (`/sync/pull`, `/sync/push`: newest change wins, the loser gets the winner back) plus `/files` and `/usage` (`server/test/sync.test.ts`) |
| S05 | HTTP driver + outbox + conflict reload; sign-in/up UI; account menu; offline banner | e2e: edit offline → resync | DONE as local-first sync (`data/sync.js`, `data/account.js`; `e2e/server.spec.mjs`) |
| S06 | Move browser data into an account (backup import) | e2e | DONE: the first sign-in asks to add this computer's work, use only the account's, or (for another account's work) remove it first |
| S07 | Files API: upload, download, quotas, safe serving (Content-Disposition, nosniff, SVG sandbox) | API tests | DONE (with S04) |
| S08 | Live poll rooms (WebSocket): 6-digit codes, anonymous voters, rate limits, expiry; Poll widget live mode; mobile join page | S5; 300-voter load test | DONE over plain HTTP polling, which gets through school firewalls that block WebSockets (`api/rooms.ts`, `test/rooms.test.ts` with 300 voters, the Poll widget's live mode, the rewritten join page) |
| S09 | Student-device tools on rooms: exit ticket, quick check, roll call and lunch on devices | e2e | DONE for exit tickets (the Exit ticket tool: answers on devices, shown without names) and quick checks (Poll quick starts). Roll call and lunch on devices are left out on purpose: they'd need the class list on the server, and student information stays on the teacher's computer by default |
| S10 | Sharing: share a stack by link (preview + copy to my account); team workspaces (invites, roles) | e2e | DONE: links that open without an account, with pictures bundled and notes left out; teams with email-bound invitations and a team library in Templates (`api/shares.ts`, `api/teams.ts`, `e2e/server.spec.mjs`) |
| S11 | Docker: multi-stage image, compose (app + Caddy + optional Mailpit), healthcheck, volumes; `docs/self-host.md`; backup/restore (Litestream + files) | `check-selfhost` | DONE: `node scripts/check-selfhost.mjs` passes (build, a fresh volume, owner setup, sync, a restart, a backup in the container, non-root). The image is 466 MB and could be slimmed later |
| S12 | Security hardening: rate limits, CSP and headers, CSRF/origin checks, input limits, upload type sniffing, secrets, audit, security-review, ASVS L1 checklist | checklist + audit | DONE: `docs/security-checklist.md` (ASVS L1) is complete, and `node scripts/check-security.mjs` passes |
| S13 | Ops: structured logs, basic metrics, optional Sentry DSN, admin CLI (create user, reset password, export workspace) | tests | DONE: JSON logs; `server/src/admin.ts`: users, stats (counts only, no one's details), create-user, reset-password, grant/grants/revoke, backup, prune-backups, sign-out-everyone. No Sentry: it would send data to a third party, so errors stay in the logs |
| S14 | Data lifecycle: export everything, delete account (30-day purge), retention | tests | DONE: Download everything (a backup zip) and Delete account (password plus a typed DELETE; any subscription cancelled; server backups roll off within 30 days) |

### B: Billing and SaaS (Stripe)
| ID | Item | Check | Status |
|---|---|---|---|
| B01 | Plans and entitlements (Free, Pro, School; storage quota, live polls, teams); `BILLING=off` unlocks everything | unit | DONE (`packages/catalog/src/plans.js`, `server/src/plans.ts`, `test/plans.test.ts`; prices are placeholders, O12) |
| B02 | Stripe Checkout, customer portal, webhooks (signature verification), subscription state machine, idempotency | stripe-mock + signed webhook fixtures | DONE (`server/src/api/billing.ts`, `test/billing.test.ts`: a stand-in for Stripe's API and signed events). Real test-mode keys need O03 |
| B03 | Billing UI: in-app pricing, upgrade, manage (portal), plan badge, lapse banner → Free keeps data | e2e (mocked Stripe) | DONE: `e2e/billing.spec.mjs` against a BILLING=on server and a stand-in Stripe (`e2e/fakes.mjs`: Checkout, portal and signed webhooks): sign-up shows the terms, pay yearly → Pro, a failed payment emails the teacher and keeps Pro, cancel → Free with the stack kept. `STRIPE_API_URL` points the server at the stand-in (tests only) |
| B04 | Trials and founding-teacher coupons | tests | DONE (`STRIPE_TRIAL_DAYS`, once per workspace; coupons are Stripe promotion codes, allowed at checkout) |
| B05 | Email adapter (SMTP) + templates (welcome, magic link, reset, team invite, payment failed) | Mailpit e2e | DONE: welcome, reset, sign-in link, team invite and payment-failed emails; `e2e/fakes.mjs` is a small SMTP server the e2e tests read (`e2e/email.spec.mjs`: reset by emailed link; sign in by emailed link). No Mailpit needed |
| B06 | School plan: invoice/PO request, seat management in team settings | e2e | DONE: schools pay by invoice; `admin.ts grant school <date> <emails…> --note` gives the plan by email (it applies at sign-up), `grants` lists the seats, `revoke` takes one back; ends on its date back to Free. Settings says "Your school pays for this plan". Tested in `test/plans.test.ts`. A self-serve seats screen can come later |
| B07 | In-app legal: terms/privacy acceptance at sign-up, essential-only cookie note, data export/delete in settings | e2e | DONE: on the paid service (the server reports `billing` when signed out), sign-up says "By making an account, you agree to the Terms of use and the Privacy policy" with links (English and French); a school's own server doesn't show it. The privacy page explains the one sign-in cookie. Export and delete were done in S. Tested in `server/test/billing.test.ts`; no e2e, because the e2e server runs without billing |

### M: Marketing site (`apps/site`)
| ID | Item | Check | Status |
|---|---|---|---|
| M01 | In the monorepo; fonts via the private folder; builds | build | DONE (Astro 7.4, which clears the Astro and sharp security advisories) |
| M02 | Navigation: Activities, Pricing, Privacy, Self-host, (GitHub once public), Sign in, Start free | link check | DONE: Tools, Pricing, Privacy, Self-host, Sign in, Start free (all to the app); a working phone menu; footer links to every page, plus GitHub now that the code is public (2026-12-01) |
| M03 | Home rewrite: positioning, three ways, real screenshots, busy-teacher scenarios | claims audit | DONE: owner's design and fonts kept; hero line, real app screens (A real school day), three ways (Free, Pro, Self-host), FAQ; no email form, downloads, $6 or sales claims |
| M04 | Pricing page from the shared plans config (CA$) + FAQ | matches the server config | DONE: `/pricing/` from `PLANS` (via `apps/site/src/site.js`) |
| M05 | Activities catalog from `packages/catalog` (icon export, search, category and detail pages) | counts match; 0 broken images | DONE: `/tools/` lists all 94 by category with the app's own icons, a search box, and an anchor per tool (one page instead of 94 thin ones) |
| M06 | Comparison page (ClassroomScreen, TeacherStack; dated and factual) | review | DONE: `/compare/` built from the parity list, dated 2026-10-13, no competitor prices; owner reviews it with O08 |
| M07 | Self-host, Privacy + district PIA helper, Terms, Credits, About, Changelog | build | DONE: Self-host renders `docs/self-host.md`, Credits renders `THIRD_PARTY_NOTICES.md`, What's new renders `docs/release-notes.md`; Privacy has the district PIA table; Terms and Privacy are drafts for O08; About waits on O16 |
| M08 | Screenshots and short clips from demo data (made-up names) | visual review | DONE: `npm run shots -- site site-math` saves `apps/site/public/shots/` from starter templates (no names); clock pinned to 8:47. No clips |
| M09 | Waitlist / contact (Pages Function; CASL wording) | staging e2e | DROPPED: no form; Start free goes to the app, and schools email (see Decisions, 2026-10-15) |
| M10 | SEO, performance and accessibility: sitemap, OG images, robots, meta; Lighthouse ≥ 90 | Lighthouse | DONE: `node scripts/lighthouse-site.mjs` (5 pages, mobile): performance 96+, accessibility, best practices and SEO 100. Fixed: grey text contrast, the yellow tagline word (`--brand-yellow-text`), heading order, underlined links in text |
| M11 | Claims audit script (site claims ↔ stable catalog ids and plans) | script passes | DONE: `scripts/check-site.mjs` (tested by planting bad links, prices, counts and claims) |
| M12 | Cloudflare Pages staging deploy (private preview) | URL reachable | TODO |

### W4: Launch strengtheners (chosen by the owner, 2026-10-16)
The owner chose all four groups, with three conditions:
- **Google sign-in only:** no Microsoft 365.
- **Nothing overwhelming.** The tools stay minimal: a teacher builds their own stacks from their own curated resources, plus the templates.
- **Their old work must come over and be usable:** templates, wallpapers and the rest.

**Rules for every W4 item (checked in the visual review):**
- No new items in the main navigation.
- An addition appears only when it applies (Today only with a plan for today, Admin only for admins, Google only when it's set up), lives in a menu that already exists, or stays invisible until used (paste, the chime key).
- The first-run screen still offers at most 6 templates, plus a blank stack.

| ID | Item | Done when | Status |
|---|---|---|---|
| W4-01 | The owner's old work comes over: the importer also takes wallpapers, PDF and music widgets with their files, galleries (→ Slideshow), saved widgets, background slideshows and screen backgrounds; it accepts the old data folder (zipped or chosen as a folder) as well as the old export | importer tests; a dry run on the real data reports counts only (no names) | DONE: `importLegacyFiles` takes the old export, a zip of the data folder, or the folder itself (Settings → Choose old data folder). The owner's own files go into the Library (wallpapers → /Backgrounds, stickers → /Stickers, galleries → /Pictures/<name>, PDFs, sounds); PDF, music and gallery widgets, saved widgets and background colours come over. Left out, each with a plain reason: anything from ClassroomScreen (stickers, template pictures and backgrounds, slideshows), annotations, activities, and a copied stack with nothing of the owner's left on it. Dry run on the real data folder: 9 classes, 32 stacks, 71 screens, 499 widgets, 17 saved widgets, 11 files, 3 class lists; 13 of the owner's pictures weren't in the folder (the report says to add them again). Tests: core legacy tests, `e2e/legacy.spec.mjs` (made-up data) |
| W4-02 | The owner's five gradient wallpapers as built-in Background choices (EN/FR names) | e2e | DONE: Sunset glow, Mint sky, Sand sunrise, Soft lavender and Dusk indigo in the Background tool (named, EN/FR). The Sticker tool can now use your own picture (the /Stickers folder). The file picker takes focus when it opens, so Esc closes it |
| W4-03 | Today on the home screen: today's periods from the planner with their stacks; Present what's on now in one tap. Hidden without a plan for today | e2e | DONE: `TodayPanel.vue` takes the Continue card's place only when today's planner cells link stacks: periods in order (12-hour times read in the day's order), Now and Next tags, Present for the current one. Weekends and days without a plan show Continue as before. `e2e/today.spec.mjs` (clock fixed to a Wednesday in Period 1) |
| W4-04 | Quick wins: paste pictures and PDFs onto a screen; pictures in the timetable; pinned stacks first on the home screen; an attention chime key; Share to Google Classroom; a feedback link | e2e + shots | DONE, all hidden until used or in existing menus:
  - paste a picture or PDF (Ctrl+V) onto a screen, kept in the Library with a dated name;
  - timetable blocks can have a schedule symbol or your own photo;
  - Pin to the top (stack menu) puts a stack first, with a 📌;
  - B rings the attention chime (listed in Keyboard shortcuts);
  - Share to Google Classroom in the share dialog;
  - More → Send feedback (an email with the version and browser).

  Found on the way: seven dialogs (Keyboard shortcuts, Share, share preview, sync choice, Recently deleted, use a template, planner cell) left focus behind them, so Esc didn't close them; `kit/dialogFocus.js` moves focus in and back. Tests: `e2e/quickwins.spec.mjs` and the share test in `e2e/server.spec.mjs` |
| W4-05 | About 50 templates by grade band and subject, in English and French (the owner reviews them); the first run still shows at most 6 | templates test; French test | DONE: 53 starter templates (40 new), across Daily, Classroom, Math (9), Language (6), STEM, Games, Arts, SEL, Brain breaks, Back to school, Teacher and Journals; every string in French (`phrases.js`). The first-run screen still shows the same 6. New check `e2e/templates-all.spec.mjs` opens every template and checks every widget on its first screen renders (laptop only); the review of all 40 found and fixed a graph that read NaN and a crowded number line. **For the owner:** read them as a teacher, and change or drop any that don't suit |
| W4-06 | Sign in with Google (OpenID Connect: state, nonce, PKCE, signed ID token), only when `GOOGLE_CLIENT_ID` is set; respects `SIGNUP_DOMAINS`; links by verified email | unit tests + e2e with a stand-in Google | DONE: `server/src/auth/google.ts` (discovery, state + nonce + PKCE, RS256 ID token checked with Node's crypto: signature, issuer, audience, expiry, nonce, verified email); `/auth/google` and `/auth/google/callback`; an existing account links by email, a new one only where sign-up is allowed (`SIGNUP_DOMAINS`, single mode). Accounts made with Google have no password (no Change password; delete needs only the typed confirmation). Found on the way: per-account rate limits keyed on no email locked out a whole school behind one address; Google, sign-in links and resets now use the per-address limit. Tests: `test/google.test.ts` (7, with a stand-in Google), `e2e/email.spec.mjs` (sign in and cancel). Hosted service: O07 |
| W4-07 | An admin page for whoever runs the server (single mode: the owner; multi mode: `ADMIN_EMAILS`): teachers, storage, plans, reset, sign out, turn off, hand over (download a teacher's work), delete | API tests + e2e | DONE: `server/src/api/manage.ts` (admins only: single mode's owner, or `ADMIN_EMAILS`): overview counts, the teacher list with search, add a teacher (temporary password), reset, sign out everywhere, turn off and on (migration 8 `disabled_at`; every sign-in route refuses it), download a teacher's work to hand over (not on the paid service: the work is the teacher's), delete (type the email; shares `deleteAccountData` with Settings), and School plans on the paid service. No admin can turn off or delete themselves. The app: Settings → This server (`AdminCard.vue`, loaded only for admins; search only past 8 teachers; your own row has no actions). Tests: `test/manage.test.ts` (7), `e2e/admin.spec.mjs`. Docs: self-host (The admin page), runbook, PIA helper |
| W4-08 | A published Docker image for Intel and ARM (GitHub Actions → GHCR on version tags); compose can use it; a Raspberry Pi note | workflow builds | DONE: `.github/workflows/image.yml` builds on version tags (and by hand), runs `scripts/check-selfhost.mjs --image` on the image, then builds amd64 + arm64 and publishes `ghcr.io/jeremy-sheeshka/classroomstack` (`1.0.0`, `1.0`, `latest`), from the public repo only. The Dockerfile runs nothing as the target platform (web build and dependencies on the builder; `scripts/prune-server-deps.mjs` keeps only the server's 10 runtime packages, 9 MB instead of 77, and refuses native code), so arm64 needs no emulation: built here and checked (ARM64 node, data owned by the server's user). `docker-compose.yml` uses the published image (`CLASSROOMSTACK_VERSION`), building from source if it can't download it. Docs: self-host (first start, Updates with `docker compose pull`, On a Raspberry Pi), runbook (Releasing a version; Going public renames the private repo and re-points the remotes, and makes the package public) |
| W4-09 | A page for each tool on the site, with a picture of the tool and a button that opens it in the app, plus a "solo" mode that shows one tool full screen without touching the teacher's saved work | site check; e2e | DONE: **Solo mode** (`?solo=<type>`, `SoloApp.vue`): one tool full screen with its own database (`classroomstack-solo`), so trying a tool never touches saved stacks; no sign-in or sync; the class list editor and file picker work inside it; a slim strip above the tool (never over it: a floating bar had covered tools' own top-right controls) with Settings, Full screen (which hides the strip), Add it to a stack (`?add=`) and Open Classroom Stack; `?lang=fr-CA` for French links. **Site:** a page per tool (`apps/site/src/pages/tools/[type].astro`, 94 pages) with a picture (87 made by `npm run shots -- site-tools`, 1.3 MB of WebP from the browser's own encoder, with a made-up class and a few taps so each tool shows its job; the 7 that need the teacher's camera, files or a web page show their icon), Open it and Add it to a stack, and more in its category. The tools list links each name to its page and "Try it" opens the tool on its own; the compare page links tools to their pages; the sitemap lists them; the tool icons' styles moved to the site's global CSS (they were blobs outside the tools list); the nav's Start free no longer wraps on phones. Tests: `e2e/solo.spec.mjs` (storage kept apart, settings, a people tool, Add it to a stack, French, an unknown tool), an a11y scan of solo mode, `check-site` (105 pages) |
| W4-10 | Re-verify everything: unit, e2e (Chromium and Firefox), shots and a visual review against the rules above, site, docs, launch check | launch-check | DONE: unit tests; e2e on laptop and touch (474, all passing after the lost-update fix) and Firefox (236 + the paste test, which faked a paste in a way Firefox rightly refuses: fixed in the test; 2 skipped by design); the visual review of every view, tool, solo mode and the site's tool pages (logged); `check-site` (105 pages); the launch check 18/20, D18 and D19 waiting on the owner as before. Fixed on the way: the offline copy over its budget (latin-ext fonts cached on first use) and the docs check not knowing Compose's own variables. First-screen JavaScript is exactly at its 160 KB budget (the starter templates are the next saving) |


### W5: Next, for the classroom, the course demo and the launch (proposed 2026-10-19, approved 2026-10-26)
Drafted at the owner's request, in priority order. The owner approved it on 2026-10-26 ("carry forth and continue working on the plan we have"). W5-13 (the LAN quiz game) moved to W6-17.
Why this order: the owner is moving their class onto the new app now, and their ETEC 534 demo (late November)
needs a poll answered from a phone in the room, which needs W5-02. The free launch comes next, because it
costs almost nothing to run; the paid service needs the owner's accounts (O03, O04, O06) first. The W4 rules
still hold: nothing new in the main navigation, and additions only where they apply.

**Priority 1: the classroom and the course demo (the next three weeks)**

| ID | Item | Done when | Status |
|---|---|---|---|
| W5-01 | Classroom launcher on the owner's laptop: one command and an app-launcher entry that builds if needed, serves the app at a fixed local address and opens it, and "install as an app" so it opens offline after the first run | It starts with one click and opens offline after the first run; README says how | DONE (2026-10-27: `npm run classroom` (`scripts/classroom.mjs`): builds when the code is newer than the build, serves the app at http://localhost:4173 (`--open` opens the browser), `--stop`, and `--install-launcher` writes two app-launcher entries (installed on the owner's laptop: "Classroom Stack" and "Classroom Stack (classroom network)" in ~/.local/share/applications). Logs go to `.classroom-data/`. README: On your laptop, for your class) |
| W5-02 | Classroom network mode: one command runs the full server on the laptop for the room (listening on the network, plain HTTP on the LAN), prints the address and a QR code, and join links and QR codes for polls and exit tickets use that address (a "student join address" setting, not `location.origin`), while the teacher keeps using localhost, which the camera, linked folders and offline need. The teacher's localhost address is the same one W5-01 serves (same port): free work is kept per address in the browser, so a different port would open with none of the teacher's stacks. A note on using a small travel router when the school network blocks devices from reaching each other | A second device (in e2e, a second browser on the network address) joins a poll by its code and votes; a stack made in W5-01's launcher is still there in network mode; `docs/self-host.md` has a "Classroom network" section | DONE (2026-10-27: `npm run classroom -- --network`: the full server on 0.0.0.0:4173 in single mode, `JOIN_URL` set to the laptop's network address (printed, with a QR code in the terminal); the server puts it in the page (`classroomstack-join`) and in its sign-in answers, and polls and exit tickets use it (`kit/joinUrl.js`). Found on the way: the offline copy kept serving the page saved before the server started, so on localhost the app now asks for a server even without the page's mark (only on localhost: the hosted site and the tests never ask). `e2e/network.spec.mjs` (a stack made in laptop mode is there in network mode; a second browser at the network address votes), `server/test/app.test.ts`; docs/self-host.md: Classroom network, with the travel-router note) |
| W5-03 | French review sheet: every French string (app, widgets, phrases, templates) beside its English in a sheet with a corrections column, for a reviewer without the repo (O15), and an importer that applies the corrections | A round trip on a sample sheet passes the locale tests | DONE (2026-10-27: `npm run french-review -- export` writes `french-review.csv` (3,567 rows: Key, English, French, Correction, Notes; plural forms paired with their English; data phrases as `phrases:<English>`), for LibreOffice, Excel or Google Sheets (commas or semicolons); `-- import file.csv` applies the Correction column to `locales/fr-CA/` in their own layout, refusing corrections that drop a placeholder like {n}. `locales/sheet.js` + `sheet.test.js` (the round trip, mutation-free, and the locale tests' checks); the sheet for O15 is made) |
| W5-04 | Tidy this file: close the stale known issues (the join page, S08; the site screenshots, M03; the tool catalog, M05: all done), drop "K04 partly done" from Now (K04 is done), and note that M09 was dropped | The Now section, Known issues and the backlog agree | DONE (2026-10-26: the stale known issues are struck through with what fixed them, M09 noted as dropped, K04 gone from Now) |

**Priority 2: the free launch (needs O02, O05 and the owner's go-ahead)**

| ID | Item | Done when | Status |
|---|---|---|---|
| W5-05 | The site ready for a free-first launch: one switch in `apps/site/src/site.js` for whether the paid service is open. While it isn't, Pricing shows Pro as coming soon (email to hear about it), Sign in is hidden, and the self-host page says the code comes with the public release | `check-site` passes in both states; Lighthouse 90+ | DONE (2026-10-27: `LAUNCH` in `apps/site/src/site.js` (`{ paid: false, code: false }` for now; `OPEN=paid,code` for one build). While the hosted service is closed: no Sign in, Pro and School say "Soon" with no prices (placeholders, O12) and "Tell me when it opens" (an email), Free says no account; the FAQ, About, terms (Pro's price), Products, pricing page and release notes (`<!-- needs: paid -->`) follow. While the code isn't public: the self-host page says it comes with the public release, and nothing else offers a school's own server or classroom network mode. `check-site` checks the launch state and then everything open (all four states pass) and fails on a Sign in link, a price or Get Pro while closed. Lighthouse on the free-first build: 98+ / 100 / 100 / 100. The runbook: What the site offers) |
| W5-06 | Production deploy: a script (and a GitHub Action run by hand) that builds the site for classroomstack.com and the free app for app.classroomstack.com on Cloudflare Pages, checks the security headers and smoke-tests both afterwards. It never runs without the owner's say-so | A dry run against the staging project passes; the runbook has the steps | DONE, but the staging run waits on O02 (2026-10-27: `scripts/deploy-production.mjs`: a dry run (the default) builds both, runs check-site and the budgets, serves both the way Pages does (their new `_headers` files) and smoke-tests them: every sitemap page, a 404, the security headers, year-long caching of build files, the join page and offline files, no server mark, and the app starting in a browser with no errors; `--staging` deploys previews and smoke-tests them; `--production --confirm=classroomstack.com` only from a clean main that CI has passed, then waits for both addresses to serve the new build and smoke-tests them. The Deploy action (`.github/workflows/deploy.yml`) runs it by hand only. `apps/web/public/_headers` carries the server's security headers (`server/test/app.test.ts` keeps them the same). The local dry run passes (and fails when a header is removed); the staging and production runs need O02. Runbook: The site and the free app) |
| W5-07 | First-screen headroom: load the starter templates lazily (first-screen JavaScript is exactly at its 160 KB budget) | Budgets pass with 5 KB or more to spare; the first run, Templates and Find still show the templates (e2e) | DONE (2026-10-26: first-screen JavaScript 154 KB of 160 (was 160): the first screen reads `@classroomstack/templates/meta` (ids and categories, 2.6 KB), and the templates load only for the first-run cards (when the stacks have been read and there are none), Templates and Quick find; `meta.js` is tested against the full list. Also fixed: Quick find gave every starter template the same id. e2e: home, find, scenarios, templates-all, french, errors) |
| W5-08 | Moving work to the online address: free work lives in one browser, so a short note in the app and on the site on moving from the laptop copy to app.classroomstack.com with a backup | e2e: a backup made at one address restores at another | DONE (2026-10-27: Settings → Backups says how to move to another computer or address (EN, FR); the site's FAQ has "Can I move my work to another computer?"; the README's laptop section says how to move from http://localhost:4173 to app.classroomstack.com. `e2e/home.spec.mjs`: a backup downloaded at the preview's address restores at the test server's, laptop and touch) |

**Priority 3: the paid service (needs O03, O04 and O06)**

| ID | Item | Done when | Status |
|---|---|---|---|
| W5-09 | A setup script for a fresh Canadian server (Docker, firewall, the hosted compose files, a non-root deploy user), tried on a throwaway staging server | A fresh server reaches a passing `check-staging` with one script | TODO |
| W5-10 | Nightly backups off the server: to a Canadian bucket, deleted after 30 days, with a monthly restore drill (the privacy policy's promise, O17) | A restore from the bucket passes the `check-selfhost` drill | DONE, but the real bucket waits on O17 (2026-10-27: `scripts/backup-offsite.sh` (nightly, by cron): a backup inside the container, older ones deleted there, the folder copied to `/srv/backups` in place of the old copy, then `rclone sync` to the bucket, so nothing stays anywhere longer than 30 days, and it never syncs a copy without tonight's backup. `scripts/restore-drill.sh` (monthly): the newest backup from the bucket into a throwaway copy, which must start and hold its accounts. `scripts/check-backups.mjs` practises both with Docker and a stand-in bucket (rclone's S3 server): an old backup reaches the bucket, then is gone from the container, the server and the bucket; a failed night leaves the bucket alone; the drill passes. Found on the way: the runbook's cron line merged each night's copy into the old one and synced with `--max-age`, so backups older than 30 days would have stayed in the bucket (the test fails with that line). Runbook: Backups) |
| W5-11 | Uptime and error alerts: health monitoring with emailed alerts, on a free tier the owner picks | A stopped server sends an alert | TODO |
| W5-12 | A Stripe test-mode run on staging with the owner's own test account: subscribe, a failed payment, the portal, cancel, and the tax settings | The runbook's Payments test passes on staging | TODO |

**Priority 4: after launch, or if time allows**

| ID | Item | Done when | Status |
|---|---|---|---|
| W5-13 | A LAN quiz game (Kahoot or Gimkit style) on the existing poll rooms: the teacher's question sets, students join by code, a live leaderboard; works in classroom network mode (the owner's "perfect world" idea) | A scenario test: a 5-question game with 3 devices | MOVED to W6-17 |
| W5-14 | Finish K06: versioned widget state with migrations, and the ActivityShell (title, settings, help) | K06's checks | DONE (2026-10-27: `useWidgetState(props, defaults, { version, migrate })`: saved data carries its version (`_v`), older data is brought up step by step when it loads or arrives later (an undo, another computer), what a step changed is saved straight away with the version so it runs once, and data from a newer version is left alone. The Music tool (one song → a playlist) and the Journal (the old starter list → the bank) use it in place of their own `onMounted` patches, which only ran when the tool was on screen; the Library places music in the current shape. 5 new tests in `kit/widgetState.test.js` (mutation-checked); e2e library, wave6 and legacy pass. No ActivityShell: see Decisions, 2026-10-27) |
| W5-15 | Sharing templates between teachers (a gallery) | A design, agreed with the owner, first | TODO (needs a design agreed with the owner) |
| W5-16 | The build warning about `backups.js`, which is imported both statically and dynamically, fixed without an import cycle | The build prints no warning | DONE (2026-10-26: `status.js` no longer imports `backups.js`; App registers the out-of-space message's backup with `setBackupAction`. The build prints no warning; `e2e/errors.spec.mjs` passes) |

### W6: The owner's ideas and the best of Lesson Launchpad (approved 2026-10-26)
Where these come from:
- **The owner's note** "ideas for project" (2026-10-26): Lesson Launchpad, group organizer, do now ("today"), automatic music, automations, playlist integrations, music notes by drag and drop with random rhythms, a sound decibel reader, a journal topic organizer, map tools, a participation tracker.
- **Lesson Launchpad** (lessonlaunchpad.com), studied from the owner's local study copy in `~/lessonlaunchpad-clone` (third-party: its code, text, pictures and sounds are never copied; see Decisions, 2026-10-26). Its edge over ClassroomScreen and TeacherStack is *classroom automation*: on the bell schedule the screen changes class by itself, starts transition music, shows the warm-up timer, a reminder, a birthday message and a clean-up countdown, and moves through the agenda. Also worth matching: a daily agenda, a sound meter with a history, a soundboard, a screen cover, number keys for timers, a setup checklist, and slides and docs shown inside the screen.
- **The final project proposal** (ETEC 534, `~/Desktop/ubc/etec-534/Sheeshka - Final Project Proposal.pdf`): its list of widgets names "participation trackers" and "live decibel meters", its media list names "music/playlist integrations", and its future work names LAN games like Kahoot, Gimkit or Blooket on a classroom router.

The W4 rules still hold: nothing new in the main navigation (Routines is a tab in My class), additions appear only where they apply, and the first run still offers at most 6 templates.

| ID | Item | Done when | Status |
|---|---|---|---|
| W6-01 | **Routines, the data and the clock (core):** a `routines` collection (a class, a name, on or off, weekdays, a start: a clock time, the start of a period, or N minutes before a period ends; and steps at minute offsets: open a stack or screen, show a timer, play music, stop the music, show a message, ring a sound, go to the next screen). Pure functions say which steps are due now and which timers and messages are showing at any moment, so a reload mid-routine shows the same thing | unit tests: clock and period starts, afternoon times read in the day's order, weekdays, paused today, each step fires once, a reload part-way through, a period that no longer exists | DONE (2026-10-26: `routines` collection (IndexedDB version 4; syncs and backs up like any collection), `repo.routines`, settings `routinesPausedUntil`, and `src/routines.ts`: `parseClock`, `periodTimes` (now shared with Today), `routineStart`, `stepsOn`, `dueEvents` (per-action lateness: a stack opens up to 10 minutes late, a sound only within 30 s; several stacks due → only the latest), `showingNow` (timers stay 8 s past zero; the latest music wins; a stop step ends earlier music), `nextSteps`. `test/routines.test.ts` (19), mutation-checked (5 of 5 caught); a version 3 database upgrades with its data kept) |
| W6-02 | **Routines in the app:** My class → Routines (list, on/off, an editor, five starting ideas: morning arrival, tidy-up before a break, a brain break, do now, home time). One window runs them (a Web Lock); a projector window shows their timers and messages. A small "routines" strip shows what's next, with Pause today and Skip; Today on the home screen shows the next routine; a log of what ran today. English and French | e2e with a fixed clock: a routine opens its stack, shows its timer and message, and a reload part-way through shows the same; pause and skip work; axe clean | DONE (2026-10-27: My class → Routines (`components/classroom/RoutinesTab.vue`, `RoutineEditor.vue`): today's timeline, cards with an on switch, Try it now, edit, copy, delete; five starting ideas that fit the class's periods (`data/routineIdeas.js`, tested); Pause today or through a date. `data/routines.js` runs them: the leader window (a Web Lock; never a projector window) does the events once (done steps kept per day), every window shows the same timers and messages; a step opening a stack presents it, with a toast to go back. `RoutineLayer.vue` (loaded only once there are routines or a quick timer): messages and timers share the top row over the page (never over the rail), music in the rail's foot (floating, faded, while presenting), and the next-routine chip with Skip, Pause today and Open Routines in the rail's foot. Found on the way: the runner read a new class's empty periods instead of the starter ones; a timer covered a message's close button; the chip covered page buttons (moved into the rail); the popover was a menu holding a list (axe). Tests: `e2e/routines.spec.mjs` (fixed clock: open, timer, message, reload part-way, hide; try, skip, pause, resume, off; number keys), axe on the tab, editor and popover; shots `routines`, `routine-editor`, `routine-overlays` reviewed) |
| W6-03 | **Music that plays itself:** (2026-10-27: the shared player `data/music.js` and the built-in music, `kit/music/generate.js` + `engine.js`, tested, are done and used by routines; the Music tool's playlists and streaming links are next)  one shared player for the Music tool and routines: a playlist of the teacher's own songs from the Library (shuffle, repeat, next), built-in music made in the browser (calm, focus, upbeat; our own generative music, nothing to license), play for N minutes with a fade, and streaming playlists by link (YouTube, Spotify, Apple Music) in the Music tool | e2e: a playlist plays its next song; a routine starts and stops built-in music; a streaming link shows its player | DONE (2026-10-27: the Music tool plays built-in music (calm, focus, upbeat), your songs as a playlist (shuffle, repeat or once; the first song is one tap, more with Add songs), for N minutes or until stopped, through the shared player, so it keeps playing across screens with a stop in the rail's corner; a streaming playlist by link shows the service's own player (YouTube, Spotify, Apple Music, SoundCloud via `kit/embedUrl.js`). `e2e/wave6.spec.mjs`, `e2e/library.spec.mjs`) |
| W6-04 | **Do now:** the day's warm-up on the board: one per weekday or the next from a list each school day, an optional short timer, and an answer to reveal | e2e (add, today's task, next day, reveal, reload, touch) | DONE (2026-10-27: `DoNowWidget.vue` and `kit/data/donow.js` (tested): a task per weekday or the next from a list each school day, an answer to reveal (hidden again the next day), its own timer. `e2e/wave6.spec.mjs`) |
| W6-05 | **Agenda:** today's steps with minutes; tap to check off; the step that's on now stands out; start a step's timer; or fill it from today's planner | e2e | DONE (2026-10-27: `AgendaWidget.vue` and `kit/data/agenda.js` (tested): steps with minutes, check off, the current step stands out, a step timer that carries on to the next step, a new day starts fresh, or today's planner for the stack's class. `e2e/wave6.spec.mjs`) |
| W6-06 | **Participation tracker:** the class list as names to tap when a student shares; who hasn't had a turn yet; a fair "who's next" from those with the fewest turns; counts hidden from the room unless shown; a new lesson starts fresh; the teacher can download the day's tallies | e2e; counts not on the board by default | DONE (2026-10-27: `ParticipationWidget.vue` and `kit/data/participation.js` (tested): tap to tally, ticks not numbers on the board until Show counts, a fair Who's next (fewest turns, never the last one twice), Not yet, Undo, New lesson, a CSV of today and the last 30 days. `e2e/wave6.spec.mjs`) |
| W6-07 | **Group organizer** (the group maker grows up): random groups or by hand (tap a name, then a group, or drag), named groups, saved sets per tool ("Reading groups", "Table groups"), students not in a group | e2e: make, move, name, save a set, switch sets, reload | DONE (2026-10-27: the Groups tool (`GroupMakerWidget.vue`, `kit/data/groups.js`, tested): random or by hand (tap a name then a group, or drag), named groups, saved sets to switch between, a tray for students not in a group, students who left drop out. `e2e/wave6.spec.mjs`) |
| W6-08 | **Sound meter with decibels:** an estimate in decibels with a one-tap "this is quiet" calibration, a graph of the last minutes, how long the room stayed under the line, and a star for each quiet stretch. Still measured, never recorded | e2e with the fake microphone | DONE (2026-10-27: the Noise meter shows a face or an estimate in decibels with a This is quiet calibration, a five-minute graph, how long it stayed quiet, and stars for quiet stretches (stars kept for the day). `e2e/wave6.spec.mjs` with the fake microphone) |
| W6-09 | **Journal topics:** a prompt bank sorted by topic (our own starter prompts in English and French), today's prompt that doesn't repeat until the topic's prompts are used, a list of what's been used, and the teacher's own prompts | e2e | DONE (2026-10-27: the Journal tool (`JournalWidget.vue`, `kit/data/journal.js`, tested): 43 starter prompts in seven topics (the 20 earlier prompts kept and sorted in), your own prompts with a topic (`Topic | prompt`), Today's prompt from the unused ones, kept all day, a used count and Start over; journals that kept the old default list move to the bank. `e2e/wave6.spec.mjs`) |
| W6-10 | **Rhythm builder:** drag or tap note values (ta, ti-ti, ta-a, rests, tika-tika and more) into bars of 2, 3 or 4 beats; play it back with a moving highlight; random rhythms by level; syllables or counting under the notes. Notes drawn as our own SVG | e2e: build a bar, play, random, reload | DONE (2026-10-27: `RhythmBuilderWidget.vue` and `kit/data/rhythm.js` (tested): 11 note values drawn as our own SVG, tap or drag into 1–4 bars of 2, 3 or 4 beats, tap a note to take it out, random bars that always add up (4 levels), syllables or counting, a woodblock with a count-in, a moving highlight, loop. `e2e/wave6.spec.mjs`) |
| W6-11 | **Maps:** Map of Canada (provinces and territories, names, capitals, tap to name, colour, find-it quiz), World map (continents and oceans, the same), and a Compass rose; from Natural Earth (public domain), drawn by our own script | e2e; credits list Natural Earth | DONE (2026-10-27: a Maps category with Map of Canada (13 provinces and territories, short or full names, capitals with Ottawa's star, explore, colour, a find-it quiz by name or by capital, places numbered so the answer isn't given away), World map (continents and oceans; a tap on the water is the nearest ocean) and Compass rose (4 or 8 points, explore, quiz). `tools/gen-maps.mjs` draws them from Natural Earth (public domain; Lambert conic for Canada, Equal Earth for the world; French Guiana goes with South America); `kit/data/maps/` 38 + 70 KB, loaded with the tools. Credited in THIRD_PARTY_NOTICES. New icons Map and Compass. `e2e/wave6.spec.mjs`; pictures reviewed) |
| W6-12 | **Soundboard:** applause, drum roll, ta-da, correct, oops, countdown, and more, all made in the browser (keys 1–9), plus the teacher's own sounds from the Library | e2e | DONE (2026-10-27: `SoundboardWidget.vue` and `kit/soundboard.js` (12 sounds made in the browser, each tested with a stand-in audio context), keys 1–9 while it has focus, the teacher's own sounds from the Library. `e2e/wave6.spec.mjs`) |
| W6-13 | **Scrolling text:** the Text tool can scroll its words across like a news ticker (announcements), slow or fast | e2e | DONE (2026-10-27: the Text tool's Scroll across like a news ticker setting (and its speed): every line one after another, still with reduced motion. `e2e/wave6.spec.mjs`) |
| W6-14 | **Number keys while presenting:** 1–9 start a timer of that many minutes over the board (the routines' timer), 0 stops it; listed in Keyboard shortcuts | e2e | DONE (2026-10-27: 1–9 while presenting start a timer over the board (`data/overlays.js`, kept in this browser so a reload or a projector window shows it; −1/+1/×), 0 stops it; not while a widget or dialog has the keyboard (the drum pad uses number keys); listed in Keyboard shortcuts. `e2e/routines.spec.mjs`) |
| W6-15 | **Screen shade while presenting:** cover the board and drag the shade down to reveal it bit by bit | e2e | DONE (2026-10-27: while presenting, Shade (next to Exit) or S covers the board below a grip; drag it or use the arrow keys on it to show the board bit by bit; a projector window shows the same shade (`shadeOnProjector`). Listed in Keyboard shortcuts. `e2e/wave6.spec.mjs`) |
| W6-16 | **Get your room ready:** a short checklist on the home screen for a new teacher (students, the day's times, today's stacks in the planner, a routine, a backup), ticked off by what they've done; hidden once done or dismissed | e2e | DONE (2026-10-27: `GetReady.vue` on the home screen once there's a stack: add the class list, set the day's times, today's stacks in the planner, a routine, a backup, each ticked off from the data and with a button that goes there; Hide this list (settings `getReadyHidden`). `e2e/wave6.spec.mjs`) |
| W6-17 | **Class quiz game on devices** (was W5-13): the teacher's question sets, students join by code with a nickname, a timer per question, points for right and quick answers, a top-five leaderboard; on poll rooms, so it works in classroom network mode | a scenario test: a 5-question game with 3 devices | DONE (2026-10-27: the Class quiz tool (`QuizGameWidget.vue`, `kit/data/quizgame.js`: "Question | right | wrong…" lines, answers mixed up) on a new room kind `quiz` (`server/src/api/quiz.ts`: nicknames tidied and unique, at most 60 players, one answer a question within its time, 500 points for a right answer plus up to 500 for speed, leaderboard, podium; teacher steps start, reveal, next, end, restart). The board reveals the answer by itself when time is up or everyone has answered. The join page plays it (nickname, lobby, coloured answers, how you did, final rank). Works in classroom network mode. Tests: `server/test/quiz.test.ts`, `e2e/quizgame.spec.mjs` (5 questions, 3 devices); pictures reviewed) |
| W6-18 | **Birthdays:** a birthday (month and day, no year) in a student's profile; on the day, a "Happy birthday" message on the home screen and in routines' messages. Student information, so it stays on the device like the class list | e2e | DONE (2026-10-27: a birthday (month and day, never the year) in a student's profile (`StudentSchema.birthday`, kept with the class list); on the day, a Happy birthday note over the board and pages (`overlays.birthdays`, hidden for the day with ×). Found on the way: the month and day each saved only when both were set, so the first one chosen was undone; a draft keeps them until both are. `e2e/wave6.spec.mjs`) |
| W6-19 | **Your slides and docs on a screen:** paste a sharing link from Google Slides, Docs, Sheets or Drive, Canva, PowerPoint or Word online, YouTube or Vimeo, and the Embed tool shows it in its embeddable form, or says in plain words how to share it so it can | unit tests for every link kind; e2e | DONE (2026-10-27: `kit/embedUrl.js` (tested): Google Slides, Docs, Sheets, Drive files and folders, Forms, Canva view links, YouTube (no cookies; playlists; start times), Vimeo, Spotify, Apple Music, SoundCloud; Canva edit links and Office online links show a note on how to share them; only http(s). The Embed tool uses it. `e2e/wave6.spec.mjs`) |
| W6-20 | **The site and the comparison:** a page for every new tool (with a picture), Routines on the home page, Lesson Launchpad added to the comparison (dated, factual, no prices), the parity list extended with its features, release notes | `check-site`; `check-parity` 100% | DONE (2026-10-27: pictures for the nine new tools and fresh ones for Groups, Journal, Soundboard and the Noise meter (`npm run shots -- site-tools`; the Noise meter listens to Chromium's stand-in microphone, `e2e-shots/noise-meter.shots.mjs`; the Class quiz's is a real game on the test server, `SITE_SHOT=1 npx playwright test e2e/quizgame.spec.mjs`). Tools that need a server (`needs: 'server'` in the catalog: the Class quiz) have their page and a section on /tools/, but every count and "free" on the site is about the 102 tools that are free in a browser; Pro lists the Class quiz. Routines on the home page ("Right on time", `npm run shots -- site-routines`); Lesson Launchpad on /compare/ (its main features, checked 2026-10-26, no prices); release notes. Found on the way: the Soundboard's last row was cut off in a wide, short widget (pads now share the height); a tool opened on its own never asked who was signed in, so live polls and the quiz didn't work there (it asks now, still no sync); the join limit (3,000 a minute per address) was too low for a school sharing one address (12,000). `check-site` PASS (114 pages), `check-parity` 86/86) |
| W6-21 | **Re-verify everything:** unit, e2e (laptop, touch, Firefox), shots and the visual review of every new view and tool in both languages, the overflow checks, the site, docs, budgets, the launch check | launch-check | DONE (2026-10-27: unit tests; e2e on laptop and touch (543 passed, 5 skipped by design; one intermittent failure led to a real fix, the student profile's lost change) and Firefox (270 passed, 4 skipped); `npm run shots` with both overflow checks empty after the compass fix; the visual review (logged: French spacing, the soundboard's applause, the site's pictures); the site in all four launch states; docs; budgets; the self-host and backup drills; the launch check 18/20, the two left waiting on the owner (D18: O02; D19: O14)) |

### W7: Gynzy's and TeacherScreen's tools (asked for by the owner, 2026-10-27)

- **The ask (2026-10-27):** "look over the websites https://www.gynzy.com/en and teacherscreen.com so that the webapp we are building has the same tools widgets, capabilities and functionality as these websites".
- **Studied** from their public pages on 2026-10-27 (gynzy.com/en: its tool list in eight groups; teacherscreen.com, /features and /tools: its toolkit in nine groups), as ideas only, like the other three (Decisions, 2026-10-27). Already covered: about 60 of Gynzy's 75 tools and 60 of TeacherScreen's (timers, clocks, pickers, groups, seating, attendance, traffic light, noise meter, work symbols, maps, fractions, base ten, rekenrek, ten frames, money, number line, charts, dice, memory, bingo, game show, polls, exit tickets, quizzes, flashcards, word search, scoreboard, video, slides, QR codes, drawing, and so on).
- **Not matched, on purpose (see Decisions):** AI generation (TeacherScreen's image, video, music and text generators, lesson builder and worksheet builder), tools that send the class's work to another company (live weather, Wolfram Alpha, Google Translate), camera body tracking (air writing, gesture and pose games), each company's own video games (Save the Robot, Typing Invaders and the like; we have our own games), TeacherScreen's design and animation studio, and Gynzy's lesson library (our own templates instead).

| ID | Item | Done when | Status |
|---|---|---|---|
| W7-01 | **Calculator** (Gynzy): big keys, the sum as it's typed, a history to read back | e2e | DONE (2026-10-27: `CalculatorWidget.vue`, `kit/data/calc.js` (no eval; order of operations, brackets, a minus in front, percent, decimal commas; 10 significant digits, so 0.1 + 0.2 is 0.3; ÷ 0 says nothing): keys or typing, the answer hidden until asked for, the last sums to reuse. Unit tests and `e2e/wave7.spec.mjs`) |
| W7-02 | **Thermometer** (Gynzy): set or read a temperature in °C (and °F), below zero too | e2e | DONE (2026-10-27: `ThermometerWidget.vue`: drag the red line, arrow keys, − and +; −40 to 40, −10 to 50 or 0 to 100 °C; °F beside; marks for freezing, a warm room, the body and boiling; hide the reading; random. e2e) |
| W7-03 | **Measuring cup** (Gynzy): fill it, read the millilitres; litres too | e2e | DONE (2026-10-27: `MeasuringCupWidget.vue`: 250 mL to 2 L, drag the water, arrow keys, − and +, litres too, hide the amount, random. e2e) |
| W7-04 | **Metric converter** (Gynzy's metric system): a value in one unit across the place-value chart of units (length, mass, capacity) | e2e; unit tests for the conversions | DONE (2026-10-27: `MetricWidget.vue`, `kit/data/metric.js` (the decimal point moved on the digits, so exact): length, mass, capacity; the chart of units with the ones digit under its unit; the amount in the common units, hidden until tapped if you like. Unit tests and e2e) |
| W7-05 | **Number bonds** (Gynzy): a whole and its parts, any part hidden to find | e2e | DONE (2026-10-27: `NumberBondsWidget.vue`: two or three parts, − and + on each, tap a circle to hide it, a new bond within 10, 20 or 100 with one hidden. e2e) |
| W7-06 | **Graph maker: pie chart and line graph** (Gynzy) | e2e | DONE (2026-10-27: the Graph maker's circle graph (each group's share, in %) and line graph (the groups in order, joined), from the same counts as the bar graph. e2e) |
| W7-07 | **Random number** (Gynzy's number generator): between two numbers, without repeats if you like | e2e | DONE (2026-10-27: `RandomNumberWidget.vue`: between any two numbers, a short roll, no repeats until each has come up, the last few below. e2e) |
| W7-08 | **Small additions** (Gynzy): the Visual timer as a sand timer (hourglass), the Rekenrek as a bead string of 100, the Teaching clock in 24-hour time with day and night, a set square in the Protractor, timed Flashcards that turn over by themselves, picture Bingo (emoji), a timed sprint in the Problem generator, the Link button going to a screen of the stack, circles in Draw (Gynzy's drawing compass), and a list of videos in Video (TeacherScreen's video playlist) | e2e for each | DONE (2026-10-27: the Visual timer as a sand timer (in its settings); the Rekenrek's bead strings of 20 and 100 (arrow and Page keys); the Teaching clock's 24-hour time, before and after noon carried by the minute hand, with a sun or moon; the Protractor as a set square; Flashcards that turn over by themselves every 3, 5 or 10 s; picture Bingo (35 pictures, named in English and French for reading aloud and on the cards); the Problem generator's one-minute sprint; the Link going to another screen of the stack (the stack view provides its screens); circles in Draw, drawn like a compass; a list of videos in Video. Descriptions updated. e2e) |
| W7-09 | **Spotlight while presenting** (Gynzy, TeacherScreen): the board dark but for a circle you move and size | e2e | DONE (2026-10-27: while presenting, Spotlight (or L) darkens the board but for a circle that follows the pointer; the wheel, or + and −, sizes it; the projector window shows the same. In Keyboard shortcuts. e2e) |
| W7-10 | **Cover** (Gynzy's cover and answer frame): a card that hides what's under it until you reveal it | e2e | DONE (2026-10-27: `CoverWidget.vue`, a see-through tool (`clear`): an opaque card with your words and colour (its settings) until tapped, then only a small button to cover again. e2e) |
| W7-11 | **Flip tiles** (Gynzy): numbered tiles that turn over to show a word, a picture or an answer | e2e | DONE (2026-10-27: `FlipTilesWidget.vue`: up to 30 tiles ("front | back", or just backs, numbered), each a FlipCard; turn all over or back, shuffle. e2e) |
| W7-12 | **Read aloud** (Gynzy, TeacherScreen text to speech): the words highlighted as they're read, at a speed you choose, with the computer's own voices only | e2e | DONE (2026-10-27: `ReadAloudWidget.vue`: the computer's own voices only (`kit/speech.js`), each word lit from the voice's word events, tap a word to read from there, pause, go on, stop, slow to fast, English or French; a note when there's no voice. e2e with a stand-in voice) |
| W7-13 | **Word cloud** (TeacherScreen): typed on the board, or sent from students' devices by code, the most-sent words biggest | server test; e2e | DONE (2026-10-27: a room kind `cloud` on the server: up to three words a device (30 letters, no repeats), counted together in any case, the board sees counts and never who sent what (`server/test/rooms.test.ts`). The join page sends them one at a time. `WordCloudWidget.vue`: typed words and devices' words in one cloud, the most-sent biggest and in the middle, tap a word to take it out (and show them again), a Get Pro offer on Free like a poll's. e2e on the board and on the test server with the join page) |
| W7-14 | **Hall pass** (TeacherScreen): who's out, and for how long | e2e | DONE (2026-10-27: `HallPassWidget.vue`: the class list; going to the washroom, for water, the office or the library; one, two or three out at a time, each with how long (amber after ten minutes); Back; today's passes shown if wanted, fresh each day, on this computer. e2e) |
| W7-15 | **Learning goals** (TeacherScreen's learning objectives): "We are learning to…", with "I can…" success criteria to tick | e2e | DONE (2026-10-27: `LearningGoalsWidget.vue`: "We are learning to…" and "I can…" criteria to tick, edited as lines. e2e) |
| W7-16 | **Sticky notes** (TeacherScreen): a board of notes to add, colour, move and tidy | e2e | DONE (2026-10-27: `StickyNotesWidget.vue`: up to 40 notes, write, colour, drag by the strip (or arrow keys), remove, tidy into rows. e2e) |
| W7-17 | **Rubric** (TeacherScreen): criteria by levels, a level to highlight | e2e | DONE (2026-10-27: `RubricWidget.vue`: BC's proficiency scale (Emerging, Developing, Proficient, Extending) and three sample writing criteria, a box to mark per criterion, edited as text. e2e) |
| W7-18 | **Four corners** (TeacherScreen): four answers in the room's corners, and a timer to move | e2e | DONE (2026-10-27: `FourCornersWidget.vue`: a question's four answers in the corners with a countdown to move (a chime at the end), or the game where a corner is called at random, with rounds. e2e) |
| W7-19 | **Venn diagram** (TeacherScreen's charts and diagrams): two or three circles, words to drag in | e2e | DONE (2026-10-27: `VennWidget.vue`: two or three circles, words dragged in (or moved with the arrow keys), which circles each is in worked out from where it is, counts and what's shared. e2e) |
| W7-20 | **Dismissal** (TeacherScreen's dismissal queue): home-time groups (buses, walkers, pick-up), ticked off as students go | e2e | DONE (2026-10-27: `DismissalWidget.vue`: ways home set up once (buses, walkers, pick-ups, after-school care), students ticked off as they go, a group called (lit, with a chime), fresh each day. e2e) |
| W7-21 | **Crossword** (TeacherScreen): made from your words and clues; check, reveal, print | unit test for the layout; e2e | DONE (2026-10-27: `CrosswordWidget.vue` with `kit/data/crossword.js` (unit-tested: crossings agree, no words side by side, numbered in reading order, words that fit nowhere listed, the same words give the same crossword; capitals without accents, as crosswords are written). Type along a word (arrows, Backspace), Check, show a word or all, print with the answers on a second page. e2e) |
| W7-22 | **Code lock** (TeacherScreen's escape rooms): the right code opens a message or the next clue | e2e | DONE (2026-10-27: `CodeLockWidget.vue`: numbers or letters (up to 8), keypad or typing, a wrong code shakes it, the right one shows your message; tries counted. Effects from a shared `playEffect()` in `kit/soundboard.js`. e2e) |
| W7-23 | **Hot potato** (TeacherScreen): music that stops at a random moment | e2e | DONE (2026-10-27: `HotPotatoWidget.vue`: the built-in upbeat music (the shared player), stops between the shortest and longest times you set, with a whistle; rounds counted; never stops music another tool has taken over. e2e) |
| W7-24 | **Reaction timer** (TeacherScreen): wait for it, tap; the fastest of the class | e2e | DONE (2026-10-27: `ReactionTimerWidget.vue`: wait for green, tap or the space bar; too soon is too soon; the fastest eight with names. Colours dark enough for white words. e2e) |
| W7-25 | **Birthday cake** (Gynzy): a name, candles to light and blow out (tap, or the microphone) and a song | e2e | DONE (2026-10-27: `BirthdayCakeWidget.vue`: a name and up to 15 candles, blown out by a tap, Enter, or blowing at the microphone (measured, never recorded); confetti and a cheer; Sing along plays the birthday tune (from 1893, free for anyone) from notes; today's birthdays from My class one tap away. e2e) |
| W7-26 | **Get to know you** (TeacherScreen's ice breakers): two truths and a lie, find someone who, stand up sit down, would you rather and more, with our own prompts | e2e | DONE (2026-10-27: `GetToKnowWidget.vue`: Stand up, sit down (one prompt at a time); Find someone who (a 4×4 grid, printed); Two truths and a lie and Common ground (steps and a timer). Our own prompts, EN and FR. (Would you rather is its own tool already.) e2e) |
| W7-27 | **Weather** (TeacherScreen; for morning meeting): the class says what it's like outside today; no weather service | e2e | DONE (2026-10-27: `WeatherWidget.vue`: the sky (8 kinds) and the temperature as the class reads it, what to wear, and the week saved day by day. No weather service. e2e) |
| W7-28 | **Map of Europe** (Gynzy), drawn from Natural Earth like the others | e2e | DONE (2026-10-27: `EuropeMapWidget.vue`; `tools/gen-maps.mjs europe` draws `kit/data/maps/europe.js` from Natural Earth's 1:10m countries in its United States point-of-view edition, whose borders in Europe are the ones Canada recognises (Crimea in Ukraine, Kosovo a country, Cyprus whole; checked against the default edition, which has Crimea in Russia). Lambert azimuthal equal-area; the land around in grey; 47 countries, the six smallest as dots. Labels fitted by `kit/data/mapLabels.js` (unit-tested): names where they fit, on two lines, or codes. Explore, colour, quiz (names or capitals), seas. e2e) |
| W7-29 | **Linking cubes** (Gynzy's building blocks): coloured cubes that snap into trains | e2e | DONE (2026-10-27: `LinkingCubesWidget.vue` with `kit/data/cubes.js` (unit-tested): ten colours; tap to add after the last cube or drag onto the mat; a drag takes a cube and the rest of its train (so it moves or splits a train); off the mat puts cubes away; counts per train; arrow keys and Delete. e2e) |
| W7-30 | **Label a picture** (TeacherScreen's labelling diagram): your picture, numbered pins and labels to show or hide | e2e | DONE (2026-10-27: `LabelPictureWidget.vue`: our own drawing of a plant to start (flower, leaf, stem, roots), or your picture; numbered pins whose labels show when tapped (or all); Edit to place pins with a tap (or from the keyboard, in the middle), drag them, type labels. e2e) |
| W7-31 | **Buzzers on students' devices** (TeacherScreen's quiz buzzers): who buzzed first, for the Quiz board | server test; e2e | DONE (2026-10-27: `BuzzersWidget.vue`: on this screen, two to four team buttons (or keys 1 to 4), first press wins, the rest disabled until Next question; on students' devices (Pro, as the other live tools), room kind `buzz` in `server/src/api/rooms.ts`: a name once (as the quiz's nickname), one buzz a round, the board's list in arrival order with the gap after the first, Next question, buzzers off; the student page shows your place (ordinals by the language's own rules). `useRoom` takes its own interval (buzzers: 0.5 s). Server tests (incl. 30 at once); e2e. The privacy page, the PIA, the FAQ and pricing say what's asked for now: a name for the Class quiz and buzzers (the policy had said students are never asked for names, untrue since the Class quiz)) |
| W7-32 | **Activity clock** (Gynzy's instruction clock): the agenda's steps as coloured parts of a clock face | e2e | DONE (2026-10-27: `ActivityClockWidget.vue`: steps as lines of "what | minutes", started now or at a time; the next hour's steps as coloured parts of the minute ring, each shrinking as its time runs out; the current step and its minutes left; a chime as each ends. e2e) |
| W7-33 | **The comparison, the site and the release notes:** Gynzy and TeacherScreen on /compare/ (their tools, checked 2026-10-27, what's not matched and why, no prices), a picture and page for every new tool | `check-site`; `check-parity` 100% | DONE (2026-10-27: /compare/ adds Gynzy's whiteboard tools and TeacherScreen's widgets (checked October 27, 2026) from the parity list, and "What we left out, on purpose" with the reasons, no prices; a picture for every new tool (29, `npm run shots -- site-tools` with setups that show each one at work) and its page from the catalog; release notes, FAQ, pricing and product cards name word clouds and buzzers on devices. `check-site` passes; `check-parity` 229/229) |
| W7-34 | **Re-verify everything** (as W6-21) | launch-check | DONE (2026-10-27: CI green on every push; e2e laptop and touch 673 passed, 5 skipped; Firefox 332 passed, 4 skipped, and its 2 failures were the tests' own (the Spotlight test pointed at exactly 20%, which Firefox gives as 19.97%; "small additions" waits about 10 s on purpose and ran out of time, now two tests); shots, overflow EN/FR and the visual review, again after the presenting change; the launch check 18/20, D18 and D19 waiting on the owner (staging; the old history, O14). From the visual review: presenting's Spotlight, Shade and Exit sit in one row (Exit had sat over Shade, already slightly before W7), in the first corner with nothing under them (top right, top left, bottom right, bottom left: `kit/clearSpot.js`, unit-tested), so they never cover a tool's buttons, the screen arrows, or a routine's message, timer or music (RoutineLayer marks those `data-overlay`; a routine's timer had covered Exit), and taps between them reach the board; the Activity clock counts a start from another day as not started. All checked in e2e and in the retaken site pictures. The launch check itself: its 30-minute limit per step stopped the e2e suite (now about 38 minutes) and left its servers running, which the next run reused (25 false failures) → 90 minutes, a stop says so, the note names the first failure, and each step's whole output is kept in `.tmp/launch-check/`; the visual review check compares local days (an evening's shots were already tomorrow in UTC); D07's title names all five competitors) |

### W8: Everyday, not overwhelming; making things to print; run it yourself (asked for by the owner, 2026-10-27)

- **The ask (2026-10-27, summarized):** review what we have and make it better than the competition; step-by-step instructions to install and host it on your own hardware, and to try it and make changes; double-check Gynzy's and TeacherScreen's tools; more accessible, marketable and attractive; automations or music if it doesn't make things complicated; a participation tracker; a poster maker (one picture across several sheets for a wall); a certificate maker (design, award categories, print one or the whole class) without watering anything down; a bubble letter generator; animations and interactive explanations if simple (or left to another program); no student sign-ins; "something people use everyday and not just a cluster of overwhelming features".
- **Decisions (2026-10-27):** (1) **Automations and music are already here** (Routines: music, timers, messages and the right stack at set times; the Music tool), so nothing new is added; they're made easier to find. (2) **The participation tracker already exists** (tap a name, ticks without counts on the board, a fair "Who's next?", history, a CSV); the owner not finding it among 133 tools is the real problem → teachers pin their own tools to the dock. (3) **No animation studio** (W7 left it out: a different product): Step by step reveals an explanation one step at a time, with a gentle animation; for a real animation or simulation, Embed takes its link. (4) **No student sign-ins**: unchanged (codes and nicknames only). (5) The three print makers share one way of printing big (`kit/data/poster.js`).

| ID | Item | Done when | Status |
|---|---|---|---|
| W8-01 | **Double-check Gynzy and TeacherScreen** (their sites again, 2026-10-27): every tool on our parity list or left out on purpose, with the reason; /compare/ up to date | `check-parity` 100%; `check-site` | DONE (2026-10-27: Gynzy's tool list (75) matched ours but for its **Simple bar chart** (now on the list: the Graph maker). TeacherScreen's site now leads with a design and animation studio, AI, fillable worksheets and learner logins; its tools page names, beyond our 69: **Human bingo** (our Find someone who grid), the **Hot seat**, **Speed friending**, a **Snowball fight** and **Emoji introductions** (all four now in Get to know you), an **Interactive story** (Step by step, as a story in speech bubbles), a **Fillable worksheet** (not yet: the owner's design decision, O-items), **Ways to teach it** (no description anywhere, so not matched), and their own video games (left out on purpose). Parity 236/236; /compare/'s note on the animation studio says what we have instead) |
| W8-02 | **Poster maker:** one picture blown up across 1 to 8 sheets across (Letter or A4, either way up), the sheets marked on the picture, its size in cm, a warning when the picture is too small; prints each sheet with a little overlap, cut marks, its place (A1, A2…) and a page on putting it together | unit test (tiling); e2e | DONE (2026-10-27: `PosterWidget.vue`; `kit/data/poster.js` (unit-tested: sheets down from the picture's shape, 1 cm overlaps, Letter and A4, either way up; under 30 dots an inch is too small); `kit/posterPrint.js` and `kit/printPages.js` (the app's own fonts in the print window, the paper size, print once the pictures load). e2e on laptop, touch and Firefox) |
| W8-03 | **Bubble letters:** words as puffy outlined letters, white to colour in or in colours; big on the board; print on one sheet or across sheets (the poster maker's way) | e2e | DONE (2026-10-27: `BubbleLettersWidget.vue`, `kit/bubbleText.js` (drawn on a canvas, each letter over the last, with shine and depth in colour; printed from a picture of at most 16 million pixels, so a school laptop copes); the print window opens on the click and fills in when the picture's ready (browsers only allow a window right after a click). e2e types key by key) |
| W8-04 | **Certificates:** a few designs of our own, colours, the award's title and categories, names from the class list (or typed), one award each or the same for all; show one on the board (with a celebration), print one or all, one to a page | e2e | DONE (2026-10-27: `CertificatesWidget.vue`, `kit/certificate.js`: four designs drawn in SVG (classic, stars, ribbons, confetti), six colours, the title, awards as "award | what it's for", signed by, the date, Letter or A4; names from the class list only (the widget saves student ids and awards, never names); printed with no student, the name line is left to write on; every piece of text escaped and the colour checked, as it's drawn with v-html) |
| W8-05 | **Step by step:** an explanation revealed one step at a time (tap, Next, or the arrow keys), each step sliding in, with Show all and Start again; your own steps; points to Embed for animations | e2e | DONE (2026-10-27: `StepByStepWidget.vue`: numbered steps or a story in speech bubbles ("🦊 Fox: Hello!"); tap, Next, or the arrow keys while it has focus, also while presenting (they move through the steps, not the screens); read aloud with the computer's own voices; no animation with reduced motion) |
| W8-06 | **Your own dock:** pin the tools you use every day from All tools (and unpin them); back to the usual ones in one click; saved with your settings | e2e | DONE (2026-10-27: a pin beside every tool in All tools, up to 16 on the dock, in the order pinned; "Back to the usual tools"; `prefs.dock` in `packages/core` (tool types only, tested) so it follows a Pro account to every computer. The Participation tracker the owner asked for was already there: this is how a teacher keeps it at hand) |
| W8-07 | **Run it yourself:** one step-by-step guide: try it on your own computer (Windows, Mac, Linux), for the room's devices, on your own server or a Raspberry Pi, and make your own changes (where things are, adding a tool, testing); followed from a fresh copy of the code | followed from a fresh clone; `check-docs` | DONE (2026-10-27: `docs/run-it-yourself.md`, linked from the README and the self-hosting guide; `docker-compose.local.yml` runs it with no domain name at http://localhost:4173 (built and tried: the owner's account over plain HTTP, sign-in from the network address, other sites refused). Following it from a fresh copy found three things, all fixed: the launcher couldn't start npm on Windows (npm.cmd needs a shell) or stop it there (taskkill); its first start after a build could take longer than its 20 s wait (90 s now, and it says it's starting); and a core test hadn't been told about the new dock setting. Windows and macOS not tried yet) |
| W8-08 | **The site and the release notes:** the new tools' pages and pictures; the everyday message (the tools you use every day on your own dock, everything else a search away) | `check-site` | DONE (2026-10-27: the four tools' pages come from the catalog, with pictures from `npm run shots -- site-tools` (the poster maker's picture is a landscape painted in the test); the front page's tools section and the All tools moment say the everyday tools sit on your own dock; release notes; `check-site` passes) |
| W8-09 | **Re-verify** (as W7-34) | launch-check | DONE (2026-10-28: the launch check 18/20 (D18 and D19 wait on the owner): e2e 693 passed on laptop and touch, with no reruns; the new tests on Firefox too; catalog 136/136, parity 236/236, a11y, offline, server, self-host, security, site, docs; every view and tool retaken and looked at (Visual review log, 2026-10-28)) |

### W9: What's unfinished, and the interface review (asked for by the owner, 2026-10-28)

- **The ask (2026-10-28):** "what is currently incomplete or not working in this app? i want you to fix it and make it work iteratively and continue to refine what we have to make it better especially the UI", using jakub.kr's interface skills (github.com/jakubkrehel/skills, MIT: better-interface with better-accessibility, -layout, -writing, -typography, -colors and -ui) and Downloads/SKILL(1).md (an S-tier SaaS design checklist), "until it is perfect".
- **How:** evidence, not taste (the skills' own rule): every finding has a file and line or a rendered screen, the escalation triggers first (a missing focus ring, motion that ignores reduced motion, clipping at 200% zoom or 320px, text that fails contrast, an error with no way to recover), then whatever one fix in a shared token or component reaches everywhere. The project's own conventions stay (borders with soft shadows, its palette, its density).
- **Not broken:** a sweep of every view and all 137 tools on the dev build (Vue's warnings show there) found no errors or warnings.
- **Finished (2026-10-29):** W9-01 to W9-26 are done. The screenshots were retaken after the last interface change and reviewed (Visual review log), and the launch check is 18/20: all 709 end-to-end tests pass on laptop and touch; D18 (staging) and D19 (the old history, O14) wait on the owner.

| ID | Item | Done when | Status |
|---|---|---|---|
| W9-01 | **Unfinished bits:** the unused `PlaceholderView.vue` (its import path was wrong too) and its "coming soon" text | gone; lint | DONE (2026-10-28) |
| W9-02 | **Focus you can see:** the Drum pad, Sudoku and Xylophone (played from the keyboard) and the widget settings' fields and selects had their focus ring removed with nothing in its place | e2e a11y | DONE (2026-10-28: an inset ring on the three tools (the widget clips an outline), the app's ring back on the fields; the other 30 places that remove the outline draw their own) |
| W9-03 | **Touch screens:** every `:hover` style (102) stuck after a tap on a smartboard or tablet | the built CSS has no `:hover` outside `@media (hover: hover)` | DONE (2026-10-28: a small PostCSS plugin in `apps/web/vite.config.js` wraps them all, components' too, in place; checked in the build) |
| W9-04 | **Motion:** card lifts, the dock's bounce and the like ignored reduced motion, and the app's own Settings → Motion only reached the widgets that ask in code | e2e | DONE (2026-10-28: `<html class="calm">` from either setting, kept up to date; under it nothing moves, fades stay; press feedback (0.96, never when disabled) only with motion) |
| W9-05 | **200% zoom and narrow windows:** at 683×384 (a laptop zoomed to 200%, or a small one at 150%) the side panels left the page 200 px (headings a word a line, buttons off the edge, settings cards cut off), the top bar's buttons overlapped, the dock ran past the board, and the logo button covered the page once the rail was folded | the review screens at 683×384 | DONE (2026-10-28: the panels fold by themselves under 1000 px and 700 px and come back when it widens (the logo button still decides); the top bar folds its labels by the board's own width (container query), never Present's; the dock and All tools fit the board; card grids shrink to one column; pages start clear of the logo button) |
| W9-06 | **The students' join page on a phone:** at 320 px its card ran off the screen (the code field's own width), and it didn't load the app's fonts | the review screen at 320×640 | DONE (2026-10-28) |
| W9-07 | **The keyboard in All tools:** focus stayed on the dock, so Escape didn't close it | e2e | DONE (2026-10-28: the search has focus when it opens; Escape or a click elsewhere closes it and gives focus back) |
| W9-08 | **Resizing without dragging:** only a 14 px corner, hard with a finger on a smartboard and impossible without dragging (WCAG 2.5.7) | e2e | DONE (2026-10-28: − and + on the widget toolbar and on the keyboard, a fifth each time from the centre; the corner's target is 26 px) |
| W9-09 | **One word for one thing:** "widget" and "tool" both named the things on a board → "tool" everywhere a teacher reads (Tool settings, Saved tools, Save for reuse, Show and Hide the dock), French "outil" | locale tests; e2e | DONE (2026-10-28) |
| W9-10 | **Errors that say how to recover:** a failed save said only that it failed; the join page said "Something went wrong" | | DONE (2026-10-28: what to do next, in both languages; the join page in the students' tu) |
| W9-11 | **Contrast, measured:** every text token pair passes AA but the faint grey (2.46:1), used for the class tree's chevron and the Text tool's placeholder | | DONE (2026-10-28: both muted, 6:1) |
| W9-12 | **Small things:** dates as 2026-10-28 → "October 28, 2026" / "Oct 28" in the interface's language; `transition: all`; scrolling inside overlays leaking to the page; `100dvh`; balanced headings and no lone last words; a 22 px button (24 is the least); the installed app's title-bar colour (indigo from an earlier logo) | | DONE (2026-10-28) |
| W9-13 | **Where you are, for the keyboard and screen readers:** the page's title never changed; moving to another view left focus in the rail; no way past the rail and side panel | e2e a11y | DONE (2026-10-28: the title names the view or the stack ("Morning meeting · Classroom Stack"), focus goes to the new view's heading (no ring after a click), and "Skip to the page" is the keyboard's first stop) |
| W9-14 | **Dialogs that take the keyboard:** the tool settings panel and the routines menu didn't move focus in; the settings panel had no Escape | e2e (focus in, Escape out) | DONE (2026-10-28: both use `kit/dialogFocus.js`, like the other dialogs) |
| W9-15 | **Toasts that wait:** an error vanished after 8 s and an Undo after 5, whether or not anyone had read them | e2e (the undo and error tests) | DONE (2026-10-28: an error stays until it's dismissed; one with an action stays 10 s and waits while the pointer or the keyboard is on it; the rest 5 s; Ctrl+Z still undoes after) |
| W9-16 | **One kind of icon on the toolbar:** the widget toolbar mixed drawn icons with text characters (⠿ ⧉ ×) of other weights | the review screen | DONE (2026-10-28: Grip, Smaller, Bigger, Copy and Close drawn like the others, at the size that gives the same stroke) |
| W9-17 | **Polish, by the rules:** concentric corners (the dock 22 px around its 14 px tiles, All tools 24 px), side-panel labels and counts no smaller than 11 px, "My stacks" in sentence case like everything else, the repeated "Use template" buttons a tint rather than a dozen fills, a quiet loading state while a tool's code arrives, and a scan that now covers the toolbar, All tools, a tool's settings, the shortcuts, the Library and the join page at 320 px | e2e a11y | DONE (2026-10-28) |
| W9-18 | **The toolbar beside the right edge:** it was kept on the board by guessing it 230 px wide; a long name (already) and the new − and + made it wider, so Save and Delete were cut off for a tool at the board's right edge (found while chasing a screenshot-run failure) | e2e | DONE (2026-10-28: measured, so it stays whole; e2e pushes a tool to the edge and deletes it from the toolbar) |
| W9-19 | **The screenshot run's tool loop:** it deleted each tool with a loose "Delete …" match, which from the Calculator on (its own "Delete the last one" key) hit the wrong button, so 70-odd tools piled up behind the pictures since W7; W9's wider toolbar then landed over the Music tool and stopped the run | the screenshot run | DONE (2026-10-28: the loops press the hovered tool's own toolbar Delete and check the tool is gone) |
| W9-20 | **Dialogs give the keyboard back:** the shared focus helper's return step never ran for a dialog that closes by unmounting (Vue stops its watchers first), so closing the shortcuts, Quick find or the account dialog dropped focus on the page; Quick find, the account dialog and the class list editor also had their own focus code | e2e | DONE (2026-10-28: the helper gives focus back on unmount too, and those three use it; the class list box stays read-only until the saved names are in, so nothing typed first is written over) |
| W9-21 | **The screen tabs:** a screen's ⋯ menu was trapped in the tab strip (its blur and scrolling), so Delete screen was cut off and out of reach (since 14 Oct); a full strip hid tabs and "+ Add screen" mid-word with nothing to show there was more | e2e | DONE (2026-10-28: the menu opens below its tab from the page's body, with Escape and focus; the strip keeps the current screen in view, fades the edge with more, scrolls with a mouse wheel; Add screen stays at the end as a + (its words too on a wide board, over 1300 px), named "Add screen" for screen readers; at 1366 the words made the default stack's second tab fade) |
| W9-22 | **States a screen reader can hear:** 21 controls showed which one is chosen or current by colour alone (the rail, the side panel, Library places, lessons, template and tag chips, Timer presets, a clue, a pen colour, a checker) | review (static sweep) | DONE (2026-10-28: aria-current where you are, aria-pressed for a chosen option, aria-expanded for a student's card; the template categories' chosen chip is black like every other chip group, blue staying for where you are) |
| W9-23 | **Moving a tool without dragging (WCAG 2.5.7):** resizing had − and +, moving only a drag or the keyboard | e2e | DONE (2026-10-28: tap the toolbar's handle, then tap the board; a layer takes that tap so nothing underneath is pressed; Escape leaves it) |
| W9-24 | **Small things, by the rules:** three messages didn't say what to do (a missing tool, no sound, couldn't save); "widget" left in the French missing-tool and the old-app import report; the Scoreboard's names showed no focus; screen numbers at 10 px; dialog heights in vh, which a tablet's browser bar can cover | e2e, unit | DONE (2026-10-28: each says what to do next; "tool"/"outil"; a focus ring in the team's colour; 11 px; a dvh after each vh) |
| W9-25 | **A quick change could be undone under load (any tool):** a save writes its patch into the widget's data straight away, on top of whatever copy the board last merged in; when that copy was a late echo of an older save, its other keys came back in as if changed elsewhere (found by an e2e flake: Dots and boxes gave the turn away after a team closed a box, so the same team should have gone again) | unit (fails without the fix), e2e | DONE (2026-10-28: only keys that change in the data from one look to the next count as news; `kit/widgetState.js`) |
| W9-26 | **Re-verify** (as W8-09) | launch-check | DONE (2026-10-29: 18/20; 709 e2e passed in 40 min; D18 and D19 wait on the owner) |

### W10: The owner's answers to the next-steps list (2026-10-31)
| ID | Item | Done when | Status |
|---|---|---|---|
| W10-01 | The licence (O01): the GNU AGPL, version 3 only | `LICENSE`, every `package.json`, the README and the runbook say so | DONE |
| W10-02 | Free fonts for the site instead of the paid ones (O10): look-alikes compared in place, picked, bundled with their licences; the private-font copy step retired | The site builds with only Inter Tight and Geist; `check-site` and the provenance check expect only them | DONE (Inter Tight for headings, Geist for text) |
| W10-03 | Cloudflare for the owner's agent setup (Cloudflare's agent-setup prompt): the Claude Code plugin with its skills and MCP server | `claude plugin list` shows cloudflare@cloudflare; the owner runs `/reload-plugins` | DONE (the July copies of its skills, linked into `~/.claude/skills`, were unlinked so they don't show twice; `~/.agents/skills` is untouched) |
| W10-04 | A pass over the French (O15, asked for by the owner): every phrase read beside its English | Fixes applied through `npm run french-review -- import`; the locale tests and `overflow-fr-CA` pass | DONE (245 fixes; `docs/french-review-2026-10-31.csv`) |
| W10-05 | D18 for a free-only launch: while `LAUNCH.paid` is off, the staging check accepts the free app's Pages preview instead of an app server | `check-staging` passes against the two previews | DONE (1 Dec, see that day's journal entry; this row was left at TODO): `check-staging` takes the free app's Pages preview while `LAUNCH.paid` is off, and `deploy-production.mjs --staging` writes `staging.json` |
| W10-06 | Found by CI running on a Sunday: attendance marked on a weekend day was left out of the month grid, its totals and its CSV (the month listed weekdays only) | Weekend days with marks show; `classroom.spec.mjs` passes on a weekend, and failed there before the fix | DONE |
| W10-07 | A flaky test: the Music test pressed the corner's Stop while the old screen's Music tool, with its own Stop, was still leaving | The test waits for the tool to go | DONE |
| W10-08 | Retake the screenshots after the French pass and the attendance fix, and log a visual review (D17) | `npm run shots`, look at the French catalog (`.shots/catalog-fr/`), then a Visual review log entry; `check-visual-review` passes | DONE (2026-12-01: `npm run shots` 18/18 with both overflow lists empty; the 1366 sheet and the French catalog reviewed and logged in the Visual review log) |

### R: Release readiness
| ID | Item | Check | Status |
|---|---|---|---|
| R01 | Full regression across browsers, viewports and touch | green | DONE for Chromium (laptop and touch: run 10, 441 passed, and the 2 failures, a test race, are fixed) and Firefox (`E2E_FIREFOX=1 … --project firefox`: 222 passed, then the 5 Firefox-only failures fixed in the tests: print dialog, clipboard grant, hidden video, Tab stops). WebKit (Safari, iPad) can't run on this Arch laptop without sudo-installed libraries: check by hand (owner) or in CI on Ubuntu |
| R02 | Scenarios S1–S8 within budgets | green | DONE: S1–S8 (`node scripts/check-scenarios.mjs`), S5 on a server in 4 teacher actions |
| R03 | Parity matrix 100% | `check-parity` | DONE: 60/60 (`node scripts/check-parity.mjs`) |
| R04 | Accessibility audit (axe + keyboard-only run) | 0 serious | DONE: axe on every view and every tool (D09) and the keyboard-only run, in Chromium and Firefox |
| R05 | Performance budgets + Lighthouse | pass | DONE: app budgets pass (first screen 152 KB gzipped after zod/mini and loading the editor on demand); site Lighthouse 96+/100/100/100 (`scripts/lighthouse-site.mjs`) |
| R06 | Security review + audit + ASVS checklist | no open high | DOING: `check-security` passes (audit, ASVS L1 checklist). The one P1, old history, has its fix ready for O14 (`check-provenance --history`) |
| R07 | Docs: README, self-host, admin runbook (deploy, backup, restore, incident), contributing, architecture, privacy/PIA helper | `check-docs` | DONE: README, CONTRIBUTING, self-host, admin runbook, privacy/PIA helper, architecture; `node scripts/check-docs.mjs` passes |
| R08 | Staging: local Docker + Cloudflare preview; smoke e2e against staging | green | DOING: the app half passes in local Docker as the paid service (`deploy-staging.mjs --local-app`: health, server mark, headers, join page, sign-in refusal; 2026-10-16). The site preview waits on O02 |
| R09 | Final demo data, screenshots, release notes v1.0 | visual review | DONE: release notes, site screenshots from templates, and the visual review logged twice on 2026-10-16 |
| R10 | Launch checklist: all D criteria PASS; hand-off summary for the owner actions | `launch-check` | DOING: launch check 18/20 (D18, D19 wait on O02 and O14); the hand-off is the ordered "launch path" under Owner actions |

## Competitor parity list (for D07)
- **ClassroomScreen widgets:** backgrounds, calendar, clock, dice, draw, embed, event countdown, group maker, hyperlink, image, PDF, poll, QR code, randomizer, scoreboard, stickers, stopwatch, sound level, text, timetable, timer, traffic light, video, visual timer, work symbols, webcam.
- **ClassroomScreen features:** annotation bar, remote poll voting, template library, saved name lists, folders, custom backgrounds and themes, background carousel, undo for deletes (30 days), sharing screens, shared workspaces.
- **TeacherStack display tools:** boards, stations, timer, poll, check-in (with trends), random, flashcards, checklists, roll call, seating, lunch choice, noise meter.
- **TeacherStack teacher tools:** attendance, students (roster and profiles), planner, lessons, library, todos.
- **TeacherStack behaviour:** log, class points, marble jar, prize store, PDF export.
- **TeacherStack teams:** shared workspaces.
- **Our differentiators, each with a test:**
  - works offline;
  - links the teacher's own folders;
  - no paywall on saving;
  - self-hostable;
  - Canadian hosting and on-device class lists;
  - full data export.

## Known issues
Format: `P0/P1/P2 — description — where — item that fixes it`.
- ~~P1 — `apps/web` still calls the old API names~~ (fixed 2026-10-14: `api.js` deleted, everything goes through `packages/core`).
- ~~P1 — Widget content didn't scale; defaults too small~~ (fixed 2026-10-14: container query units in every reviewed widget, bigger catalog defaults).
- ~~P2 — lint errors~~ (fixed: 0 errors, 2 warnings, both in the join page that S08 rewrites).
- ~~P1 — Git history still contains the old join page, which called ClassroomScreen-style poll API names (`/fn/https-v4/…`, `/user-state/…`), in commit af60a70~~ (fixed 2026-12-01 at O14: the public repo publishes from a fresh one-commit history — `node scripts/check-provenance.mjs --history` PASS on that branch; the full old history stays private in `archive`/`private-main`).
- ~~P2 — Problem generator, tuner, pixel art and themes used small fixed-px text~~ (fixed in A18; Themes retired, see Decisions).
- ~~P2 — Icons were small everywhere~~ (fixed in A18). The glyphs filled about half of their 60-unit canvas and sat off-centre; `icon()` now frames each one by its measured bounds (`iconBoxes.js` from `tools/icon-boxes.mjs`).
- ~~P2 — Library-dependent widgets (image library, gallery, stickers, PDF, music, wallpapers) still try old server lists and show empty~~ (fixed: the Library and its picker serve PDF, music, slideshow and backgrounds (L05); stickers use your own pictures and the wallpapers are built in (W4-02)).
- ~~P2 — Background was global, not per screen~~ (fixed: saved on the screen, or on the stack for every-screen widgets). ~~Lock was the in-memory `stackTheme`~~ (fixed in A14: saved with its screen).
- ~~P2 — Widgets used the old localStorage roster~~ (fixed: class lists per class via `kit/classList.js` and `ClassListEditor`). ~~The old roster textarea in Settings~~ is now "Classes and students" (per-class lists).
- ~~P2 — Calendar grid didn't match weekdays~~ (fixed).
- ~~P1 — Fast taps could be lost: an earlier save's echo from storage rolled back newer taps that were still waiting to save~~ (fixed 2026-10-14 in `kit/widgetState.js`: echoes of recent saves are ignored, and outside changes wait while a local change is pending; `kit/widgetState.test.js` reproduces it).
- ~~P1 — On a fresh start, two parts of the app creating the settings record at once failed with "settings already exists"~~ (fixed 2026-10-14: `settings.get()` re-reads after a conflict; test in `test/reminder.test.ts`).
- ~~P1 — Things deleted more than 30 days ago were purged, but deleted files (and their stored bytes) and class lists never were~~ (fixed 2026-10-14 in `repo/trash.ts`; tested in `test/repo-extra.test.ts`).
- ~~P1 — "Use template" on the Templates page failed with a save error, and widget settings changes didn't show~~ (fixed 2026-10-14). Cause: Vue's reactive proxies can't be copied with `structuredClone`, or stored by IndexedDB. Core's `parseDoc` and repo now copy all incoming data with `plain()`, and the app uses the same helper. Tests: `packages/core/test/proxies.test.ts` and `e2e/state.spec.mjs`, mutation-checked.
- ~~P1 — A widget change made in the last 400 ms before a reload or tab close could be lost (debounced save)~~ (fixed: 120 ms debounce, pending saves flushed on `pagehide`/hidden, one-off choices like picking a file save immediately).
- ~~P1 — Changes made close together could overwrite each other (a lost update): two quick Settings changes, a tool saving its own state while its settings were saved, quick taps down the attendance list, two planner cells, or the board and the projector window at once~~ (fixed 2026-10-16: `mergePatch` in `packages/core/src/repo/upsert.ts`, a compare-and-set on the document's version that works the change out again on top of anything that landed first; used by settings, widget data and every upsert. `test/concurrent.test.ts` on the memory and Dexie stores, mutation-checked: 7 of 8 fail without it). Found by `e2e/home.spec.mjs` failing under load ("sounds off" lost after "24-hour clock").
- ~~P2 — The student join page (`apps/web/src/join/`) still targets the old server~~ (fixed in S08: the join page was rewritten for live rooms).
- ~~P2 — Site Intro uses `/shot-stack.png`, which isn't copied~~ (fixed in M03/M08: the site's screens come from `npm run shots -- site site-math`).
- ~~P2 — The site's `/catalog` pages were removed with the Toy Theater list~~ (fixed in M05 and W4-09: `/tools/` and a page per tool).
- ~~P1 — A student's profile could lose a change made right after another (a group, then a note): it saved the whole list as last shown; and the class list editor's save undid profile changes made while it was open~~ (fixed 2026-10-27: the profile uses `classLists.updateStudent` and the editor `classLists.setNames`, both compare-and-set from the stored list; tests in `packages/core/test/concurrent.test.ts` on both stores; found while looking into an intermittent e2e failure in W6-21, whose own cause is the next entry).
- ~~P1 — Text typed into a field that saves on leaving it (a student's notes, an attendance note, the stack's notes, team names, timetable rows, graph labels, the money tool's price) was wiped if the panel redrew before it was saved: Vue puts a one-way bound value back on every redraw, and a redraw comes from a change in the projector window or on another computer, a group just added, a clock tick~~ (fixed 2026-10-27: `v-keep-typing` (`kit/keepTyping.js`) keeps the typing and the caret while the field has focus, on all 12 such fields; `e2e/classroom.spec.mjs` types notes while another tab changes the class, and fails without it. It was the cause of the intermittent "profiles keep groups and notes" failure, in CI too).
- ~~P1 — Quick changes could still be lost under load: the thermometer's key presses (6 runs in 15, 4 workers), an undo in Base-ten blocks~~ (fixed 2026-10-27 in `kit/widgetState.js`). Cause: a save's late echo is recognised by matching what was sent, but the match compared whole states while storage holds only the keys a widget has saved (a new widget's, just one or two), so echoes went unrecognised and, with nothing waiting to save, rolled the newer change back; an echo also overwrote what the widget thought storage held. Now echoes are matched key by key (the last 32 saves) and leave that alone. Two unit tests fail without it; the thermometer and Base-ten passed 30 of 30 under load after it.
- P2 — The Tic-tac-toe test ("a win is spotted and scored…", `e2e/wave1.spec.mjs`) failed once on laptop in a full launch check on 2026-10-27, and the next checks cleared its output. It then passed 34 times on its own, in the next full run and in CI. Most likely the cause above (five quick taps, each one a save), fixed the same evening; it stays listed until it stays away. If it fails again, `.tmp/launch-check/D05.log` keeps the whole run.
- ~~M09 (waitlist)~~ was dropped on purpose (Decisions, 2026-10-15), not left undone.
- P2 — The self-host guide still tells teachers to use "My class → Keep class lists, attendance and behaviour notes on this computer", a setting that left the app — `docs/self-host.md` (about line 49) — the owner's call (found 11 Dec).
- P2 — Run it yourself part 2 and the self-host guide's Classroom network describe students' phones and tablets joining polls, exit tickets, word clouds, Class quiz and buzzers, which the app no longer offers; the owner says the app is for the teacher's computer and the smartboard — `docs/run-it-yourself.md`, `docs/self-host.md` — the owner's call: remove them, or keep them for the server (found 11 Dec).

## Visual review log
Format: `date — view/activity — viewport — issues found → fixed?`
- **2026-12-11 — the closing rings and All tools with every tool's own icon (W13-06):**
  - **The run:** the 22 changed icons drawn in the app's style and the site's (white on a coloured tile) on one sheet; the closing rings on the live site and the new build, paused at the same moment, at 1440 × 900; the app's All tools list.
  - **What I looked at:** each new icon at app size and tile size, the rings (same places and spin, new icons and colours), All tools (Your class and Games).
  - **Found and fixed:** the xylophone's bars had lost their colours (the outline style clears fills), so they got a colour layer of their own; the hero's Done list card uses Participation's icon, so Participation kept it and Sticky notes got a new one.
- **2026-12-10, evening — the letter grid and number grid with their counts of what's left (W13):**
  - **The run:** `npm run shots -- catalog catalog-fr overflow-en-CA overflow-fr-CA` passed with both overflow lists empty; `TOOLS=letter-grid,number-grid npm run shots -- site-tools` made their two pictures.
  - **What I looked at:** both tools at board size in English and French (catalog and catalog-fr), at 1366 × 768 and in a tall 700 × 900 window, make 100 (two-digit tiles) and make 24 in French, and the two site pictures.
  - **Found and fixed:** the count beside its bar wrapped to two lines in the number grid ("53 ways left with 2 or / 3 numbers"), so the bar went under the count in both tools; the letter grid's picture showed only the planted words, so its step now types words from across the board's list too.
  - **Left as is:** in a tall window the number grid's list of ways shows only a line or two above the typing box (it scrolls), as before.
- **2026-12-10 — the 61 offered tools in English and French, the lock, Math Champion, the problem set, the site's home page (W12):**
  - **The run:** `npm run shots -- overflow-en-CA overflow-fr-CA` passed with both lists empty; `npm run shots` made every view at three widths and both 61-tool sheets; `TOOLS=… npm run shots -- site-tools` made the 38 new pictures.
  - **What I looked at:** the 38 tools one by one in both languages at board size and in their site pictures; Math Champion through a round (setup, countdown, a wrong and a right tap, Stay and Switch, Ready, question 2); the problem set with and without its answers; the lock on a stack beside a timer (locked, tapped, held, and by keyboard); the site's dozen and the orbit in Chromium at 1268 × 585 and 1920 × 1080; the views at 1366.
  - **Found and fixed:**
    - Math Champion and the problem set sat in a narrow column: they now fill the tool.
    - "So close!" covered "Time out" on a frozen player: it sits higher.
    - Sixteen pictures opened empty or didn't show what the tool is for: the picture script now sets each one up (a game under way, a set of 25, a pixel heart and so on), and Pattern blocks' shapes are dragged out one by one instead of piling up.
    - The orbit's outer ring overlapped itself at 1268 × 585 with 12 icons: it holds 10.
    - The Venn diagram's French example "animaux de compagnie" ran into the next word: "domestiques".
    - After unlocking with Enter held down, the next Enter didn't lock it again: fixed, with a test.
    - Measuring the icon frames again would have reframed Tree and Number Ball: only the new Trophy was added.
- **2026-12-09 — the 26 offered tools in English and French, the new dock, the pen on a PDF, the site's home page (after W11):**
  - **The run:** `npm run shots -- overflow-en-CA overflow-fr-CA` passed with both lists empty; `npm run shots -- catalog catalog-fr` made both 26-tool sheets.
  - **What I looked at:** both catalogue sheets, the returning tools one by one at board size, the dock at 1280, the pen's bar and its ink on a PDF (drawn, moved, reloaded), Word guess in both languages, the three site clips frame by frame, and the site's home page at 1440 and 390.
  - **Found and fixed:**
    - Word guess opened with a stray snow line and no word: it now opens ready, with a clue and a sky behind the snowman.
    - The secret-word box's placeholder was cut off.
    - The clue stayed in English after switching to French: it's kept as a theme now.
    - The highlighter took the pen's red: it keeps its own colour, starting yellow.
    - The webcam picture was a grey "Starting the camera" box: it now shows a document camera on our own handout.
    - The 3D tree's crown was cut off at the top, the earlier trees crowded it, and the rain was too fine to see: it's framed whole now, the earlier trees stand back as a wood, and the drops are bigger.
    - Letter grid and Word guess, Groups and the done list, and the two maps each shared an icon: Word guess has the puzzle now, the done list the note, and the Map of Canada the flag.
  - **Left as is:** the video and website pictures show their link boxes (a real site or video would need the internet when the picture is taken).
- **2026-12-08 — every view at 1024, 1366 and 1920, and the ten offered tools in English and French (after the ten-tool home page, Grow a tree and the dock's names):**
  - **The run:** `npm run shots` 12/12 passed, and `overflow-en-CA.txt` and `overflow-fr-CA.txt` are both empty.
  - **What I looked at:** the three view sheets and both catalogue sheets.
  - **The views:** the tools page, My stacks, a stack with its dock, presenting, Find, All tools, Templates and Settings all fit at every width. The dock shows names under the icons at 1366 and 1920, and icons only at 1024.
  - **The tools:** every tool fits its box in both languages. French wraps where it's longer, and the clock reads « 3 h 15 ».
  - **Found and fixed:** All tools grouped the ten tools by the older catalogue categories (Time, People, Engagement, Math, Words and reading), not the tools page's Games, Math and Your class. It now uses the same three groups, and all ten fit without scrolling.
  - **Kept:** at its default size, the number line's control row is small. It grows with the tool.
  - No open UX issues.
- **2026-12-01 — every view at 1024, 1366 and 1920 + both catalogs (W10-08, after the French pass and the weekend-attendance fix):** `npm run shots` 18/18 passed in 8.6 min; `overflow-en-CA.txt` and `overflow-fr-CA.txt` both empty. Reviewed the 1366 sheet (all 11 views: first run, home, stack, presenting, quick-find, all tools, templates, settings, routines, routine editor, routine overlays) and a sample of `catalog-fr/` (18 tools): layout clean at all three widths, presenting controls sit in the first free corner with nothing under them, routine message/timer/music overlays don't cover page controls, French labels read correctly (no English leftovers, no clipping, proper accents and spacing in e.g. « Au programme aujourd'hui », « Comment te sens-tu aujourd'hui? », « Routine du matin »). No open UX issues → D17 stays PASS.
- **2026-10-14 — stack view with clock, timer, name picker and text — 1366×768:**
  - The board scales correctly; free-spot placement works.
  - Widgets are too small; clock and wheel are clipped; fixed-px fonts; small dock icons.
  - Logged as known issues (A07–A09, A18).
  - The side panel now auto-collapses when a stack opens.
- **2026-10-14 — catalog contact sheet (`.shots/catalog-sheet.png`, every tool at its default size):**
  - First pass found tiny fixed text, clipped clock and wheel, a static timetable, an off-grid calendar, traffic-light lamps overflowing, dead image and QR defaults, and icon-only More menu → all fixed.
  - Second pass: good except problem generator, tuner, pixel art and themes (small text; A18).
- **2026-10-14 — every view at 1024, 1366 and 1920 (`npm run shots`), plus the catalog sheet:**
  - At 1024 the stack bar, screen tabs and Annotate/Present overlapped. They're now one flex row, and the tabs scroll.
  - The Templates side panel counted 0 in every category, because it skipped starter templates.
  - The Classroom category icon was a padlock.
  - Template and stack cards showed a generic glyph. They now show a preview of the first screen (`CardPreview.vue`, core `stacks.previews()` and `previewOfTemplate()`).
  - Icons were small and off-centre.
  - Text was tiny in the problem generator, tuner, pixel art and piano.
  - The Settings cards were squeezed at 1920.
  - The Library page and the Activity library were dead ends.
  - All fixed.
  - Accessibility tests now pin the time of day (10:20), because the timetable's past rows failed contrast only after 9 a.m. Past rows are muted now instead of half-transparent.
- **2026-10-14 — accessibility (axe-core, WCAG 2.1 A/AA) on home, stack, presenting, templates, settings:**
  - Found 40+ contrast failures (the shared grey `--muted` at 4.26:1, green-on-green pills at 3.8:1, side-panel dates at 2.5:1) and an unlabelled class select → all fixed (`--muted` #5E636B, `--green-ink` #006B3E, labels). `:focus-visible` outlines added.
- **2026-10-14 — home and stack card (touch):**
  - Tapping a card title started rename instead of opening the stack. Fixed: card titles and screen tabs now rename on double-click.

- **2026-10-16 — every view at 1024, 1366 and 1920, every tool in English and French (`npm run shots`), and the overflow checks:**
  - All 8 views at 3 widths and all 94 tools in both languages: no clipping, overlap or spills; the overflow reports are empty in both languages.
  - French reads naturally in place: times (21 h 45, 3 h 15), decimal commas (00:00,0), and every label fits.
  - Empty template categories (STEM, Arts & music, Journals) were listed with 0 → now hidden (sub-nav and chips).
  - At 1024, the home page's New class and New stack buttons wrapped onto two lines → now one line (`.board-head-actions`). Retook every shot after the fix and checked again.
  - Expected, not issues: empty states that ask for a class list or a picture; the webcam and spectrogram show Chromium's test camera and silence.
- **2026-10-16 (later) — every view and tool again, after the join page change:** no differences in the views, no overflows in either language; before the first period, the timetable's "Next: Morning meeting at 8:45" line fits too.
- **2026-10-16 (evening) — every view at 1024, 1366 and 1920, every tool in English and French, the overflow checks, one tool on its own, and the site's tool pages (desktop and phone):**
  - Views and tools: no clipping, overlap or spills; both overflow reports are empty. Templates list 53 with their counts; with no plan for the day, the home page shows "Continue where you left off".
  - One tool on its own: its buttons floated over tools' own top-right controls, so the seating chart's Random seats couldn't be pressed → they sit in a strip above the tool now.
  - The site's tool pages: the icons under "More in" drew as blobs (their outline styles lived only on the tools list) → moved to the global styles; Start free wrapped onto two lines on phones → one line; the icon card for a tool without a picture was a big empty box → shorter.
  - The 87 tool pictures: people tools showed "Add students", the traffic light was dark and the marble jar empty → a made-up class and a few taps before each picture. Tools that need the teacher's camera, files or a web page show their icon instead.
  - Expected, not issues: in the app's catalog, empty states that ask for a class list or a picture; the webcam and spectrogram show Chromium's test camera and silence.
- **2026-10-27 — W6-21: every view at 1024, 1366 and 1920 (with Routines, the routine editor and a routine running), every tool in English and French (with the W6 tools), the overflow checks, and the site's new pictures and pages:**
  - The Compass rose's N and S badges spilled 2 px out of the tool at its default size in English (the overflow check) → its drawing has room for them now.
  - French: the Do now's « neige » broke before its closing guillemet → the spaces inside « » and before : (and the few before ? ! ;) are non-breaking, in all 50 strings that had them. The Soundboard's "Applaudissements" broke mid-word in its pad → "Bravo!".
  - The site's pictures of a stack and All tools were out of date (no Agenda or Participation tracker) → retaken; the home page names the Maps category.
  - Found by an intermittent e2e failure, not a picture: a student's profile could lose a change made right after another (fixed; Known issues).
  - Everything else: no clipping, overlap or spills; both overflow reports are empty. Expected, not issues: empty states that ask for a class list; the Class quiz's note that it needs a server, in the app's free catalog.
- **2026-10-27 (later) — every view and tool again, after the typing fix (`v-keep-typing`):** no visual change, as expected; both overflow reports are empty. Looked again at the tools that got it (Scoreboard, Timetable, Graph maker, Money, Playing cards) in English and French.
- **2026-10-27 (W7) — the tools from Gynzy's and TeacherScreen's ideas, every view and all 133 tools in English and French, the overflow checks, and the site's 29 new pictures:**
  - The Map of Europe, drawn and looked at before it went in: the Atlantic's label fell outside the first frame → the frame takes in more ocean; the Mediterranean's sat on Malta → moved west; long names in small countries ran into each other → names where they fit, on two lines, or the two-letter code (tap for the name).
  - Colours for white words: the Reaction timer's red and green, and the Buzzers' yellow (now gold), were too light → darker. The Cover's words (4.49:1, caught by the a11y check in CI) → white or dark ink by the colour chosen.
  - The site's pictures: each new tool at work (a crossword half done, candles blown out, a cube train, an activity clock started, buzzers with a winner, labels shown, a dismissal under way).
  - Everything else: no clipping, overlap or spills; both overflow reports are empty. Expected, not issues: a few catalog crops show a neighbouring tool's toolbar (the word search's did before too).
  - The site's pictures, retaken: while presenting, Exit sat over Shade (already slightly before W7), Spotlight over the hundred chart's Cover button, and a routine's timer over Exit → the three in one row, in the first corner with nothing under them; retaken, they sit clear of every tool, the timer and the music.
- **2026-10-27 (W7-34) — every view and all 133 tools in English and French again, after presenting's buttons moved:** at 1024 (the board letterboxed) they stay in the empty band at the top, or go to the bottom right when a routine's message and timer fill that band; at 1366 and 1920 they sit at the bottom right, beside the screen arrow, clear of the tools, the routine's timer and the music. The Activity clock reads "Not started yet" until it's started today. Nothing else changed; both overflow reports are empty.
- **2026-10-28 (W8) — every view and all 137 tools in English and French, the overflow checks, and the site's pictures:**
  - The new tools: the Poster maker (empty, then a painted landscape with its sheets marked and its size), Bubble letters (rainbow, and white to colour in), Certificates (the classic design, with and without a class list: the printed one leaves the name line blank) and Step by step (bigger steps after the first look: they had read small from the back of a room). French: the spacing before colons and the longer labels fit.
  - All tools with the pins: long names were cut short beside the pin ("Participation track…") → they wrap, as before.
  - Everything else: no change; both overflow reports are empty. The routine editor's picture: the script had a race (it looked for Make a class before the page showed it) → it waits for the page now.
- **2026-10-28 (W9) — every view at 1024, 1366 and 1920 and all 137 tools in English and French, after the interface review:**
  - The screenshot loop itself: since W7 it had left tools behind (its loose "Delete" match hit the Calculator's own "Delete the last one" key), so tools piled up behind the catalog's pictures, and some crops showed a neighbour's toolbar; W9's wider toolbar then landed over the Music tool and stopped the run → each tool is deleted from its own toolbar and checked; every crop shows one tool alone.
  - The top bar: at 1024 the screen tabs ran out of room and "+ Add screen" was cut mid-word with nothing to show the strip scrolls → the strip fades the edge with more, scrolls with a wheel and keeps the current screen in view; Add screen is a + after the tabs (its words only on a wide board: at 1366 they faded the default stack's second tab). In French at 683–1024 the stack's name showed one letter → it steps aside under 960 px of board.
  - A screen's ⋯ menu (not in the pictures; found checking the strip): trapped inside the strip, Delete screen cut off → it opens below its tab.
  - Colours: the template categories' chosen chip is black like every other chip group (blue is for where you are); the repeated "Use template" buttons are a tint.
  - Expected, not issues: presenting's arrows at 35% until the pointer moves (they stay off the lesson); the home page's two blue buttons (New stack at the top, Present on the stack you left off) belong to different places.
  - Everything else: no clipping, overlap or spills; both overflow reports are empty.

## Session log
- **2026-10-13 (session 1):**
  - Reviewed the old projects and confirmed provenance.
  - Researched ClassroomScreen and TeacherStack.
  - Owner decisions recorded.
  - Created the repo skeleton.
  - Started F01.
- **2026-10-14 (session 1, continued):**
  - Done: F01–F08, F11.
  - Private repo created.
  - Five reviewed skills installed.
  - Provenance guard (with `--staged` pre-commit mode) in place.
  - `verify` and `launch-check` working (2/20 pass).
  - Old server now binds to 127.0.0.1 (`CS_HOST` to override).
  - Home repo ignores the project folders.
  - Licensed fonts moved to `~/Desktop/projects/classroomstack-archive/classroomstack-private/fonts` with a site build copy step.
  - Own code copied in: web (uncommitted), site, tools.
  - Web app builds on Vite 7.3.
  - `packages/core` written test-first (88 tests, typecheck clean):
    - C01–C08 and C11: zod schemas; the Store interface with a 17-test contract; memory and Dexie drivers; the repo (classes, stacks, screens, widgets, trash, class lists, settings, templates); undo/redo history; roster helpers.
    - A mutation check confirmed the history tests catch a broken undo.
    - Dexie gotcha: Dexie re-wraps errors named like DOMExceptions (`NotFoundError`), so drivers throw domain errors after the IndexedDB transaction, not inside it.
- **2026-10-14 (session 1, later):** the app on the new core.
  - **F09, F10, F12:**
    - Playwright harness, with laptop and touch projects and touch drags over CDP.
    - Own code copied in.
    - GitHub Actions CI green.
  - **C09:** backup zip, merge or replace.
  - **A01–A03:**
    - Dexie driver, live queries, toasts, and StackView on the repo.
    - Real Chromium hit Dexie `PrematureCommitError`, so transactions became buffered units of work with an explicit `tx`.
    - New contract tests cover isolation, read-your-writes, notify-after-commit and nested joins.
  - **A06–A11:**
    - The catalog drives the dock and All tools.
    - 31 widgets rebuilt to scale with their size (container query units).
    - On-board polls.
    - 13 starter templates, and save as template.
  - **A15, A19:** the busy-teacher home, the installable offline PWA, and Recently deleted.
  - **Launch checks built:** D04 coverage, D06 catalog, D07 parity, D08 scenarios (S1–S4 and S7 written).
  - **Gotcha:** the `.gitignore` rule `data/` hid `apps/web/src/data`; it's `/data/` now.
- **2026-10-14 (session 1, evening):** the old app's data, presenting, accessibility, speed, and a data-copy bug.
  - **C10, A13:**
    - `importLegacyZip` brings over the old app's classes, stacks, screens and widgets, converting their data, plus the owner's own pictures, class lists and events.
    - It skips captured stickers, template pictures, annotations, activities and trashed items.
    - It flags template-derived stacks and is safe to run twice.
    - Settings has "Bring in your old Classroom Stack", with a plain report.
  - **L01:** `repo.files` (stored files and links) and `kit/fileUrl.js`. The image widget can add a picture from the computer.
  - **A14:**
    - Lock is saved with its screen. Locked, it covers the board, hides the dock, and blocks keyboard and stack-bar edits (`inert`).
    - While presenting, the controls and cursor fade after 2.5 s without movement.
  - **A17 (part):** a keyboard shortcuts sheet (`?`, or More → Keyboard shortcuts).
  - **A21:** `e2e/a11y.spec.mjs`, with axe on five views plus a keyboard-only flow.
  - **A22:**
    - Widgets and secondary views now load on first use.
    - `scripts/check-budgets.mjs` (D10). First-screen JS is 131 of 160 KB gzip. The site Lighthouse half waits for M10.
  - **A05:** settings changes show straight away, after the proxy fix (see Known issues).
  - **Settings:** "Classes and students" replaces the single roster.
  - **Fix:** a widget change made just before a reload could be lost. Pending saves now flush on `pagehide`.
  - **Tests:** 112 core and 114 e2e, all green. Commits 965ecd5 and 9ac04e5.
  - **Launch check:** 7/20 (D01–D03, D05, D09, D11, D19). D04 failed on branch coverage (72.6% against a 75% bar), after the importer landed with too few tests.
  - **D04 fix:**
    - New `test/legacy-convert.test.ts` (every old widget type, plus odd and damaged data) and `test/repo-extra.test.ts` (purge, events, file kinds and filters, screens, history details).
    - Core coverage is now 94% statements, 87% branches and 97% lines.
    - These tests found that the 30-day purge skipped files and class lists.
  - **C12:** `packages/core/src/search.ts`:
    - `normalizeText`, `scoreItem` and `searchItems`, which rank exact matches, then word starts, inside-word matches, keywords and text, then letters in order. Every word has to match.
    - `textOfData` collects a widget's words.
    - `buildSearchIndex` covers classes, stacks, screens with real names, widgets with words, saved templates and files.
    - 10 tests; 166 core tests in total.
  - **A16 Quick find:**
    - Open it with Ctrl/Cmd+K, `/`, the side panel's "Find anything…" box, or the stack bar's Find button.
    - Results come in groups ordered by their best match: tools (add to this screen, or start a new stack with one), stacks, screens, words on screens, templates (starter and yours), classes (edit students), pictures and links (show on this screen), and actions (present, add screen, undo, new stack or class, back up, recently deleted, settings, shortcuts).
    - With nothing typed, it shows the dock tools inside a stack, and recent stacks plus actions on the home page.
    - Opening a screen or widget result lands on that screen with the widget selected (StackView's `focus` prop).
    - The dialog is a combobox and listbox, with arrow keys, Enter and Esc. Axe finds nothing.
    - Also new: `data/ui.js` (shared dialog state; Recently deleted now opens from App), `data/backups.js` (shared backup download) and `kit/keys.js` (⌘ or Ctrl labels).
    - Tests: `e2e/find.spec.mjs` (4 tests), plus a Quick find case in the a11y spec. 124 e2e, all green.
  - **A17 and A12:**
    - The home page shows a daily tip (`TipLine.vue`; Next tip and Hide tips).
    - The back-up reminder (`BackupReminder.vue`, using core's `backupReminder`): quiet until there's a stack 2 or more days old; then it asks if there's never been a backup, or the last one was 7 or more days ago. "Not now" snoozes it for a week, and "Back up now" downloads the zip.
    - Settings has a new Preferences section (sounds, 12- or 24-hour clock, week start, motion, tips). Until now these preferences had no screen at all.
    - New settings fields: `prefs.tips` and `backupSnoozedUntil`. `prefsReady` stops the defaults flashing before the saved preferences load.
    - Auto-backup to a linked folder is now L09.
    - Tests: `e2e/home.spec.mjs`, 5 tests, using Playwright's fake clock to age the work.
  - **Two bugs caught by the suite and fixed:**
    - The settings creation race (see Known issues).
    - My own Quick find change had left a bare `<template>` wrapper in the side panel, which Vue renders as an inert native template. The class and stack lists vanished. A side-panel test now guards it.
  - **Tests:** 172 core and 134 e2e, all green.
  - **A20 error handling:**
    - **`WidgetBoundary.vue` around every widget:** a widget that fails while drawing shows "<name> hit a problem", with Try again and Remove it, and the rest of the board keeps working. A failure inside a button press shows a toast instead.
    - **Wrong-shaped saved data** (old versions, damaged imports) falls back to each key's default, via `kit/conform.js`. It has unit tests through the app's new `vitest` runner (`apps/web` `npm test`).
    - **Global catch:** `app.config.errorHandler`, plus `error` and `unhandledrejection` listeners, show one calm toast at most every 10 seconds, with details in the console. Blocked sound and fullscreen requests are ignored.
    - **Out of space:** the toast stays up with a "Back up now" button, and the message names the fix.
    - **Recently deleted** has "Empty now", which purges everything, frees the space and clears undo.
    - **Tests:** `e2e/errors.spec.mjs`, 5 tests. Each forces its failure from the test side by patching the browser, so nothing test-only ships. The boundary and shape-guard tests are mutation-checked.
  - **Tests:** 172 core, 5 app unit and 144 e2e, all green.
  - **F13:** `npm run shots -- [view ...]` (`playwright.shots.config.mjs`, `e2e-shots/`, `scripts/shots.mjs`) saves 8 views at 3 widths, a catalog of every tool, and ImageMagick contact sheets, all in `.shots/`.
  - **A18:** see the Visual review log and the Decisions.
    - The problem generator was rewritten on `useWidgetState`, so the question survives switching screens, and Hide now works.
    - Problem generator, tuner and pixel art are now stable.
    - The home subtitle says "Organize".
  - **Tests:** 176 core, 5 app unit and 142 e2e, all green.
  - **A23 i18n groundwork:**
    - `kit/i18n.js` is a small reactive `t()` with English fallback, `{ one, other }` plurals through `Intl.PluralRules`, and lazy-loaded fr-CA.
    - `locales/en-CA.js` holds the shell's text: rail, home, stack view, Quick find, tips, the back-up reminder, shortcuts, errors and toasts, and the widget safety net.
    - `prefs.locale` drives `setLocale` and `<html lang>`.
    - Unit tests: `kit/i18n.test.js` and `locales/locales.test.js`. Every `t('key')` in the source must exist in English, and French may not add keys English lacks.
    - The remaining text moves over in W3-23. The rule is in `CLAUDE.md`.
  - **Tests:** 176 core, 11 app unit and 142 e2e, all green.
- **2026-10-14 (session 2):** wave 1 begins.
  - **Why the work paused:** the owner asked "why did this stop". It wasn't an error, and nothing was waiting on them: my turn simply ended after a file read. The tree was clean and pushed.
  - **New tools:**
    - **W1-02 Checklist:** routines with presets; ticks clear each morning.
    - **W1-03 Check-in:** feelings, energy or thumbs; anonymous counts, hidden until shown; 60 days of daily totals with a trend.
    - **W1-04 Class points jar:** marbles toward a reward, celebrating when full.
    - **W1-05 Hundreds chart:** colour, cover and count by on 1–100, 0–99, 1–120 and hundredths.
    - **W1-13 Tic-tac-toe:** teams, score, alternating starts, and players picked from the class list.
    - **W1-14 Drum pad:** eight synthesised drums, keys 1–8, a recorded loop quantised to sixteenths, with a click while recording.
  - **Kit:**
    - K03 `celebrate.js` (confetti, or a calm tick with reduced motion).
    - K04 `drumVoices.js`, tested with a stand-in AudioContext.
    - K05 `kit/data/`: Dolch lists (counts tested 40/52/41/46/41 + 95), math fact decks, and Canadian money with cash rounding and change.
    - `tl()` for lists; `kit/day.js`.
    - New catalog categories: Math, Words and reading, Games.
  - **Board:** the widget title and the settings/duplicate/delete controls now float in a toolbar above the hovered or selected widget, at a constant size. Before, they sat inside the widget, covered its top row, and shrank with the board.
  - **Saving:** `<html data-save-state>` shows whether every change has reached storage. `e2e/helpers.mjs` `settle()` waits on it instead of fixed delays, which fixed a flaky reload test.
  - **Gotcha:** generic class names in widgets (`.board`, `.swatch`, `.chip`) pick up global styles. Use widget-specific names.
  - **Tests:** 176 core, 37 app unit and 166 e2e, all green. Catalog 40/47; parity 39/60.
  - **More wave 1:**
    - **W1-01 Webcam:** camera choice, mirror, turn, zoom, freeze, and "Save a picture" into the files. It starts by itself once the browser allows the camera, and turns off when it leaves the screen.
    - **W1-11 Flashcards:** your own "front | back" cards (sample: provinces and capitals), Dolch levels, and math facts; known pile, practise the rest, shuffle.
    - **W1-09 Base-ten blocks:** a place value mat; tap or drag from the tray; drag back to put away; Trade 10 for 1; double-tap to break apart; undo; decimal mode; hide the total for quizzes.
  - **Kit:**
    - K01 `kit/pieces.js`: drag copies from a tray, move, drop on `[data-trash]`, tap and double-tap, undo.
    - K02 `kit/FitStage.vue` (a design-size stage; `toLocal()` accounts for the board's zoom) and `kit/FlipCard.vue`. Grid boards stay plain CSS grids, and the spinner is the name picker's wheel.
  - **Tests:** Playwright launches Chromium with a fake camera and microphone. `e2e/wave1.spec.mjs` now has 9 tools, and `kit/widgetState.test.js` covers the echo race.
  - **Totals:** 176 core, 35 app unit and 178 e2e, all green. (An earlier note said 37 app unit tests; it was 32.)
  - **Wave 1 is complete:**
    - **W1-10 Canadian money:** stylised coins at true relative sizes, the 11-sided loonie, the two-tone toonie and PLAY MONEY bills; count mode with a hidden total; make-change mode with cash rounding to 5¢ and a "fewest pieces" answer; double-tap trades for smaller change.
    - **W1-12 Word builder:** tiles in three colours (vowels, consonants, digraphs), capitals, line up, mix up a word, Elkonin sound boxes with counters, and read-aloud only with a local voice (`kit/speech.js`; online voices would send text away).
    - **W1-08 Fraction strips:** 1 to 1/12, shading, and fraction, decimal or percent labels.
    - **W1-07 Number line:** whole numbers, fractions (mixed numbers), decimals and negatives; jump arcs with differences; a hidden-labels quiz.
    - **W1-06 Teaching clock:** geared hands to drag, Now, Random time (which hides the answer), digital time and time in words.
  - **Board:**
    - Presses on SVG controls (`role="button"` and similar) no longer start dragging the widget. The pointer capture used to swallow their clicks.
    - The floating toolbar has a ⠿ move handle for widgets full of controls.
  - **Tests:** 176 core, 36 app unit and 198 e2e, all green. Catalog 48/55 launch tools stable (the 7 left need the Library); parity 41/60.
  - **The Library (L02–L09):**
    - **Core:** `library.ts`: `indexFolder` (incremental, stable ids, a 20,000-file limit), `readLinked`, `parseLinkFile` (.url, .webloc, .desktop and Drive stubs; web addresses only), `parseRows` (CSV and lists). Also `repo.files.linkRoot`, `roots` and `unlinkRoot`; `files.modifiedAt`; and the driver's `handles` API.
    - **App:** `data/library.js` (link, reconnect, re-index, read, add files or folders, open); `data/place.js` ("Show on screen" picks the right widget and puts it on the most recent stack; .txt/.csv files become flashcards; shortcut files become links); `data/autoBackup.js` (daily zip into a chosen folder, newest 7 kept, pauses until Resume).
    - **UI:** `LibraryView` and `LibraryBrowser` (places, folders, breadcrumbs, search, type chips, favourites, lazy thumbnails), and `FilePicker` (`pickFile()` in `data/ui.js`). The side panel shows recently used files.
    - **Widgets:** PDF (pdf.js 6.3.289, lazy-loaded; worker and standard fonts precached for offline use), Music, Slideshow, Video files, picture Backgrounds, and the Image widget through the picker.
    - **Catalog:** 51/51 launch tools stable; parity 44/60.
    - **Tests:** `e2e/library.spec.mjs` (8 tests: linking, browsing and filtering, showing a PDF, a list becoming flashcards, a shortcut becoming a link, the picker and "from this computer", favourites and the slideshow, reconnecting after a restart, daily backups with pruning, picture backgrounds). The test swaps the native folder picker for a folder in the browser's private storage (OPFS).
  - **D08 scenarios:** S6 (a Library PDF in 3 interactions) and S8 (stations with class-list groups in 4) are written, which leaves S5 (live poll, needs the server).
  - **D10 budgets:** now measure the precached offline copy (3.5 MB of 4) and the whole build (4.7 MB of 8). `@classroomstack/core/backup` and `/legacy` are separate entry points (`sideEffects: false`), so their zip code loads on demand and first-screen JS is 150 KB of 160.
  - **Provenance:** an exact allowlist entry for pdf.js's four Liberation Sans fonts in the build. Their licence files ship beside them.
  - **Wave 2, first ten:**
    - **Class through the day:** W2-01 roll call (taps, missing list, daily history), W2-02 seating chart (layouts; tap a name, then a seat; swaps; random; print), W2-03 station rotation (class-list groups, a timer, rotate, optional auto-advance), W2-04 to-do list, W2-05 lunch choice (cycle choices, counts, copy for the office).
    - **Math:** W2-06 ten frames (two colours, flash), W2-07 rekenrek and abacus, W2-08 arrays and area model (split to show the parts), W2-09 geoboard (bands, shoelace area, perimeter), W2-10 pattern blocks (double-tap turns by 30°; the pieces kit now keeps a piece's other details when it moves).
    - **Tests:** `e2e/wave2.spec.mjs`, 10 tools on 2 projects.
  - **Next:** the W2 word tools. Their text is in place, and the word-search generator is tested (5 tests).
- **2026-10-15 (session 2, continued):** wave 2 words.
  - **W2-11 Sentence builder:** tap words into order, Check, and type a new sentence.
  - **W2-12 Word search:** your own words, three levels, seeded and printable; tap the first letter, then the last.
  - **W2-13 Word guess:** wrong guesses build a snowman; secret word or pick from a list.
  - **W2-14 Story dice:** who, where, problem and object, with editable lists and subtle coastal touches.
  - **W2-15 Alphabet cards:** one letter or all 26; picture on or off; mix up. Emoji are limited to ones older Windows can draw (no 🫎 or 🪺).
  - **Visual review fixes:** the Arrays equation was clipped (the SVG gets `flex-basis: 0` now), and the To-do list's add button and count overflowed.
  - **Tests:** `e2e/wave2.spec.mjs` now covers 15 tools (30 tests). The word-search test reads the grid from the page and solves it.
- **2026-10-15 (session 2, continued):** wave 2 finished, L10, an accessibility gate for every tool.
  - **W2 games and music:**
    - W2-16 memory match: picture sets, the teacher's own pictures from the Library, or their own pairs ("cat | chat"); 1–4 teams.
    - W2-17 quiz board: categories × points from "Category | Points | Question | Answer" lines, or pasted from a spreadsheet (tabs), or a .csv/.txt file; team scores that can be fixed by hand.
    - W2-18 connect four, W2-19 bingo caller (1–75 or words, read aloud with local voices, printable cards 2 per page), W2-20 number merge (2048-style; start at 2, 3, 5 or 10), W2-21 would you rather / question of the day, W2-22 xylophone (boomwhacker colours, five public-domain songs to play along with), W2-23 rhythm maker (6 drums × 8/12/16 steps, presets).
    - Rules live in tested modules under `apps/web/src/kit/data/` (merge, connect4, bingo, quiz, songs, memory).
  - **L10 saved widgets:** the ☆ on a widget's toolbar saves it (type, size, title, data) under My widgets in All tools; add it to any screen; remove it there. New core collection `savedWidgets`, which needed the first IndexedDB upgrade (Dexie version 2, `ADDED_IN` in `drivers/dexie.ts`); `dexie-store.test.ts` opens a hand-written version 1 database to prove nothing is lost. `whenSaved()` in `data/widgetData.js` waits for pending writes before copying a widget.
  - **The file picker** can choose several files (`pickFiles`, Memory match) and filter by extension (`exts`, the quiz import).
  - **`kit/lines.js`:** one-per-line text (checklist steps, stations, jobs, lunch choices, story dice, questions) keeps its commas. `parseNames` is for names only, where commas separate people.
  - **Accessibility gate:** `@a11y every tool, six to a screen` adds every launch tool and runs axe on the widgets. It found and fixed: `role="grid"` around plain buttons (word search, hundreds chart, tic-tac-toe; now `group`), the scoreboard's team-name contrast, the story-dice labels' contrast.
  - **For W3-23 (French):** older components still have English in `aria-label`, `placeholder` and `title` attributes: `grep -rn ' aria-label="[A-Za-z]' apps/web/src/components` lists them. New widgets put all text through `t()`.
  - **Runs:** the full suite is 316 tests and takes 16.5 minutes: run it with `run_in_background`.
  - **Wave 3, first seven** (`e2e/wave3.spec.mjs`): W3-17 sudoku (4/6/9, unique solutions, hints, check, print with answers), W3-16 checkers (required jumps, chains, kings, undo), W3-19 dots and boxes (2–4 teams), W3-10 coordinate grid (plot by tap or typing, join, 1 or 4 quadrants) with hidden ships, W3-13 spelling scramble, W3-14 word of the day (one per day for every screen, use counter), W3-11 graph maker (bar, pictograph with a key, line plot).
  - **Layout gotcha:** an `<svg>` that should fill a flex column needs `flex: 1 1 0` (not `flex: 1`, whose 0% basis lets the drawing's own aspect ratio push other rows out). Fixed in dots and boxes and the number line.
  - **Tap targets in SVG:** use a `<rect>` or `<circle>`, not a thick transparent `<line>`. A straight line's box has no height or width, so browsers (and Playwright) treat it as invisible.
  - **Wave 3, next six:** W3-12 fraction circles (1–3 circles, halves to twelfths, simplest form, <, >, =), W3-18 playing cards (number sentences with + − ×, or card war; face cards and negative reds optional), W3-20 note reading (treble and bass clefs drawn as our own SVG paths, because clef glyphs are missing from many school fonts; letters or do re mi; score and streak), W3-08 tangrams (9 silhouette puzzles from 2 to 7 pieces, defined as corners on a grid and checked by `tangram.test.js`; a puzzle is solved when a small drawing of the pieces covers the silhouette, so any correct arrangement counts; Hint places one piece), W3-09 protractor and ruler (see-through).
  - **See-through widgets:** a catalog entry with `clear: true` drops the card behind the widget (`.widget.clear`), so a protractor or ruler can lie on a picture. Every widget's settings now have "Turn (degrees)" (the stored `rotation`, which nothing could set before).
- **2026-10-15 (session 2, continued): My class (W3-01 to W3-06).**
  - **Where:** a "My class" rail item (it replaces Progress, which is now one of its tabs; old `progress` links go there). `components/ClassView.vue` holds a class picker and tabs in `components/classroom/`: Students, Attendance, Behaviour and points, Prize store, Planner, Lessons, plus Progress.
  - **Data (core):**
    - Five new collections: `attendance` (one per class per day), `logEntries` (behaviour, rewards spent and point changes; a student's points are the sum), `rewards`, `plans` (one per class per week, cells keyed "day:period"), `lessons`.
    - Students gained `tags` and `notes`; classes gained `behaviours` (the quick buttons) and `periods` (the planner's rows). Empty lists mean the starter sets in `en-CA.js`.
    - IndexedDB version 3 adds the tables (`ADDED_IN` in `drivers/dexie.ts`).
    - One-per-key records use `repo/upsert.ts` (an id made from the key; a create race becomes a patch).
    - Repos: `attendance`, `log`, `rewards` (redeem refuses without enough points), `plans` (`mondayOf`, `copyWeek`), `lessons` (`duplicate`). Tests are in `classroom.test.ts`.
  - **Privacy:** all of this is student information. It lives only in the browser today. **When the server comes (S), student collections (class lists, attendance, logEntries) must follow the class's "on this device only" choice and never sync when it's on.**
  - **Delayed saves:** `saveSoon(key, run)` in `data/widgetData.js` puts any typing-delayed save (the lesson editor) into the same tracked queue as widget saves. It counts as unsaved work (`data-save-state`) and is written when the page hides. A plain `setTimeout` lost a lesson's last edits on reload.
  - **Exports:** attendance month CSV, behaviour CSV, and a printable behaviour report (Save as PDF from the print dialog covers TeacherStack's PDF export), plus planner week and lesson printouts.
  - **Tests:** `e2e/classroom.spec.mjs` (6 tests × 2 projects) and `@a11y my class: every tab`.
- **2026-10-15 (session 3): presenter view, the last wave 3 tools, and the French interface.**
  - **W3-22 presenter view:**
    - `data/presenter.js` with the BroadcastChannel `classroomstack-present` and `?projector=<stackId>&screen=<id>`.
    - "Presenter view" in the stack's top bar opens a clean board in a second window. It follows the screen, mirrors widgets, and can black out.
    - The change channel between tabs (`classroomstack-changes`, in `data/repo.js`) keeps two tabs of the app in step.
    - Tests: `e2e/presenter.spec.mjs`.
    - E2E gotcha: "Present" also matches "Presenter view", so use `exact: true`.
  - **W3-15 French words, W3-07 algebra tiles, and three W3-21 music tools** (spectrogram, melody maker, chords with an arpeggio mode). Tests are at the end of `e2e/wave3.spec.mjs`.
  - **W3-23 French interface:**
    - **Where the text lives:** all interface text goes through `t()`. Text that lives with its data goes through `tx(english)`, with its French in `locales/fr-CA/phrases.js`. That covers tool names and descriptions, categories, settings labels and choices, template names, and the starter templates' own titles and text.
    - **Files:** the French is in `locales/fr-CA/app.js`, `widgets.js` and `phrases.js`. `fr-CA.js` merges them, and the browser loads it only when French is chosen.
    - **Choosing it:** Settings → Language. Choosing French also switches to the 24-hour clock (French Canada writes 13 h 30); the Clock row can change it back.
    - **Formats follow the language** (`currentLocale()`, `decimalMark()`): 7,4 cm, 5 $, 00:12,3, jeudi 15 octobre, 3 h 15.
    - **French conventions:**
      - do ré mi by default in the xylophone, note reading and the piano;
      - card ranks V D R, chord names do ré mi, coordinates written (3 ; 4);
      - accents are ignored in the word search and word guess grids but kept in the word list;
      - "À jouer : {team}", and messages worded so names don't need gender agreement;
      - `{ one, other }` forms for every count, since 0 and 1 are singular in French.
      - behaviour buttons are typed as `positif | préoccupation` in French (`parseBehaviours` reads both languages).
    - **Read-aloud** speaks the interface language unless a widget asks for another (French words always speaks French).
    - **The student join page** follows the browser's language.
    - **Starter templates:** `localPayload()` in `templates.js` translates them. The teacher's own templates keep their words.
    - **Tests:**
      - `locales.test.js`: French covers every key, with the same shape (text, count or list); lists are the same length; every data phrase is translated and none is stale; no English is typed straight into `aria-label`, `placeholder` or `title`.
      - `i18n.test.js`.
      - `e2e/french.spec.mjs`: switching to French and back, and a starter template in French.
  - **Layout fix for every widget:** `.widget-body > * { min-width: 0; min-height: 0; }` (in `global.css`). A widget never grows past its body, so long words wrap and lists scroll instead of pushing buttons out.
  - **New check:** `npm run shots -- overflow-en-CA overflow-fr-CA` adds every tool in each language and lists anything that spills out of its widget.
    - It found and fixed the clock (its font is now sized by the text's length), the word builder's tray, and the checklist, to-do list, word guess, visual timer, pixel art, geoboard and flashcards in French.
    - `npm run shots -- catalog-fr` photographs every tool in French.
  - **Known gaps:**
    - Sight words (Dolch) are English only; a French high-frequency set would need our own list.
    - The French needs a native speaker's review (O15).
    - Printouts don't set a `lang` attribute.
  - **W3-21 Sound waves:** a grid of air that rocks back and forth while squeezed-together bands travel along, for 8 notes, with an optional wave line. Higher notes make shorter, quicker waves at the same speed. Reduced motion shows one still moment.
  - **Runs:** in run 5 (412 tests), 409 passed. The presenter and offline tests failed while a second Playwright job was running at the same time (load average 20); both passed on a rerun. Never run two Playwright jobs at once on this laptop. Run 6 (416 tests): 415 passed, 1 skipped.
- **2026-10-15 (session 4): the server, billing and the marketing site.**
  - **Server (S):** Hono on Node 26 (run from TypeScript), `node:sqlite` with migrations 1–6, one SQL store per workspace with tombstones and change numbers, files on disk by sha256.
    - Sign-in with scrypt passwords and `__Host-` cookies; password change and reset; temporary admin passwords; account export and deletion.
    - Local-first sync (`data/sync.js`): an outbox in IndexedDB, one tab leads (Web Lock), newest edit wins, files upload first and download when needed. Student collections stay on the device unless the class turns on `syncStudents`.
    - The server marks `index.html` with `<meta name="classroomstack-server">`; without it, the app never calls the API (so the static build has no 404s).
    - Live rooms: polls and exit tickets on students' devices over 6-digit codes, by polling, kept in memory for 2 hours idle.
    - Sharing by link (notes stripped) and teams with a shared library and invitation emails.
    - Self-host: Docker (copy all of `/app` from the deps stage, or workspace packages go missing), Caddy compose, `scripts/check-selfhost.mjs` with a restore drill (delete `-wal`/`-shm` first).
  - **Billing (B):** `PLANS` in `packages/catalog/src/plans.js` (Free 100 MB; Pro CA$4/36, 10 GB; School CA$20 per teacher); Stripe Checkout and portal through fetch; signed webhooks with `billing_events` for idempotency; `BILLING=off` unlocks everything for self-hosting.
  - **Security:** `docs/security-checklist.md` (ASVS L1, 88 items) and `scripts/check-security.mjs` pass after the site moved to Astro 7.4.
  - **Site (M):** rebuilt around the real product, keeping the owner's design and paid fonts.
    - Everything factual comes from shared sources: tools and plans from `packages/catalog` (`apps/site/src/site.js`), the self-host guide, notices and release notes from their Markdown files, and the comparison from the parity list.
    - Screens on the site are real (`e2e-shots/site.shots.mjs`).
    - Fixed along the way: `.reveal` content was invisible without JavaScript (now hidden only when `html.js`), the FAQ had no styles (its icons rendered page-wide), the phone menu laid its links over the hero, and the orbit covered the footer.
    - App: empty template categories are hidden. Compose passes `SMTP_URL` and `MAIL_FROM`, and the guide explains email.
  - **Lessons:**
    - Check a checker by planting the problems it should catch (`check-site.mjs` was tested that way).
    - Take full-page site screenshots after scrolling, or scroll-reveal sections come out blank.
- **2026-10-26 (session 5): W5 and W6.**
  - **Start:** read the proposal (`Sheeshka - Final Project Proposal.pdf`), the owner's "ideas for project" note and Lesson Launchpad's study copy; reviewed the three skill collections the owner suggested (none installed; see Decisions). Another session's code-review fixes (class lists and undo under close-together changes, the compose check) were verified (`verify:quick` green) and committed on their own (b892faa).
  - **Plan:** W5 approved; W6 added (the owner's ideas and Lesson Launchpad's best ideas). W5-04 done.
  - **W5-07, W5-16:** the starter templates load on demand (first-screen JS 154 KB); the `backups.js` build warning is gone.
  - **W6-01, W6-02, W6-14:** Routines (core, runner, tab, editor, overlays) and the number-key timer; the built-in music (W6-03's engine).
  - **Budgets:** the offline copy is now measured raw (6 MB budget, was 4) and as downloaded with gzip (2.5 MB budget); pdf.js alone is 2.4 MB raw. It was 4,093 KB of 4,096 before W6.
  - **More W6 tools:** Do now, Agenda, Participation tracker, Soundboard (new); Groups, Noise meter, Music, Text and Embed (grown). Lesson Launchpad's features are in the parity list (86 now; the six left wait on W6-09, W6-15, W6-16, W6-18).
  - **Found and fixed: a lost update in every widget.** A widget saved its whole state, so a setting saved while the widget's own change waited for its save delay (typing in the Text tool, then Scroll across) was overwritten by the widget's older copy; it showed on the touch project, which has no hover delay. Widgets now save only the keys they changed, and a change made elsewhere comes in for every other key (`kit/widgetState.js`; `widgetState.test.js` reproduces it, mutation-checked).
  - **First screen 160 → 144 KB:** the widgets' own English text (half of `en-CA.js`) now loads with the first widget (`locales/en-CA/widgets.js`, `loadWidgetText()` in `kit/i18n.js`; `widgets.js` waits for it). Text the shell shares (common buttons, media, the missing-widget note) stays up front.
  - **Gotchas:** Playwright's `page.clock.pauseAt` freezes animation frames, and clicks wait for them: `page.clock.resume()` before clicking. Starter periods: anything reading a class's periods must use `periodsOf(cls)`, because a new class's own list is empty.
  - **W6-09, W6-10:** Journal topics and the Rhythm builder. Stopped here at the usage limit; the next items are listed under **Now**.
  - **W6-11 (after the usage limit reset):** Map of Canada, World map, Compass rose.
  - **W5-01, W5-02:** the classroom launcher and classroom network mode, for the owner's room and the course demo.
  - **W6-15, W6-16, W6-18:** screen shade, Get your room ready, birthdays. Parity 86/86.
  - **W6-17:** the Class quiz game on students' devices (the proposal's LAN game).
  - **W5-03:** the French review sheet and its importer.
  - **W6-20:** the site: pictures for the new tools, Routines on the home page, Lesson Launchpad on the comparison, the Class quiz as a Pro tool with its own page, release notes.
  - **W5-05:** the site's free-first switch (`LAUNCH` in site.js): no Sign in or prices until the hosted service opens, and the self-host page says the code comes with the public release.
  - **W5-06:** the production deploy script and a Deploy action run by hand; a dry run serves both builds the way Pages does and smoke-tests them (passes). Deploying needs O02.
  - **W5-08:** moving work between addresses with a backup: a note in Settings, the site's FAQ and the README, and an e2e test across two addresses.
  - **W5-14 (K06):** versioned widget state with migrations; Music and Journal moved onto it. No ActivityShell (Decisions).
  - **Fixed (W6-21):** student profile changes made close together could be lost, and the class list editor could undo a profile change made while it was open.
  - **W5-10:** nightly off-server backups that keep the 30-day promise, and a monthly restore drill, tested with Docker and a stand-in bucket. The runbook's old cron line would have kept backups past 30 days.
  - **W6-21:** everything re-verified: e2e laptop, touch and Firefox, every picture and the visual review, the site, docs, budgets, security (5 packages with new advisories updated), the self-host and backup drills; the launch check is 18/20 (D18 and D19 wait on the owner).
  - **Fixed (W6-21):** text being typed into a field that saves on leaving it was wiped if anything redrew the panel first (the cause of the CI failure on 2026-10-27).
  - **W7 (Gynzy and TeacherScreen, from 2026-10-27):** their tools compared with ours (W7 list and Decisions); batches A to D, the word cloud on devices, then batch E (Crossword, Code lock, Hot potato, Reaction timer, Birthday cake, Get to know you, Weather), the Map of Europe, Linking cubes, Label a picture, Buzzers (on the screen or students' devices) and the Activity clock; the comparison page, 29 site pictures, and the privacy page brought up to date (names for the Class quiz and buzzers). 133 tools; parity 229/229.
  - **Fixed (W7):** typing key by key into a field that saves as it's typed (the Birthday cake's name, a picture's label) kept only the first letter: `v-keep-typing` put back the text from before each keystroke, because the field redrew between its own handler and the directive's. Real keystrokes in e2e now check it (`fill()` sends one event, so it never showed).
  - **Fixed (W7, from the a11y check):** the Cover's words were 4.49:1 on its blue (now white or dark, whichever reads better on the colour chosen); an empty word cloud claimed to be a list; a sticky note's drag strip had buttons inside it; the Crossword's grid and the Code lock's slots had roles they can't have.
  - **Fixed (W7, from the visual review):** presenting's buttons could cover each other, a tool's own buttons or a routine's timer (a tap meant for the tool hit Spotlight; Exit was out of reach while a routine ran) → one row, in the first free corner. The Activity clock started yesterday no longer shows "All done!" the next morning.
  - **W7-34:** everything re-verified: e2e laptop, touch and Firefox, every picture and the visual review, the launch check 18/20 (D18 and D19 wait on the owner). **Fixed (the launch check):** its 30-minute limit per step had cut the grown e2e suite short and left its servers running for the next run to reuse (90 minutes now, each step's output kept); the visual review check had compared local dates with UTC ones.
  - **W8 (the owner's ask, 2026-10-27):** a poster maker, bubble letters and certificates (Make and print), Step by step for explanations and stories, four more ice breakers, and the teacher's own dock (the Participation tracker, Routines and Music the owner asked about were already there; the dock is how a teacher keeps them at hand). Gynzy and TeacherScreen checked again: parity 236/236. `docs/run-it-yourself.md` and `docker-compose.local.yml`, followed from a fresh copy.
  - **Fixed (W8):** quick changes lost under load (echoes of a widget's own saves went unrecognised when storage held only some keys); the launcher on Windows (npm.cmd, taskkill) and its first start after a build; long tool names cut short beside the new pins.
