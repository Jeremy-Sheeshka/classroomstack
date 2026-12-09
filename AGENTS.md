# Working on Classroom Stack with an AI assistant

Classroom Stack is a set of small classroom tools that a teacher opens on the board partway through a lesson, beside their own files. It's a Vue 3 and Vite web app (`apps/web`). Its data layer is in `packages/core`, and the list of tools is in `packages/catalog`.

- **To build, change, bring in or share a tool,** follow [skills/build-a-tool/SKILL.md](skills/build-a-tool/SKILL.md).
- **To run it:** `npm install`, then `npm run dev` (http://localhost:5173).
- **To check it:** `npm run verify:quick`, then `npx playwright test --project laptop` for the browser tests.
- **Rules that hold everywhere:**
  - The app makes no network calls and keeps no analytics.
  - Students never need accounts.
  - All storage goes through `packages/core`.
  - Words on screen go through `t()`, in English and French, with Canadian spelling.
  - Nothing is copied from other classroom websites.
- `CLAUDE.md` and `progress.md` are the maintainer's own working notes. Their release steps don't apply to a teacher's copy.
