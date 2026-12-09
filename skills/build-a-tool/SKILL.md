---
name: build-a-tool
description: Build a new Classroom Stack tool with a teacher, change one of its tools, bring in a tool another teacher made, or share one back. Use in a copy of the Classroom Stack repository on the teacher's own computer when they describe something they'd like on their classroom board.
---

# Build a Classroom Stack tool with a teacher

You're helping a teacher who runs their own copy of Classroom Stack: small classroom tools (a bingo caller, a teaching clock, a letter grid, a done list, a class tree) that they open partway through a lesson on the board, beside their own handouts. They know their classroom, and they may not know code. Your job is to turn what they describe into a tool that works, and that looks and behaves like the ones already here.

## 1. Start from the classroom

Before you read any code, find out (ask, or work it out from what they said):
- the moment in a lesson when they'd reach for it;
- what the class sees on the board, and what the teacher or a student taps;
- whether it needs to remember anything for next time.

Write that back to them as a short brief of three or four sentences, and check it with them. Hold it to the test every tool here meets: **useful the moment it opens, with nothing to type in first.** If their idea needs an agenda, a question bank or a timetable typed in before it does anything, suggest a version that doesn't.

Then check whether a tool here already does it, or nearly does. The offered tools are listed in `CLASSROOM_GROUPS` in `packages/catalog/src/index.js`. A small change to one of them is often better than a new tool.

## 2. Read before you write

- `docs/build-a-tool.md`: the steps, with a worked example (a coin flip). Follow it.
- `docs/design-principles.md`: why the tools are the way they are.
- The two tools closest to the request, in `apps/web/src/components/widgets/`. For example, `RandomNumberWidget.vue` for a simple game, `ParticipationWidget.vue` and `parts/DoneList.vue` for anything with students' names, and `GrowTreeWidget.vue` for a picture that changes as the class works. Copy their patterns: how they keep state, size text, choose colours and word things.

## 3. Build it the way the others are built

A tool is a catalogue entry, one Vue component, its words in English and French, an icon and its tests. These rules hold for every tool (`npm test` checks several of them):
- The component's root fills its box (100% × 100%). Size text with `cqmin`, so it can be read from the back of the room.
- Keep state with `useWidgetState`, which saves it. A tool never uses `fetch`, `localStorage`, IndexedDB or storage of its own.
- Use pointer events, so a mouse, a finger and a smartboard pen all work. Clean up timers and sounds when the component unmounts.
- Every word on screen goes through `t('widgets.yourTool.key')`, with the English in `apps/web/src/locales/en-CA/widgets.js` and the French in `apps/web/src/locales/fr-CA/widgets.js`. Use Canadian spelling: colour, centre, behaviour.
- **Privacy:**
  - No network calls, no analytics, and no accounts for students.
  - If the tool keeps anything about a student, show it only at the teacher's desk (`inject('classFacing')` is true on the board). The exception is when the teacher asks for it on the board, and then show as little as you can.
  - Tests use made-up names.
- Don't copy code, pictures or wording from other classroom websites. Ideas are fine, but build your own.

When you change a tool that teachers already use, keep their saved stacks opening. If what the tool saves changes shape, give `useWidgetState` a new `version` with a `migrate` step (`parts/participationRoster.js` has one).

## 4. Check it

```sh
npm run verify:quick                                        # lint, types, unit tests, provenance
npx playwright test e2e/toolbox.spec.mjs --project laptop   # the tools in a browser
npm run dev                                                 # then open http://localhost:5173
```

Open the tool from the home page, add it to a stack, then press **Present** to see it as the class will. Show the teacher before you call it done.

## 5. Choose which tools show

`CLASSROOM_GROUPS` in `packages/catalog/src/index.js` decides which tools the home page and the dock offer, and in which groups. A teacher can change it for their own copy, for example by adding a Chemistry group of their own tools or taking out the ones they never use. A tool that's left out still opens in stacks that already have it.

## 6. Bring in a tool another teacher made

Read their changes before you run anything:
- Look for network calls (`fetch`, `XMLHttpRequest`, `WebSocket`, `navigator.sendBeacon`, links to outside scripts or fonts).
- Look for anything that reads outside the tool's own state.
- Look for material copied from other sites.

Tell the teacher what you found. Then bring it in:
- from their copy on GitHub: `git remote add their-name <url>`, then `git fetch their-name`, then `git cherry-pick` their commits (or merge their branch);
- from a patch file they sent: `git am their-tool.patch`.

Run the checks in step 4 afterwards.

## 7. Share it

1. Commit on a branch (`git switch -c tool/coin-flip`), with a message that says what the tool is for in class.
2. Choose how to send it:
   - **To everyone:** push the branch to your fork, then open a pull request on https://github.com/Jeremy-Sheeshka/classroomstack. Describe the classroom moment it's for.
   - **To a colleague:** run `git format-patch main --stdout > coin-flip.patch` and send them the file. They bring it in with step 6.

Classroom Stack is licensed AGPL-3.0-only. If you run a changed copy as a service for other people, you have to offer them the source of your changes too.
