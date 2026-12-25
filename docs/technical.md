# Technical notes

How the game in [the functional design](functional-design.md) is built, and where the two differ.

## What analysing the design found

The design was checked against itself before and while building. It is left as it was written. This is what did not add up, and what the game does about it.

| The design says | The trouble | The game |
|---|---|---|
| A run is "10 years, or 40 seasons" | Its ledgers run from year 0 to year 10, which is 11 years | 11 years, 44 seasons. Year 0 is for the ground |
| Tap a 3×3 block of trees; 400 trees | 400 does not divide by 9 | 20 blocks of 20 trees, 4 across and 5 along, like the grid of the paper prototype |
| In the bad-luck run "years 6 and 7 are strikes" | Its table is also below zero in year 8, at −$6,400. It leaves out the cash of the Lifeline taken in year 7 | Every year that ends below zero is a strike. Two in a row bring the Lifeline, which sets the count back to none |
| Hazel peaks in year 8 | The good-orchard table still grows in year 10. It does not say which trees it has, but only hazel among the first version's trees fruits by year 5 | Follows the table: hazel bears 55% of a full crop at 8 years, 90% at 9 and 105% at 10 (`TREES` in `content.ts`) |
| Truffles sell at $1,000/kg in the ledgers | That is the full price. The first version's broker pays 70% | Restaurants pay the full price, so contracts matter. They are signed in autumn, before the winter's price is known, and each kilo short costs 40% of that price |
| The credit line is a share of "orchard value" | The value is never defined | `worth()` in `src/game/money.ts`, below |
| The good-orchard ledger lists its setup costs | A puppy ($2,500) and the soil and root tests are not among them | Both cost money, so a player who buys them has less than the ledger shows |
| Do-it-yourself seedlings cost $14, bargain ones $30 | The cheaper ones are also contaminated less often (15% against 25%) and found out sooner. Both average 35% colonisation, and only bargain trees can do better than 50% | One labour plants three blocks of do-it-yourself trees, and five of any other |

**What the bank thinks the orchard is worth** is the land at $40,000, 35% of what the seedlings cost, half of the fence and the irrigation, and $1,500 for each kilo of the better of this year's and last year's harvest. It goes by what a banker could count, and knows nothing of the roots. With 400 certified trees, a fence and irrigation that is $55,300. A B rating lends 60% of it, or $33,180, so there is $3,000 left to borrow on top of the first loan. Credit is given in steps of $500.

**Where the upkeep comes from.** A quiet year in the ledger costs $5,050. Interest on $30,000 at 7.5% is $2,250 of that, and the remaining $2,800 is the $700 a season that the game charges.

### Where the game does something else

| | Design | Game |
|---|---|---|
| A dry summer | Halves the next winter's fruit | Halves it for hazel, which the design calls thirsty. Oak loses 15% |
| Chinese truffle | A second contaminant, sold at 10% | Not in the game. The only contaminant is winter truffle |
| Hired dog | $150 a day | $750 for the winter, which is five days |
| Grants | 10 to 25% of the setup | One card, worth $1,500 |
| Music | Tightens at harvest | The same single notes all year |
| Event labels | True, Inspired, Tall tale | The buttons say "It happened", "Half and half" and "Tall tale" |

### What only players can settle

No test here answers these. Scripted players have habits, but they are never bored, confused or charmed.

- **How often a first run needs the Lifeline.** The design aims at about 30%. A scripted beginner gives a figure for that script, not for people.
- **Whether waiting is fun**, which is what the first version is for.
- **How long a run takes.** The design's 29 minutes are a sum: 28 seasons of 30 seconds and 12 of 75. Four more quiet seasons would make it 31. Nobody has been timed.

### The Almanac's facts

The figures come from the design document. In December 2026 the sources were opened and read, and claims without one were cut back to what the design says or moved to the page's "In the game" line.

| Page or event | Checked against |
|---|---|
| `soil` | [Hall and others, 2017](https://italianmycology.unibo.it/article/download/6794/6583): New Zealand's soils are mostly sour, pH 7.9 is best, and one orchard took about 90 tonnes of lime a hectare before planting. The range 7.5 to 8.3 is the game's |
| `partners` | [The Truffle Association](https://nztruffles.org.nz/Purchasing-Trees): prices and tests of seedlings |
| `brule` | [Rural Delivery](https://www.ruraldelivery.net.nz/posts/New-Zealand-truffle-growing-industry): a sign that the fungus does well. That fruit is one or two years behind is the game's. In the first Gisborne orchard rings came in the first year and fruit in the fifth |
| `water`, `yields` | [Matarau](https://matarau.nz/whenua-uses-and-data/truffles/): little summer rain hurts the next season; nine years to 40 kg a hectare |
| `rivals`, the wrong-truffle event | [A paper in Mycorrhiza, 2023](https://par.nsf.gov/servlets/purl/10486748): looks alike, sells for much less, most likely comes from the nursery |
| `dogs` | [truffle-shop.com](https://www.truffle-shop.com/truffle-dog-truffle-pig/): it says **three years**, not the 12 to 18 months for which the design cites it |
| `ripe` | [Oregon State University](https://extension.oregonstate.edu/catalog/em-9369-oregon-native-edible-truffles), on Oregon's truffles. That raking hurts the roots is from the design |
| `spores` | [A paper in Scientific Reports, 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7064507/): how they are made, that Spain uses them widely, and that how they work is open |
| `cash` | [NZ Herald](https://www.nzherald.co.nz/nz/bay-of-plenty-truffle-company-encouraging-landowners-to-grow-black-diamonds/DZKSOGWYW2VSXKRAPPKHIDQHRY/): the cost. That it takes many years to pay is on Matarau, not there |
| `barren` | [RNZ](https://www.rnz.co.nz/news/country/445448/truffle-hunt-in-full-swing-with-expectations-of-supply-outstripping-demand): a third of 75 growers could produce truffles in 2017 |
| `price` | [Scoop](https://www.scoop.co.nz/stories/BU2605/S00058/400-truffieres-and-growing-nz-truffle-sector-launches-first-national-truffle-day.htm) |
| `noses` | [The 1989 study](https://pubmed.ncbi.nlm.nih.gov/2813372/), its summary only |
| The cabbage event | [Bristol University](https://www.chm.bris.ac.uk/motm/dimethylsulphide/dmsh.htm): dimethyl sulphide is in truffles and is the smell of cooked cabbage |

**Not checked:**

- The New Zealand Geographic page behind `pigs` and the pigs event refused to open. The [Truffle Association](https://nztruffles.org.nz/Dr-Ian-Hall-ONZM-Tribute-Page) confirms the first black truffles near Gisborne in 1993. For the pigs there was only a search engine's extract of that page.
- The article at Stuff that the design cites for barren orchards would not show its text, so `barren` uses RNZ.
- How fast lime works in Gisborne soil. The design could not confirm it either.

The labels of the three events are the design's: the pigs are true, the wrong truffle is inspired, and cabbage day is a tall tale (`LABELS` in `src/game/events.ts`).

## Technology

TypeScript, PixiJS 8 and React, built by Vite, as in [Fractured Alliance](https://github.com/brendankowitz/fracturedalliance-mobile). The game is a web page that can go on the home screen. The rules on layers, the service worker, the sound engine and the workflows come from there too.

| Layer | Rule | Why |
|---|---|---|
| `src/game` | The simulation. No browser, no clock, no `Math.random` | The same seed and the same commands give the same run, so whole runs can be played in a test |
| `src/render` | PixiJS. Reads the state, never changes it | A picture can be wrong without spoiling a game |
| `src/app` | React panels, sound, and `Game.ts`, which joins everything | React stops at the canvas |
| `src/story` | The words of cards, events, endings and the Almanac, as plain data. Advice is in `src/app/advice.ts`, because it depends on the state | Words can change without touching a rule |
| `src/progress` | What is kept between visits | One place decides what of a save can be trusted |
| `src/offline` | The service worker | It runs apart from the page |
| `tools/models` | The art, run by hand. Its output is committed | Neither the app nor its players need Blender |

Three checks guard the first layer. ESLint refuses imports from `src/render`, `src/app` and `src/progress` (but not yet from `src/story` or `src/offline`), browser globals, `Math.random`, `Date.now` and the functions whose last digit may differ between browsers, such as `Math.sin`. `tsconfig.game.json` compiles it without the browser's types. `tests/lint/angles.test.ts` looks for inexact maths once more, `**` included. ESLint also keeps `src/render` from importing `src/app`.

### Where things are

| File | Job |
|---|---|
| `src/game/content.ts` | Prices, trees, seedlings, jobs and credit. What a card, a storm or a lesson is worth stands beside its rule |
| `src/game/state.ts` | Everything there is to know about a run, as plain data, and the check that a save holds one |
| `src/game/step.ts` | `apply(state, command)`, the only way the game moves on |
| `src/game/ground.ts` | What goes on under the trees |
| `src/game/money.ts` | Credit, costs, sales and the end of a year |
| `src/game/cards.ts`, `events.ts` | What the 23 Season Cards and the three events do |
| `src/game/hunt.ts`, `dog.ts` | A morning with a dog, and how a dog learns |
| `src/game/replay.ts` | "What the ground knew": the worst block, and when its trouble could have been seen |
| `src/app/Game.ts` | Screens, saves, sound, and what the player is holding |
| `src/app/advice.ts` | The one line of advice above the panels |
| `src/app/pages.ts` | When each page of the Almanac turns up |
| `src/render/Stage.ts` | The one canvas |
| `src/render/Orchard.ts`, `Morning.ts` | The two pictures it shows: the orchard, and the hunt |

## A season

There is no clock outside the hunt. The state has a `phase`, each command is only heard in its own phase, and anything else is ignored.

1. **Open.** The season gets 5 labour, more or less by a Season Card, and its weather. In winter it also gets a market price. If there is fruit, there may be flies, and Ferris swears by a block. An event may come first.
2. **Work.** The player spends labour and money. Winter adds the harvest: choose who looks and where to start, hunt, then sell.
3. **End.** The weather acts on the ground. Upkeep, interest, dog food, pumping and storm repairs go out, and hay money comes in.
4. **Evening.** The weather is told, and two Season Cards are dealt. The last six dealt do not come again. Taking one opens the next season.

Winter's weather shows at once, because it decides whether there are flies. In the other seasons it shows in the evening. The card "An old forecaster" settles next summer's weather, but the game does not tell the player yet.

After winter's card the year is closed. Below zero it is a strike, and the rating drops. A second strike in a row brings the Lifeline, and after that has been used it ends the run. A year in profit lifts a C or a D by one step, and two in a row lift a B to an A.

The run is won when the best winter so far is 20 kg or more, the loan is nil and Ferris has been paid back. The player may then stay until year 10.

## What is hidden, and what is shown

A block holds the truth: `ph`, `water`, `roots`, `rival` (winter truffle), `mating`, `hurt` and more. Beside it is `known`, which holds what was measured and in which season. **The panels and the picture show `known`, never the truth.** Rings and flies are the only signs that come straight from the ground, until the replay at the end of a run. A reading does not follow the ground, so an old one can be wrong. After more than seven seasons the panel adds when the pH and black truffle readings were taken.

| Clue | What the player gets |
|---|---|
| Soil test, $25 a block | pH to one decimal, and water |
| Root test, $90 a block | A range for black truffle and one for winter truffle, and the mating balance. The black truffle range is at most 18 points wide, or 10 the second time. It is shifted a little, but always holds the truth of that day. Winter truffle that is not there is reported as none |
| Bare ring | In spring or summer, on a block that is doing well, from three years old for hazel and four for oak, later if the run's fruit is late. A block that qualifies has a 75% chance each time |
| Flies | On a still winter's day, on 70% of the blocks with more than 50 g of ripe truffle |
| Ferris | The best block 35% of the time, and otherwise any block |

Two things are decided by the seed, and not told beforehand. In 38% of runs the fruit comes a year or two late, and half of the runs have a storm that costs $5,000.

**What a block bears** is the crop for its trees' age × pH × roots × mating balance, less what rakes and pigs have done, less a dry summer, less what winter truffle has taken. `cropOf` in `ground.ts` is that sum.

The ground keeps notes as things go wrong. At the end of a run, `replay.ts` takes the planted block that gave least, finds its weakest factor, and marks the first season in which it could have been noticed.

## The hunt

`src/game/hunt.ts` runs 30 steps a second. `Game.ts` counts the time and hands it the finger's place. The field is four rows of three trees with up to seven truffles, more of them where the starting block bears more.

- **Scent drifts with the wind**, far downwind and hardly at all upwind.
- **The dog says it with its body.** It slows down where it smells something, and its tail beats faster. A better dog notices from further off. When it is close for a third of a second, it sits.
- **Praise it** before it digs by itself, which Mudge does after about ten seconds and the hired dog after nine.
- **Lift slowly.** Pulling faster than the skin can bear costs a grade each time, and so does a dog that has dug by itself.
- **The morning lasts 80 seconds of walking.** Standing still costs nothing.

One morning stands for the whole winter. The share of truffles found sets how much of all blocks' fruit comes in, and the grades set the price. Left to it, a dog finds 92% of its usual share, at 95% of the price. A perfect morning brings 108% and 112%. A rake needs no morning: it finds 60%, nearly half of it unripe, and tears the roots of every block that bears.

"Patient dogs" in the settings stops the dog from digging, and adds a button that lifts the truffle. The hunt can also be left to the dog.

A lesson is the same hunt with one to three targets.

## Saves

Everything is in one entry of `localStorage`, `trufflewick.profile.1`: the open run, the Almanac, the player's note, the settings, and what goes along to the next orchard. It is written after every command and when the game is put away.

- **A hunt is not saved halfway.** It starts again with the same truffles, because its seed comes from the run and the season. A lesson that is cut short has cost nothing.
- **Every field of a run is checked** when it is read. TypeScript refuses a new field in the state that has no check. A run with one bad field is dropped, and the Almanac, the note and the settings stay.
- **A save from a newer version is never written over**, unless the player clears it. The title says so.
- **Two tabs** share one save. When one saves, the other takes that in and goes back to its title.
- **The next orchard** gets a tenth of the cash (at most $12,000), up to 2 reputation, and Mudge, if there was one, half trained. Almanac pages stay for good.

A field that old saves lack makes their open run fail the check, and it is dropped. Before publishing such a change, fill the field in `parseProfile` before `isState` looks at the run. Raising the version does not help by itself: `parseProfile` takes version 2 or above for a later game's save, and nothing converts old ones.

## Without a net

`src/offline/worker.ts` is the service worker, and `release.ts` holds its decisions so that they can be tested. The build writes the worker to `sw.js` with a list of every file and its hash (`listRelease` in `vite.config.ts`). `vite dev` has none.

- **Once the title is up**, it fetches the whole game, three files at a time. It goes to work only when all of them are there and match their hashes.
- **Each release has its own cache**, and a page gets files of one release only, `index.html` too. Otherwise an older game could meet a newer save. The net is asked only when the phone has lost a file or its storage has not answered for three seconds.
- **A new release** is looked for at every start, and when the player comes back to a game that last looked an hour ago or more. It takes over when the game is closed everywhere, or when the player taps "A new version is ready" on the title. It never reloads a game being played.
- **Old caches go** at a later start, once no other window or release wants them.
- **Without a worker**, as in some private windows, the game loads as any page does.

If a published worker is ever broken, set `RETIRED` in `worker.ts` to `true` and publish. It then deletes the caches and takes itself away. `sw.js` must never vanish from the site, because a phone that finds none keeps the old one.

If a published release breaks, "Try again" on the error page drops the worker and the caches and loads the newest one, but only after the net has answered. That code is in `index.html`, so it works even when the game's own does not. The game's address with `?fresh` at the end does the same. Neither touches the save.

## How the art is made

The pictures are modelled in Python, rendered with Blender and printed like a linocut.

| File in `tools/models` | Makes |
|---|---|
| `press.py` | Shapes, camera, light, and the print itself |
| `land.py` | The slab of land in four seasons, fence, irrigation, gate, and what lies on a block |
| `trees.py` | Hazel and oak at four sizes, in four seasons |
| `dogs.py` | Mudge and the hired dog, Biscotti |
| `people.py` | The four people: looking, blinking and talking |
| `things.py` | Truffles, icons, the trees and ground of the hunt, skies, roots |
| `pack.py` | Trims them and writes the small files |

**The print.** `press.py` renders each scene three times: flat colour, light, and the direction of each surface. From these it cuts the picture. Bright parts are gouged out as strokes, darker ones are hatched, and the darkest are solid ink. Lines go where the surface turns or the colour changes, and small specks are left where the ink did not take. The lines wobble a little, as a hand does.

**Not everything is a model.** The roots seen under "Look below" are drawn as branching lines and turned into watercolour with numpy: soft inside, darker at the edge. The skies and the ground of the hunt are drawn with numpy and Pillow too, as flat prints.

**Dogs** are rendered at 16 headings with the light held still. Turning a finished picture would turn its shadows too.

**Packing.** `pack.py` cuts the empty margins off land, trees, tiles and roots, because they cost memory on the graphics chip, and notes what it cut in `design/art/frames.json`. `src/render/art.ts` uses that to put each picture in its place. The 98 pictures are 3.7 MB. The dogs and the field are loaded at the first hunt, the rest of the canvas before the title.

To bake them again:

```bash
npm ci   # the gate is lettered with the game's own font
python3 -m venv .venv && .venv/bin/pip install bpy numpy pillow fonttools brotli
tools/models/bake-all.sh "$PWD/.venv/bin/python" "$PWD/bake"
.venv/bin/python tools/models/pack.py bake design/art public
```

`JOBS` sets how many bakes run at once, and is 3 if left out. `public` at the end also writes the icons of the app. `bpy` is Blender as a Python package, and each release of it wants one version of Python.

## Sound

There are no sound files. `src/app/audio/synth.ts` holds a recipe for each sound: a few layers of swept tones or filtered noise, each with a level and a length. Web Audio plays them. The music is single plucked strings, and birds, crickets or a bell come by season.

At most six sounds play at once, and nine when one of them matters, such as a dog sitting down. A browser only allows sound after a touch, so the engine wakes at the first one. After a minute in the background it is made anew, because an iPhone's old one may stay silent. The switch on the side of an iPhone silences it. If anything about sound fails, the game goes on without it.

## Testing

| Command | What it does |
|---|---|
| `npm run verify` | Lint, types, unit and balance tests, and the production build |
| `npm run test:e2e` | Runs `tests/e2e` against the built game in Chromium and WebKit, on the screen of an iPhone 13 |
| `npm run screenshots` | Takes the pictures for the README |

GitHub runs the first two for every pull request, and the first again before it publishes.

`tests/lint` checks the rules on layers. One test lints a file that breaks them on purpose, so that a rule that stops working is noticed.

### Balance

`tests/balance/players.ts` holds scripted players. Each has habits: how often they lime, which trees and seedlings they buy, whether they test, weed, sign contracts or work in town, who hunts for them, and how well the hunt goes. They play whole runs through the same commands as the game, on many seeds, all of them on the same ones. Changing one habit and nothing else shows what that habit is worth.

For each player the report gives how many win and when, how many need the Lifeline, how many lose the orchard, and the harvest and cash by year. The hunt is not played but given a result by the player's skill. The yearly figures can be laid beside the design's two ledgers, bearing in mind what those leave out.

Two limits. The scripted players know the true crop when they sign a contract, which no person does, so contracts look better in the report than they are. And the report only prints: it fails nothing when the balance shifts.

The figures are not in this document yet.

## Publishing

`vite build` writes a site with relative links, so one build runs from GitHub Pages or a preview. `deploy-pages.yml` tests and publishes every push to `main`. It needs **Settings, Pages, Source: GitHub Actions** turned on once.
