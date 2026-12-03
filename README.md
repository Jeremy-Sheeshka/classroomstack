# Classroom Stack

Classroom Stack is a classroom display you can prepare once and teach from again. Put a PDF or picture beside a timer, arrange your screens in lesson order, and reopen the stack for your next class.

**Try it.** Choose **New stack**, then **Add resource**. Pick a file from your computer or Library. Tap **Timer** and drag it beside the file. Use **Add screen** for the next part of the lesson. Its **⋯** menu lets you rename it or move it earlier or later. Choose **Present** to teach. Back in **My stacks**, **Continue where you left off** opens your saved screen. You can rehearse with the [two-gardens handout](docs/etec534/evidence/two-gardens.pdf).

Classroom Stack is free and open source under AGPL-3.0-only. The lesson above works on one display without an account. A local workspace saves in the same browser at the same address. Use **Settings → Backups** to take a copy elsewhere. You can also self-host the app on a classroom computer or school server. Optional tools and templates are available when a lesson calls for them.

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
