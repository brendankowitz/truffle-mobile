# Working on Trufflewick

A portrait, one-thumb phone game about a truffle orchard. TypeScript, React, PixiJS, Vite. Node 22.18 or later in version 22, or 24 and later.

- [docs/functional-design.md](docs/functional-design.md) is what the game should be. It is the owner's document: do not edit it.
- [docs/technical.md](docs/technical.md) is how it is built, and where it departs from the design and why.

## Commands

```bash
npm ci
npm run dev          # play it, also from a phone on the same network
npm run verify       # lint, types, tests and build. Must pass before every push
npx vitest run src/offline   # only the tests under one path
npm run test:e2e     # the built game in Chromium and WebKit
npm run screenshots  # the pictures for the README, about two minutes
REPORT=1 npx vitest run tests/balance/report.test.ts --reporter=verbose   # who wins, and with what
```

## Layers

| Path | What | May not |
|---|---|---|
| `src/game` | The rules, as pure functions on plain data | Import another layer, touch the browser, read a clock, use `Math.random` or inexact maths such as `Math.sin` |
| `src/render` | The canvas, in PixiJS | Import `src/app`, or change the state |
| `src/app` | Panels in React, sound, and `Game.ts` | Hold rules of the game |
| `src/story` | Words, as data | Hold logic |
| `src/progress` | Saves | |
| `src/offline` | The service worker | |
| `tools/models` | The art, baked by hand into `design/art` | |

## Rules

- The game changes only through `apply(state, command)` in `src/game/step.ts`. Randomness comes from `roll(state)`.
- Show the player `block.known`, never the true values of a block. The end-of-run replay is the exception.
- Shared numbers belong in `src/game/content.ts`, and the words of cards, events and endings in `src/story`. The words on a button or card must say truly what it does.
- Whoever changes something that a player will notice adds a note to `NEWS` in `src/story/news.ts`.
- A new field in `GameState` needs a check in `isState`, a higher `VERSION` in `src/progress/profile.ts`, and a value in `parseProfile` for older saves. See "Versions" in the technical notes.
- Facts in the Almanac and labels on events must match the design. Say so where something is not verified. Do not add a fact without a source.
- After changing a number, look at the balance report, and mend the tables in the technical notes.
- Never remove `sw.js` from a published site. See "Without a net" in the technical notes.
- Do not edit `design/art` by hand. Change the model and bake it again.
