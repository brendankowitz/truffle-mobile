<div align="center">

# Trufflewick

**Run a truffle orchard on a loan, and wait for the ground to answer.**
Sweeten sour soil, plant trees, raise a dog or a piglet, and dig up the first truffle before the bank loses patience.

[**▶ Play it**](https://brendankowitz.github.io/truffle-mobile/) · TypeScript · React · PixiJS

</div>

---

## The game

Mags Hale has left you Trufflewick: one hectare near Gisborne, New Zealand, a $30,000 loan, and a notebook with the word
PATIENT on the front. You have ten orchard years, and one before them to get the ground ready. To win, bring in 20 kg of
black truffle in one winter and pay the loan back. It is played upright, on a phone, with one thumb.

![Three screens. The title: an orchard in autumn colours on a block of land, with Mudge sitting in front. The letter: Trufflewick is yours, and the goal is one winter with 20 kg of black truffle and the loan paid back. The first job: all 20 blocks ticked for lime, which takes 4 labour and $1,300.](docs/screenshots/start.jpg)

**What matters is under the ground.** You cannot see how sour the soil is, or what grows on the roots. A test
costs money and tells you how things were that day. Bare rings in the grass and flies on a still winter's day are free.

**A season is five pieces of work.** Lime, plant, weed, test the ground, train your companion, or take a job in town.
Then the weather comes, and the evening offers two cards. You keep one.

**Lime first, plant later.** Trees in sour ground give almost nothing, and you find that out years too late.

**The middle years are the hard ones.** The trees are too young, the money runs out, and there is always something
to decide. When a year ends below zero the bank gets nervous. After two in a row you need a lifeline.

**Then comes the hunt.** On a winter morning you lead your companion between the trees. The scent drifts with the wind. When
it sits down, praise it quickly, and lift the truffle slowly.

![Three screens. Summer of year 4: hazels with bare rings in the grass around them, a beagle sitting in front, and six jobs to choose from. Look below: the same blocks with their roots and the pH that was measured in each. An evening in autumn: a storm has cost $500, and there are two cards to pick from, Truffle butter and Oyster shells.](docs/screenshots/grow.jpg)

## Who hunts with you

You bring home one companion for a run, and train it for some seasons before it is any good.

- **Mudge** has two big ears and four large feet. Slow to start, and nobody will trust you more.
- **The dachshund** learns fast, walks slowly and will not wait long.
- **The cavalier** loves everybody at once and waits nicely, but has a soft nose and a short morning.
- **The beagle** has a fine nose, and goes where that goes.
- **The piglet** has the best nose of all, and eats some of what it finds.

None of them is a wrong choice. If you have nobody, you can hire a dog called Biscotti for the winter.

![Three screens. The Kennel: Mudge, a dachshund, a cavalier, a beagle and a piglet side by side, with the piglet chosen for $2,500. A winter morning: a cavalier sits between bare hazels and looks at you, over a button that says Good dog. The lift: a black truffle halfway out of the ground, and the words Draw it up slowly.](docs/screenshots/hunt.jpg)

## A living orchard

A season is one day. The sun rises when it opens and sinks as you use up your work. Clouds pass, gusts bend the
trees and carry petals, leaves or snow, and your companion goes for a walk by itself. In the Kennel the animals blink,
wag and tilt their heads. None of it is a hint: the ground speaks only through rings and
flies. A setting keeps everything still.

## How far along it is

One orchard, Gisborne, can be played from the first lime to the end of year 10. After that, "What the ground knew"
shows your worst block, and when you could have noticed. The next orchard starts with a little of what you had.

![Three screens. The market: 29 kg on the scales, sold for $21,039. The win in year 9: the gate stands straight, and Ms Adaeze Okafor of the bank says that the loan is cleared in full. The end of another run: What the ground knew, where block A1 gave nothing because it was planted at pH 6.9, too sour.](docs/screenshots/harvest.jpg)

The Almanac has real facts about truffles. [The technical notes](docs/technical.md#the-almanacs-facts) list the source
of each, and what could not be checked. The numbers in the game are made to play well, not to plan an orchard with.

Other places, more trees and more ways to play are in [the design](docs/functional-design.md), but not in the game yet.

After one visit it also plays without a connection, and it can go on the home screen. Saves stay on your phone.

## Running it

Needs Node 22.18 or later in version 22, or 24 and later.

```bash
npm ci
npm run dev          # play it, also from a phone on the same network
npm run verify       # lint, types, tests and the production build
npm run test:e2e     # plays the built game in Chromium and WebKit
npm run screenshots  # takes the pictures for this page
```

## How it is built

**The simulation is pure TypeScript**, with no browser, no clock and no `Math.random`, and lint stops anyone adding
them. The same seed and the same choices give the same run.

**React stops at the canvas.** PixiJS draws the orchard and the hunt. React draws the panels.

**Every picture is made in code.** Land, trees, animals and people are modelled in Python, rendered with Blender and
printed like a linocut.

**So is every sound.** Web Audio makes them as they play.

**Balance is played, not guessed.** Scripted players with different habits play whole runs. One that limes with care
nearly always wins, and one that never limes never does.

| Where | What |
|---|---|
| [`src/game`](src/game) | The simulation. Prices and trees are in `content.ts` |
| [`src/render`](src/render) | What is on the canvas |
| [`src/app`](src/app) | Panels, screens and sound |
| [`src/story`](src/story) | The words |
| [`src/progress`](src/progress) | Saves |
| [`src/offline`](src/offline) | Playing without a connection |
| [`tools/models`](tools/models) | Every model in the game |
| [`design/art`](design/art) | The finished pictures |
| [`docs/technical.md`](docs/technical.md) | More on all of this, and how to bake the art again |

Every push to `main` is tested, built and put on GitHub Pages by `.github/workflows/deploy-pages.yml`.

## Licence

MIT. See [LICENSE](LICENSE).
