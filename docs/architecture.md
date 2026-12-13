# Architecture

Classroom Stack is one web app that works three ways: on its own in a browser (Free), with an account on
a hosted server, or with a school's own server (self-host). The same code runs in all three.
The browser always keeps the working copy, so the app never waits for a network to teach.

```
 browser (apps/web)                                   server (server/)
 ┌───────────────────────────────┐                   ┌────────────────────────────────────┐
 │ Vue views and widgets         │                   │ Hono routes: /api/v1/...           │
 │   │                           │                   │   auth   sign-in, sessions, resets │
 │ repo (packages/core/repo)     │   sync (when      │   sync   pull / push changes       │
 │   │  validates every write    │   signed in)      │   files  upload, download          │
 │ Store: Dexie (IndexedDB) ─────┼──── outbox ──────►│   rooms  polls, exit tickets       │
 │                               │◄─── changes ──────│   accounts, rooms, shares, teams  │
 │ service worker: works offline │                   │ SQLite (node:sqlite) + files/      │
 └───────────────────────────────┘                   └────────────────────────────────────┘
```

## The data model (`packages/core`)

- **Documents.** Every stored thing is a document in a collection: classes, stacks, screens, widgets,
  class lists, files, linked folders, events, settings, templates, saved widgets, attendance, the
  student log, rewards, plans and lessons. `src/schemas.ts` defines each one with zod (the `zod/mini`
  build, to keep the app's download small), and `parseDoc()` validates every write, in the browser and
  on the server alike.
- **Shape.** A class has stacks; a stack has screens; a screen has widgets. A widget's position and
  size (`x`, `y`, `w`, `h`, `z`, `rotation`) live at the top level and its own state lives in `data`,
  so saving a widget's state can never move it.
- **Every document** has `id`, `createdAt`, `updatedAt`, `version` and `trashedAt`. Deleting moves a
  document to the trash for 30 days (Recently deleted); Undo and redo work on the repo's history.
- **The Store** (`src/store.ts`) is a small interface (get, put, query, transactions). Drivers:
  `drivers/dexie.ts` (IndexedDB in the browser), `drivers/memory.ts` (tests) and the server's SQL store
  (`server/src/store/sql.ts`). The same store test suite runs against each.
- **The repo** (`src/repo/`) holds the operations the app uses (add a widget, move a stack, restore from
  the trash). Components only ever call the repo.
- **Backups** (`src/backup.ts`) are zip files of every document and file, in the same format the server
  exports. `src/legacy/` imports the old app's export.

## The app (`apps/web`)

- **Vue 3 and Vite**, plain JavaScript with `<script setup>`. Views load when they're opened (the stack
  editor, Templates, Library, My class, Settings), so the first screen downloads as little as possible.
- **Widgets** are components in `src/components/widgets/`, listed in `src/widgets.js` and described in
  `packages/catalog/src/tools.js`. Each keeps its state through `useWidgetState`, which saves shortly
  after a change and when the page hides.
- **Offline.** A service worker (vite-plugin-pwa) keeps the app and its tools on the computer.
  Settings can ask the browser to keep the app's data (persistent storage), and the app reminds the
  teacher to back up.
- **Files.** Stored files live in IndexedDB as blobs. Linked folders (File System Access API) are read
  in place and never changed.
- **Language.** `src/kit/i18n.js`: `t()` for interface text, `tx()` for text that lives with data,
  with English in `locales/en-CA.js` and French in `locales/fr-CA/`.
- **Presenting.** Full screen, or a presenter view that opens the board in a second window (the
  projector) and steers it from the laptop over a `BroadcastChannel`.

## Accounts and sync

- **Finding a server.** A server marks the `index.html` it serves with
  `<meta name="classroomstack-server">`. Without the mark (the free static site), the app never calls
  an API.
- **Signing in** uses an email and password (scrypt hashes), a one-time link emailed to the teacher
  (15 minutes; the app asks before using it, so an email scanner can't use it up), or Google
  (OpenID Connect with PKCE; `server/src/auth/google.ts` checks the ID token's signature and claims itself). The session is an `httpOnly` cookie
  (`__Host-cs_session` over HTTPS) that lasts 30 days. Emailed links and sessions are stored only as
  SHA-256 hashes.
- **Sync** (`apps/web/src/data/sync.js`) is local-first. Every change goes into an outbox in IndexedDB
  and is pushed in the background; the server's changes come back by sequence number (`/sync/pull`).
  The newest edit wins. One tab leads the syncing (a Web Lock). Files upload before the documents that
  use them and download only when they're shown.
- **Teaching sessions.** `stacks.teachAgain` creates an independent stack with an optional `lessonId` pointing at the original. A single transaction creates new screen and widget IDs and remaps internal screen links. `session.ts` applies the selected resets and strips roster data when changing classes. Each session keeps its own last screen even in local mode. Deleting the original leaves the copies usable.
- **Continue where you left off.** A signed-in teacher’s board updates the stack’s optional `lastScreenId` with `lastOpenedAt` through `stacks.markOpened`. My stacks resolves the most recent stack and checks that the screen still belongs to it. A missing or deleted screen falls back to the first one. A projector only follows its controlling window. The Library keeps the destination chosen for the current visit. The local version keeps its existing browser bookmark.
- **Student information** (class lists, attendance and the student log) stays on the device unless the
  class turns on `syncStudents`. Turning it off deletes that class's student documents from the server.
- **Workspaces.** Each account has its own workspace; every query is scoped to it. Teams share stacks
  through a team library, and a share link publishes a copy of one stack without its notes.

## The server (`server/`)

- **Node 26 runs the TypeScript directly** (type stripping), so there's no build step. Hono handles
  the routes; `node:sqlite` stores accounts, workspaces and documents; uploaded files
  sit on disk under their SHA-256 hash.
- **Settings** come from the environment and are checked at start (`src/config.ts`). See
  [self-host.md](self-host.md) and [admin-runbook.md](admin-runbook.md).
- **Security.** Same-origin checks on every write, rate limits on sign-in and polls, strict headers, API
  answers that are never cached, and JSON log lines without passwords, tokens or student information.
  See [security-checklist.md](security-checklist.md).
- **Rooms** (`src/api/rooms.ts`) are live polls and exit tickets. The teacher's widget opens a room with a
  6-digit code; students' devices join at `/join` and send an answer with a random id kept on that
  device. Rooms live in memory only and close after two idle hours.
- **Access.** All authenticated teacher workspaces can open rooms, create teams and share. Optional operator storage limits apply equally to each workspace.
- **Admin commands** (`src/admin.ts`): list users, reset a password, make a consistent backup.

## The marketing site (`apps/site`)

An Astro site. Everything factual comes from the same sources as the app: tools and plans from
`packages/catalog`, the self-host guide, notices and release notes from their Markdown files, and the
comparison from the parity list. `scripts/check-site.mjs` checks its links and claims.

## Checks

`npm run launch-check` runs every launch criterion (`launch-criteria.json`): provenance, builds, lint and
types, unit and end-to-end tests, the catalog and parity, busy-teacher scenarios, accessibility,
performance budgets, the server, self-hosting, security, the site, docs and known issues.
