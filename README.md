# Classroom Stack

Classroom tools you can reach for partway through a lesson, beside your own files, in lessons you can open again. It's free and open source (AGPL-3.0-only), and runs in a browser or on your own computer.

## Try a lesson

On the Classroom tools page, choose **Build a stack**. Try the fractions example or tap tools in teaching order. Each tap adds a screen. Choose **Add a tool beside** to put two together. Use the arrows to reorder screens, then **Create stack** to save your editable lesson. For a blank board, use **Open my stacks → New stack**.

In the editor, add your own PDF or picture with **Add resource**. The current screen’s **⋯ → Fit tools to screen** arranges up to four movable tools. Use **Undo** to go back to your layout. In **Present**, the screen counter lets you jump to another part of this lesson. The arrows stop at the first and last screens.

**My stacks → Customize home** lets you choose up to eight favourites and start here next time. **Teach again** makes a new copy for a class. Choose which tools to clear and keep earlier sessions available. The builder and Templates have six editable starters, including independent work, learning stations and a substitute teacher plan.

**My stacks → Continue where you left off** reopens your last screen. The [guide to teaching with stacks](docs/teaching-with-stacks.md) covers the first lesson, offline use and moving between computers.

## What's included

- **Sixty-one tools in eleven groups,** most of which work the moment they open, with nothing to type in first:
  - **Your class:** Timer, Name picker, Groups, Participation tracker, Grow a tree, Station rotation and Learning goals.
  - **Games:** Random number (a 1–100 bingo caller), Dice, Letter grid, Number grid (swipe neighbouring numbers to make 10, or any number you choose), Word guess, Scoreboard, Math Champion (two or three players race to tap the right answer; a streak of wins makes the champion), Quiz board and Flip tiles.
  - **Brain breaks:** Tic-tac-toe, Connect four, Dots and boxes and Sudoku.
  - **Math:** Teaching clock, Number line, Fraction strips, Base-ten blocks, Hundreds chart, Fraction circles, Number bonds, Canadian money, Problem generator (one fact at a time, or a numbered set with a different problem for each student), Calculator and Graph maker.
  - **Shapes and measuring:** Geoboard, Pattern blocks, Coordinate grid, Ruler and Protractor.
  - **Words:** Word builder and Bubble letters.
  - **Show:** Text, Video, Website, Step by step, Sticky notes, Venn diagram and Drawing pad.
  - **Music and art:** Piano, Xylophone, Metronome, Tuner, Rhythm builder, Note reading and Pixel art.
  - **Maps:** Map of Canada and World map.
  - **Make and print:** Poster maker and Certificates.
  - **On a stack** (they work beside other tools, so they open on a new stack): Lock screen (it freezes the board until you hold the lock for 3 seconds), Background, Cover, Link and Sticker.
- **A pen for the board:** draw over anything, editing or presenting, with a pen, a highlighter and an eraser. Ink drawn on a PDF stays on its page, so the notes you fill in with the class are there next time.
- **Your own files beside them:** in **Open my stacks → New stack**, choose **Add resource** to place a handout, a picture, or a link (a YouTube link plays as a video; any other website shows inside the screen), then put a tool beside it. You can also drop a file on the board or paste a link. Add or reorder screens, present them, and reopen the stack the next day. Stacks save automatically in your browser.
- **Records stay at your desk.** The participation tracker's done list puts first names on the board, so each student can tap their own when they finish, the way you'd write the list up on the whiteboard. The turns you record stay off the projected screen. **Grow a tree** lets the class grow a tree together: each pupil taps Water the tree when they finish, without keeping any names, and every tree stays in the class's forest.

A tool opened from the home page keeps its own separate storage; **Add it to a stack** brings it into a lesson as you left it. Why it's built this way: [design principles](docs/design-principles.md). To add a tool of your own: [Build a tool](docs/build-a-tool.md), or ask your own AI assistant to, with [its skill file](skills/build-a-tool/SKILL.md).

[Run it yourself](docs/run-it-yourself.md) goes step by step: on your own computer, on your own
hardware (no domain name needed), and making your own changes.

> Status: **v1.0.0** came out on 1 December 2026, and [What's new](docs/release-notes.md) lists every change since.
> [progress.md](progress.md) has the plan, the launch criteria and where things stand.

## On your laptop, for your class

```sh
npm install
npm run classroom                    # builds if needed, then http://localhost:4173 (add --open to open it)
npm run classroom -- --network       # also serve the workspace on the classroom network
npm run classroom -- --install-launcher   # both in the app launcher (Linux)
npm run classroom -- --stop
```

Use the same browser each time: your stacks are kept in it. To install it as an app that opens offline,
use the browser's Install button (Chrome, Edge) while it's open. See [docs/self-host.md](docs/self-host.md),
Classroom network.

Your work here stays at http://localhost:4173 in this browser. To move it to app.classroomstack.com, or to
another computer, open **Saved stacks → Settings → Download a backup** here. On the new computer, open **Saved stacks → Settings → Restore a backup**.

## Quick start (development)

You need Node 24 or later (Node 26 recommended) and, for the end-to-end tests, Chromium.

```sh
npm install
npm run dev             # the web app, at http://localhost:5173
npm run verify:quick    # lint, typecheck, unit tests and the provenance check
npm run e2e             # Playwright end-to-end tests (system Chromium)
npm run launch-check    # every launch criterion, PASS or FAIL
```

To run the server too: `npm run build -w apps/web`, then `npm run dev -w server` (http://127.0.0.1:8787,
one owner account, data in `server/data`).

## What's where

| Folder | What it is |
|---|---|
| `apps/web` | The app: Vue 3 and Vite, a PWA that works offline |
| `apps/site` | The marketing site (Astro) |
| `packages/core` | The data model, storage drivers, backups and the old app's importer (TypeScript) |
| `packages/catalog` | Every tool and app feature: feeds the dock, the site and the launch checks |
| `packages/templates` | The starter templates |
| `server` | The optional Hono and SQLite server for accounts, sync, live rooms and sharing |
| `scripts` | Checks (provenance, launch criteria, site claims, budgets…) and tools |
| `docs` | Self-hosting, running the hosted service, privacy, architecture, security, release notes |

Read [docs/architecture.md](docs/architecture.md) for how the pieces fit, and
[CONTRIBUTING.md](CONTRIBUTING.md) before changing anything.

## Docs

- [Run it yourself](docs/run-it-yourself.md): step by step, from trying it on your computer to your own server.
- [Build a tool](docs/build-a-tool.md): add a classroom tool of your own.
- [The build-a-tool skill](skills/build-a-tool/SKILL.md): steps an AI coding assistant can follow in your copy, to build a tool that fits with the others, bring in one another teacher made, or share yours.
- [Design principles](docs/design-principles.md): what a tool has to do to earn its place, and the readings behind that.
- [Self-hosting](docs/self-host.md): run it on your own server.
- [Running the hosted service](docs/admin-runbook.md): deploy, back up, restore, and what to do when something goes wrong.
- [Privacy and PIA helper](docs/privacy-pia.md): what's stored where, for school districts.
- [Architecture](docs/architecture.md): how the app, the data and the server work.
- [Security checklist](docs/security-checklist.md): OWASP ASVS level 1.
- [What's new](docs/release-notes.md).
- [Third-party notices](THIRD_PARTY_NOTICES.md).

## Licence

Copyright © 2026 Jeremy Sheeshka.

Classroom Stack is free software: you can redistribute it and change it under the terms of the
[GNU Affero General Public License, version 3](LICENSE) (AGPL-3.0-only), as published by the Free
Software Foundation. It comes with no warranty.

In short: you can use it, run it for your school, and change it. If you run a changed copy as a
service for other people, you have to offer them the source code of your changes too. The fonts and
other packages it's built with keep their own licences ([third-party notices](THIRD_PARTY_NOTICES.md)).
