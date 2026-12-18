# Build a tool

Every tool in Classroom Stack is a small, separate module: a catalogue entry, one Vue component, its words in English and French, and its tests. This guide walks through adding one, using a coin flip as the example. Read [Why Classroom Stack is built the way it is](design-principles.md) first: a tool earns its place by being useful the moment it opens, without asking the teacher to type anything in.

## 1. Describe it in the catalogue

`packages/catalog/src/tools.js` lists every tool. Add yours:

```js
{ type: 'coin-flip', name: 'Coin flip', icon: 'Coin', w: 360, h: 320, category: 'games',
  description: 'Flip a coin on the board: heads or tails.', status: 'stable', launch: true },
```

- `type` is stored with every saved copy of the tool, so it never changes once shipped.
- `w` and `h` are its size on the 1600 × 900 board. Make it big enough to read from the back of a classroom.

## 2. Write the component

Make `apps/web/src/components/widgets/CoinFlipWidget.vue`:

```vue
<script setup>
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
// What the tool keeps, with its defaults. It saves itself shortly after any change.
const s = useWidgetState(props, { side: 'heads', flips: 0 });
function flip() { s.side = Math.random() < 0.5 ? 'heads' : 'tails'; s.flips += 1; }
</script>

<template>
  <div class="coin">
    <p class="side" aria-live="polite">{{ t('widgets.coin.' + s.side) }}</p>
    <button class="w-btn primary" @click="flip">{{ t('widgets.coin.flip') }}</button>
  </div>
</template>

<style scoped>
.coin { width: 100%; height: 100%; display: grid; place-content: center; gap: 3cqmin; text-align: center; }
.side { font: 800 clamp(24px, 14cqmin, 120px)/1 var(--font-head); }
</style>
```

The rules every tool follows:
- **Fill the box.** The root fills 100% × 100% of the tool's box; size text with `cqmin` so it grows with the tool.
- **Keep state with `useWidgetState`,** never with your own storage. Everything is saved through `packages/core`.
- **Use pointer events,** so it works with a mouse, a finger and a smartboard pen.
- **Clean up** timers and sounds when the component unmounts.
- **Keep records off the board.** If the tool keeps anything about pupils, show it only at the teacher's desk. `inject('classFacing')` is true when the tool is presented or on the projector.

Register it in `apps/web/src/widgets.js`, beside the others:

```js
const CoinFlipWidget = lazy(() => import('./components/widgets/CoinFlipWidget.vue'));
// …and in the map of components:
'coin-flip': CoinFlipWidget,
```

## 3. Give it words in both languages

- **The tool's own text** goes in `apps/web/src/locales/en-CA/widgets.js` and `apps/web/src/locales/fr-CA/widgets.js`, under the same key: `coin: { flip: 'Flip', heads: 'Heads', tails: 'Tails' }`.
- **Its name and description** are translated by their English, in `apps/web/src/locales/fr-CA/phrases.js`.
- **Spelling** is Canadian: colour, centre, behaviour.

`npm test` fails if a key is missing in either language.

## 4. Give it an icon

Add a drawing to `toolIcons` in `apps/web/src/toolIcons.js` under the icon name you chose in the catalogue. A coin might start with `Coin: circle(12, 12, 9, gold) + circle(12, 12, 6)`. Keep strokes inside the 24 × 24 grid. Use the inherited ink colour for the outline and one of the file’s fill colours for emphasis. Check it at 22 px in All tools and in white on the site’s tiles. The older interface icons still use `icons.js` and `iconBoxes.js` for measured bounds.

## 5. Offer it

A tool in the catalogue can be added to old boards and backups, but teachers only see the tools in `CLASSROOM_GROUPS` in `packages/catalog/src/index.js`. To offer yours:
1. Add its `type` to a group.
2. Give it a one-line description for the home page (`toolbox` in `apps/web/src/locales/en-CA.js` and `fr-CA/app.js`).
3. Take its picture for the home page and the site: `TOOLS=coin-flip npm run shots -- site-tools`.
4. Give it a classroom example on the site's "Which tool would you reach for?" page (`apps/site/src/pages/lesson-ideas/index.astro`).

## 6. Test it

- **Logic:** a unit test beside the code (`*.test.js`, Vitest) for anything with rules.
- **In the browser:** an end-to-end test of how a teacher uses it, in `e2e/toolbox.spec.mjs`. The accessibility audit (`e2e/a11y.spec.mjs`) picks up every offered tool by itself.
- **Before you push:** `npm run verify:quick`, and `npx playwright test --project laptop` for the browser tests.

## With an AI assistant

If you use an AI coding assistant, point it at [skills/build-a-tool/SKILL.md](../skills/build-a-tool/SKILL.md). It can be one in the cloud, or one that runs a model on your own computer. The file walks it through this guide from your side of things: it starts from the moment in your lesson and checks what's already here. Then it builds the tool the way the others are built, and helps you bring in a tool another teacher made or send yours back. Assistants that read skill folders can use the file as it is. You can also tell yours to read it first. [AGENTS.md](../AGENTS.md) points any assistant to it.

## Sharing it

Classroom Stack is AGPL-3.0-only. You can run a changed copy for your own class or school. If you offer it to others as a service, share your changes. To send a tool back to the project, open a pull request on [GitHub](https://github.com/Jeremy-Sheeshka/classroomstack).
