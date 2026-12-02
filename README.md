# Classroom Stack

The classroom screen for busy teachers. Timers, name pickers, polls, math manipulatives, word games,
music tools and your own teaching files, arranged into stacks of screens for each class and unit.

Classroom Stack is free, open-source software under AGPL-3.0-only. Use the board in a browser and keep your stacks on the device, with backup files and linked teaching folders. For live activities on pupils’ devices, sync and team sharing, run the same project on a classroom laptop or school server. Every teacher account has the same features.

**Try a lesson.** Choose **Paper bridge inquiry** on the first screen or in Templates. Make a prediction on paper or in the drawing space. On the second screen the class can revise its explanation, save the stack and revisit it. The [course evidence pack](docs/etec534/evidence-pack.md) traces how the design changed.

**New here?** [Run it yourself](docs/run-it-yourself.md) goes step by step: on your own computer, with
students' devices, on your own hardware (no domain name needed), and making your own changes.

> Status: **v1.0.0 is out** (December 2026) — the first open release. [progress.md](progress.md) has
> the plan, the launch criteria and where things stand.

## On your laptop, for your class

```sh
npm install
npm run classroom                    # builds if needed, then http://localhost:4173 (add --open to open it)
npm run classroom -- --network       # the same, for the room: phones and tablets join polls by code
npm run classroom -- --install-launcher   # both in the app launcher (Linux)
npm run classroom -- --stop
```

Use the same browser each time: your stacks are kept in it. To install it as an app that opens offline,
use the browser's Install button (Chrome, Edge) while it's open. See [docs/self-host.md](docs/self-host.md),
Classroom network.

Your work here stays at http://localhost:4173 in this browser. To move it to app.classroomstack.com, or to
another computer: Settings → Download a backup here, then open the new address → Settings → Restore a backup.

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
