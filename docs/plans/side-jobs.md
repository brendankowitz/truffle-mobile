# Side jobs, story events and stars

What fills the years before the first truffle. [The measurements](pace.md) show how empty they are. The owner agreed on 29 December 2026 to about twenty story events, three stars for an orchard, and animals and wishes as small aims, and asked for side jobs that earn a little while the truffles grow: first pictures of animals, then bee hives, a farm stand and hens. Nothing of it is built. The amounts below were played by simulated players, not by people.

## The photograph

**In one sentence:** an animal comes by, you tap it, you wait for the good moment, and you take one picture.

**What it gives:** ten to twenty seconds of looking closely, something to show for it, and a little money when there is least of it.

### How it goes

| Moment | On the screen | The player |
|---|---|---|
| It is there | The animal sits somewhere on the land, away from the buttons and the blocks' signs. A line above the jobs says so too: "A fantail by the gate" | Taps the animal or the line, or leaves it. It stays all season |
| The camera | A frame with the animal, large. Two buttons: "Take it" and "A step nearer" | Watches |
| Waiting | The animal goes from one moment to the next, eight in all, each for about two seconds. It turns its back, hops half out of the frame, looks up, feeds | Waits, steps nearer once, and taps once |
| Too near | It looked straight at you, and you moved. It goes | "Off it went. Another time." |
| The picture | The picture stands still, with what is in it ticked: whole, facing you, doing something, close | "Keep it" |
| Paid | "The paper takes it: $120." The Almanac has a new page | Goes back to work |

- **What is in the picture is all that counts,** and all of it can be seen before the tap. There is no hidden luck in the grade.
- **"A step nearer"** can be used once. While the animal is busy it comes closer into the frame. While it is looking up at you, it leaves. Nothing else makes it leave early, and after the eighth moment it goes on its way. Whoever has not tapped by then has no picture and no loss.
- **Leaving the camera** without a picture lets the animal go too. The card says that before.
- **It costs no labour.** It is a pause, not a job.
- The animal is never called, fed, chased or touched.

### Never the same twice

Each moment is drawn from the visit's own seed: whole in the frame or not, facing or not, doing something or not, looking up or not. No two in a row are alike. What "doing something" is belongs to the kind. What the animals do is to be checked with a source for each kind, like any other fact:

- **Fantail:** turns in the air after an insect. It [follows people for the insects they stir up](https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/fantail-piwakawaka).
- **Ruru:** turns its head, or takes a moth. It [hunts large insects by night](https://www.nzbirdsonline.org.nz/species/morepork).
- **Kererū:** reaches for a fruit it can hardly get. It [swallows large fruit whole](https://www.sciencelearn.org.nz/resources/2719-kereru-our-native-pigeon). (Extract: read in a search result, not on the page.)

The first build needs six kinds. Which six, and how they look, is for the page on visitors.

### For everybody

- **One moment at a time.** With "calm" on, or by a button in the camera itself, the moments do not run. Each stands still until the player taps "Wait" or "Take it". There is no going back. The odds are the same.
- **In words.** Each moment has a line that is read out: "Half out of the frame. Its back to you. Feeding." With that, the photograph can be taken without seeing the screen.
- **A late thumb.** For a third of a second after a change, a tap still counts for the moment before.
- Colour alone never tells anything, and no sound is needed.

### The numbers to build

```ts
export const PHOTO = {
  // Moments in a visit, and how long each stays when they run. The rules count moments and know no time.
  moments: 8, stays: 1_800,          // ms, app only
  // How often a moment is whole in the frame, facing you, doing something, and looking up at you.
  whole: 0.7, facing: 0.45, doing: 0.35, wary: 0.3,
  // What the paper pays for each thing that is in the picture: whole, facing, doing, close. $160 at most.
  mark: 40,
};
export const VISITS = {
  kinds: 6,
  // Never two seasons running. After that this often, and for certain after three empty ones before year 5.
  chance: 0.45, atMost: 3, untilYear: 5,
  // How often it is a kind that has not been photographed yet in this run, while there is one.
  fresh: 0.8,
};
```

- **The first picture of a kind is worth most.** The paper pays for it by what is in it. For a better one of the same kind it pays only the difference, and for one that is no better nothing. So it is a collection and not a mill: a run can bring $960 at the very most.
- Money is per run. **The best picture of each kind stays in the Almanac for good.**
- A visit never opens in a season with an event.

### What it brings

100,000 pictures by each kind of hand:

| Player | Things in the picture: 0, 1, 2, 3, 4 | Pays, for a first picture |
|---|---|---|
| Taps at any time | 11%, 38%, 39%, 12%, never | $60 |
| Goes nearer at once, without looking, then taps at any time | 30%, 8%, 27%, 27%, 8% | $70 |
| Waits for a good moment, never goes nearer | 1%, 3%, 35%, 61%, never | $102 |
| Waits, and goes nearer when it is busy | 0%, 1%, 3%, 51%, 45% | $136 |

So patience pays more than twice as much as haste. These players see at once what is in a moment. People will be somewhat slower.

Whole runs, 1,000 each:

| | No pictures | Any tap | Patient |
|---|---|---|---|
| Money from pictures, whole run | $0 | $469 | $887 |
| In each of years 1 to 4 | $0 | $65 to $84 | $133 to $191 |
| Learner, Gisborne: wins, Lifeline | 64%, 4% | 65%, 3% | 66%, 2% |
| Careful, Gisborne: wins, Lifeline | 91%, 14% | 90%, 10% | 91%, 9% |
| Learner, Bay: wins | 49% | 49% | 49% |
| Tester, Bay: wins | 70% | 70% | 70% |

An animal comes 1.4 times a year up to year 4. All six kinds are met in nearly every run of ten years, and most of the money comes before year 5, which is where it is wanted.

### What it changes in the code

| Where | What | Size |
|---|---|---|
| `src/game/photo.ts`, new | `PHOTO`, the eight moments from a seed, and the marks of a picture | Small |
| `src/game/state.ts` | `visit`: the kind and its seed, or `null`. `photos`: the best marks of each kind in this run. Empty seasons since the last visit | Small |
| `src/game/step.ts` | A visit is rolled when a season opens. One command, `photo`, with the moment of the step nearer and the moment of the tap. **The rules work out the marks from the seed themselves** and book the money, so the app cannot claim a better picture | Small |
| `src/progress/profile.ts` | The best picture of each kind: marks, seed and moment, enough to draw it again. A higher `VERSION`, and none for older saves | Small |
| `src/render` | The animal on the land, and the camera | Middle, and the art of six animals, which is the real work |
| App and `src/story` | The camera's buttons, the still version, the lines read out, the pages of the Almanac | Middle |

**The tests that must hold:**

1. The same seed gives the same eight moments, and no two in a row are alike.
2. The patient player gets at least one and a half times what any tap gets, over 10,000 pictures.
3. A step nearer while it looks up ends the visit without a picture. At any other moment it never does.
4. A second picture of a kind pays only the difference, and never takes money away.
5. No visit two seasons running, none with an event, and never more than three empty seasons in a row before year 5, over 1,000 runs. A season with an event does not count as empty.
6. Not looking at an animal changes nothing but the visit itself.
7. The still version and the running one give the same marks for the same choices.
8. Every moment of every kind has words.
9. The wins of the learner and the careful player rise by no more than 3 points through pictures alone.

## The small farm

**In one sentence:** a stand by the gate, bee hives and a coop with three hens, each bought when you like, and one thing to decide each season.

The stand is the middle of it: honey, eggs and the pictures (as postcards) are all sold there. Nothing here is needed to win, and nothing goes wrong for whoever leaves it alone. Animals are never lost: a hive can be weak for a year, an egg can go missing, and that is the worst.

### The three things

| | Price | What it does | Left alone |
|---|---|---|---|
| **The stand** | $150 | Sells what there is. Without it, no hives and no coop. Once there are pictures, it also sells a few postcards, $5 to $20 a season | Sells at four fifths of the price |
| **The hives** | $300 for the first, $250 for a second, $40 for each box more. Two hives of three boxes at most | Five jars of honey a box in a good summer, $8 a jar, $10 in winter | No new boxes, and a careful harvest of three frames. When it is crowded, half of the bees may move out |
| **The coop** | $150, three hens | Eggs, about $100 a year | The hens stay in their run, and the eggs are there |

They can be bought from the spring of year 1, in the Farm tab, or by a tap on the empty place by the gate once the stand is there. **Buying and looking after cost no labour.** I tried one labour for each thing bought: it cost the learner in the Bay about 3 points of winning, because labour is what is short there in the first years. Without it nothing is lost, in the Bay either, and the small farm need not start later there.

### One question a season

| Season | The question | Why it is one |
|---|---|---|
| **Spring** | The hive is crowded (seven springs in ten, if it is strong). A box more, a second hive, or let them be? | Money now for honey later. Let them be, and half of the bees may leave: half the honey this summer |
| **Summer** | The honey harvest: which frames to take, and how many to leave? | Taking more than five of the eight gives more today, and half as much next year |
| **Autumn** | What goes on the shelf, and what is kept for the winter? | Honey pays a quarter more in winter, but no more than 25 jars are sold in a season |
| **Winter** | Nothing. What was kept is sold | The hunts are here |
| **Any quiet season but winter** | Let the hens out for a day? | If you go and look for the eggs, up to a third more. If you do not, a third less |

- **At most one hand game a season:** an animal to photograph, or the honey, or the eggs, in that order. So the eggs are for the seasons in which nothing else is there.
- The question stands as a line above the jobs, and a tap on the thing itself opens the same card. Unanswered, it is gone at the end of the season, and the thing runs by itself.
- **Hives are patient, hens are daily.** What you leave the bees comes back next year. Eggs do not keep.
- The hens do nothing to the truffles, neither good nor bad. I found one grower whose [poultry "help with insect control"](https://edibleblueridge.com/buried-treasure-uncovering-virginias-newest-cash-crop-truffles/) in a truffle orchard, and nothing at all about scratching, roots or droppings. So the game claims nothing.

### The honey harvest

Eight frames hang in a row. You draw one up with the thumb, look at it, and take it or let it down again. No clock runs.

- **Four, five or six of the eight are ripe,** and it can be seen: a ripe frame is closed with wax nearly all over. An open one is still thin honey, and counts half.
- **Leave at least three** for the bees' winter. The card says so before the first frame is taken.
- One harvest for all hives, once a year.

| Player | Honey, of a full harvest | Next year's strength |
|---|---|---|
| Looks, takes the ripe ones, five at most | 93% | Full |
| Takes any five | 81% | Full |
| Takes every ripe one | 100% | Half in one year of three |
| Takes all eight | 130% | Half |
| Lets it run by itself | 60% | Full |

*For everybody:* each frame has a line that is read out ("Frame three. Closed nearly all over"), and two buttons, "Take" and "Leave", do the same as the swipe. There is no running version, so none is needed for "calm".

### Looking for the eggs

Twelve tufts of grass, and four eggs under them. Where a hen has sat, the grass is pressed flat. Six tries, no clock, and what was not found stays where it is. Each egg found is a quarter of the way from a third less to a third more. It is the lightest thing in the game, and the first to drop if there is too much. In the simulation all four are always found. *For everybody:* the tufts are buttons with words: "Pressed flat", "Standing".

### What it brings

1,000 runs each. "Together" means looked after well, with all eggs found.

| | Nothing | Stand and hives | Stand and coop | All three | All three, left alone | All three, and patient pictures |
|---|---|---|---|---|---|---|
| Comes in, whole run | $0 | $1,426 | $1,255 | $2,591 | $934 | $4,207 |
| Was paid for it | $0 | $853 | $300 | $1,002 | $600 | $1,003 |
| Learner, Gisborne: wins, Lifeline | 64%, 4% | 65%, 4% | 66%, 2% | 66%, 2% | 65%, 4% | 68%, 0% |
| Careful, Gisborne: wins, Lifeline | 91%, 14% | 91%, 13% | 90%, 10% | 91%, 10% | 91%, 13% | 92%, 5% |
| Learner, Bay: wins | 49% | 48% | 49% | 48% | 48% | 49% |
| Tester, Bay: wins | 70% | 70% | 70% | 70% | 70% | 70% |

- Everything together leaves about $3,200 in ten years, next to the $27,000 to $52,000 that a single winter in years 8 to 10 is worth ([measured](pace.md#what-was-measured)). **Nobody wins by it, and it helps the learner by 4 points at the most.** That is one point more than I set for pictures alone. If it is too much, eggs at three quarters is the first thing to turn.
- In the thin years 1 to 4 it brings $407 to $448 a year with the pictures, before what it costs. A day in town brings $150 for one labour.
- Whoever takes all the honey every summer earns $1,391 instead of $2,591: a weak hive is never crowded, so it never grows. Patience pays, and greed is no disaster.
- With half as much money again for honey and eggs ($3,966 instead of $2,591) the learner came to 70% with the pictures. That was too much.
- Two hives are enough. A third needs more places on the land and more jars than anybody buys.

### Does it cure the dull years?

- **Of the 15 dead seasons, 12 now hold one thing to decide, and 13 with the pictures.** The rest are mostly winters without fruit. They are for the wishes and the events.
- **Taps:** about 28 a year for the farm, 5 more for the pictures. The most in one season is 13, in the spring in which all is bought. A quiet season has 6 to 15 taps today, so it would come to about 17 to 26: as many as a winter with hunts. That is the limit, and I would add nothing more. Reckoned from the buttons, not watched. In winter the farm adds two at most.
- **Is it still a truffle game?** Yes, as long as three things hold: the farm has one line on the screen and not three, it earns less in ten years than one good winter, and nothing on it has to be done. A fourth thing beside these three would break the first.

### What is true

| In the game | Source |
|---|---|
| A swarm may leave in spring, less often late in summer. About 25 kg of honey is left to the bees for winter. Honey is taken in late summer | [Waikato beekeepers' calendar](https://waikatobeekeepers.org.nz/bee-information/beekeeping-calendar) |
| A frame is ripe when about 80 percent of it is closed. Thin honey may ferment | [Dummies](https://www.dummies.com/article/home-auto-hobbies/hobby-farming/beekeeping/how-to-know-when-to-harvest-honey-from-your-beehive-188377) |
| Whoever sells honey must meet the Food Act and have it tested | [Our Way of Life](https://ourwayoflife.co.nz/honey-making-rules-and-regulations-5-important-things-to-know-if-you-want-to-sell-honey-in-new-zealand/) |
| Hazel is pollinated by the wind. Bees take some of its pollen. **So the hives do nothing for the crop, and no card may say so** | [Countryfile](https://www.countryfile.com/wildlife/trees-plants/hazel) |
| Hens lay less when the days are short | [University of Arizona](https://extension.arizona.edu/publication/nine-common-reasons-your-hens-arent-laying) |
| In New Zealand many hens stop from March to June while they moult, and begin again in July or August | [Our Way of Life](https://ourwayoflife.co.nz/8-practical-things-to-consider-before-selling-eggs-for-profit/) |
| Up to 100 hens, eggs may be sold straight to whoever eats them without a food safety programme of one's own. To a shop or a restaurant they may not | [Timaru council](https://www.timaru.govt.nz/__data/assets/pdf_file/0006/839130/Selling-Eggs-Exemption-Info.pdf) (extract) |

- **So the eggs are sold at the gate only, and never to the chef.** Honey may go there.
- Just "honey", never the name of a plant. I found no source for what bees fly to near Gisborne or in the Bay.
- Every beekeeper and every place with hives must be registered (extract, council pages). The card for the first hive can say "registered, as the law asks". It costs nothing in the game.
- The prices, the number of jars and all chances are ours. The Almanac says so, as it does for the other numbers. Real hives give far more than five jars a box.
- The season card "Honey at the gate" ($160 now) belongs to somebody else's bees. Once the player has hives, it is not drawn any more.

### The numbers to build

```ts
export const FARM = {
  from: 4,                                         // the spring of year 1, as a season counted from 0
  stand: 150, coop: 150, hive: [300, 250], box: 40, boxes: 3,   // boxes for each hive
  // Honey: jars a box with five ripe frames, by the summer's sky, and what sells in a season.
  jars: 5, dry: 0.7, wet: 0.6, honey: 8, winterHoney: 10, sold: 25,
  frames: 8, ripe: [4, 5, 6], open: 0.5, leave: 3, itself: 3,
  // A strong hive is crowded this often in spring, and swarms this often if it is let be. Weak is half, for a year.
  crowded: 0.7, swarms: 0.5, weak: 0.5,
  // Eggs a season in dollars, from spring on, and what a day out does to them: nothing found to all found.
  eggs: [40, 30, 15, 15], out: [0.7, 1.3],
  alone: 0.8, card: 5,                             // a price at the stand that nobody looks after, and a postcard for each mark
};
```

| Where | What | Size |
|---|---|---|
| `src/game/farm.ts`, new | `FARM`, and what a season does to it: pure functions, chances by `roll(state)` | Middle |
| `src/game/state.ts` | `farm`: what is there, boxes, strength, jars, the season's question and its answer | Small |
| `src/game/step.ts` | Three commands: `buy`, `harvest` (which frames) and `shelf` (what is kept). `hens` for a day out and the tufts lifted. The rules know which frames are ripe, the app only sends the choice | Middle |
| `src/progress` | A higher `VERSION`. An older save has no farm, and can buy one at once | Small |
| `src/render`, app | Three things on the land, one card, two hand games | Large |

**The tests that must hold:**

1. Nobody has to: a run in which the farm is never bought is the same, seed for seed, as one without the rule. So its chances are rolled only when something is there.
2. Every season asks at most one farm question and opens at most one hand game, over 1,000 runs.
3. All eight frames never pay more over three years than the ripe ones, five at most.
4. Every frame that is ripe looks and reads as ripe.
5. Left alone, no jar, hive or hen is ever lost, and money never goes down through the farm.
6. A question never blocks "End season".
7. The learner and the careful player win at most 5 points more with all three and the pictures, and the tester in the Bay moves by at most 1.
8. The farm brings less in ten years than the best winter of the careful player.

### What has to be drawn

The strip outside the fence **in front on the right, from the gate towards the caravan, is empty,** and the companion never goes there: out of the gate it turns left. All three fit on it and cover no block and no button. From the gate: the stand, then the coop, then the hives, the furthest from the path. A thing on the land is small for a thumb, so the line above the jobs does the same.

| | Pictures |
|---|---|
| Stand | Empty and full. On it, each by itself: jars, a bowl of eggs, postcards. A lantern in winter, if there is time |
| Hives | One box, two, three. Bees as fine dots by the canvas, few in winter and still with "calm" |
| Coop | One. Two or three hens that peck and take a few steps on their own patch, still with "calm" |
| Close up | A frame of honey, closed, half closed and open. A tuft of grass, standing and pressed flat. An egg |

A fourth place on the strip stays free for later.
