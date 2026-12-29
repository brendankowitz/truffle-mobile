# Side jobs, story events and stars

What fills the years before the first truffle. [The measurements](pace.md) show how empty they are. The owner agreed on 29 December 2026 to about twenty story events, three stars for an orchard, and animals and wishes as small aims, and asked for side jobs that earn a little while the truffles grow: first pictures of animals, then bee hives and a farm stand, and few things rather than many, so that one has to choose. Nothing of it is built. The amounts below were played by simulated players, not by people.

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

**In one sentence:** a stand by the gate, and two places beside the orchard for three things: hives, sheep or shelter trees.

- **Everything on it does something for another part of the farm.** What only brings money stays out. That is why there are no hens: they would have laid eggs, and nothing else.
- **There are two places and three things,** so something is always left out. Each thing can be had once.
- Nothing here is needed to win. No animal is ever lost or hurt: a hive can be weak for a year, and that is the worst.

### The stand and the three things

The stand is there from the first day, costs nothing and takes no place. It sells what the farm makes: honey, and the pictures as postcards. Later perhaps more.

| | Price | What it does | For what | Work |
|---|---|---|---|---|
| **Hives** | $300, and $40 for each box more, three at most | Seven jars of honey a box in a good summer. $8 a jar, $10 in winter | The stand | The most: a question in spring, summer and autumn |
| **Sheep** | $300 for a few, with guards for the trees | Every spring they graze ten blocks, and those count as weeded for that year. Their hooves cost the roots a little | The trees, and one labour a year saved | One question a year |
| **Shelter trees** | $1,000 | After two years every storm costs half, and the hives in their lee bring a quarter more | The whole farm, and the hives | None |

- They can be bought from the spring of year 1, in the Farm tab or by a tap on an empty place. **They cost no labour.** I tried one labour for each thing: the learner in the Bay lost about 3 points of winning by it, as labour is what is short there in the first years.
- **Changing one's mind:** only in spring. The old thing goes, half its price comes back, and the new one costs the full price. Shelter trees bring nothing back, and new ones need their two years again. So a mistake can be mended, but nobody swaps every season.
- A new orchard begins with empty places, so each run can be furnished in another way.

### What is asked, and when

| Season | Hives | Sheep |
|---|---|---|
| **Spring** | The hive is crowded, in seven strong springs of ten. A box more, or let them be? Let be, half of the bees may leave, and there is half the honey this summer | Which ten blocks do they graze? They save the weeding there. Where roots are thin, better not |
| **Summer** | **The honey harvest:** which frames to take, and how many to leave? | |
| **Autumn** | What to sell now, and what to keep for the winter? Honey pays a quarter more then, but no more than 25 jars are sold in a season | |
| **Winter** | Nothing. What was kept is sold | Nothing. They stay off the orchard while there are truffles |

- A question is one line above the jobs. A tap on the thing itself opens the same card. Unanswered, it is gone at the end of the season: no box is added, three frames are taken, the stand sells at four fifths of the price, and the sheep stay on their own place.
- **At most one hand game a season.** If there is honey to harvest, no animal comes.
- Whoever wants a quiet farm takes sheep and shelter trees. Whoever wants something to do takes hives. That is a choice too.

### The honey harvest

Eight frames hang in a row. You draw one up with the thumb, look at it, and take it or let it down again. No clock runs.

- **Four, five or six of the eight are ripe,** and it can be seen: a ripe frame is closed with wax nearly all over. An open one is still thin honey, and counts half.
- **Leave at least three** for the bees' winter. The card says so before the first frame is taken. Whoever takes more has half the honey next year.

| Player | Honey, of a full harvest | Next year |
|---|---|---|
| Looks, takes the ripe ones, five at most | 93% | Full |
| Takes any five | 81% | Full |
| Takes every ripe one | 100% | Half, in one year of three |
| Takes all eight | 130% | Half |
| Lets it run by itself | 60% | Full |

*For everybody:* each frame has a line that is read out ("Frame three. Closed nearly all over"), and two buttons, "Take" and "Leave", do the same as the swipe. There is no running version, so none is needed for "calm".

### Which filling is best?

None, everywhere. 1,000 runs each, without pictures. Wins, then the Lifeline at Gisborne, or the mean cash at the end in the Bay. Bold is the most wins in a column. **Differences of one or two points are within chance.**

| Places | Learner, Gisborne | Careful, Gisborne | Learner, Bay | Tester, Bay |
|---|---|---|---|---|
| Both empty | 64.3%, 4% | 90.6%, 14% | **48.8%**, $138,300 | 69.9%, $150,800 |
| Hives | 65.8%, 3% | 90.3%, 11% | 48.4%, $139,200 | 69.7%, $151,800 |
| Sheep | 67.8%, 4% | 90.4%, 14% | 48.4%, $137,400 | 71.7%, $151,600 |
| Shelter trees | 65.7%, 1% | 90.4%, 8% | 48.2%, $138,100 | 69.5%, $150,600 |
| Hives and sheep | **68.7%**, 3% | 90.4%, 11% | 48.5%, $138,500 | 71.6%, $152,500 |
| Hives and shelter | 66.9%, 0% | **91.3%**, 5% | 48.0%, $139,200 | 69.7%, $152,100 |
| Sheep and shelter | 68.4%, 1% | 90.8%, 9% | 47.8%, $137,500 | **71.9%**, $151,600 |

- **Sheep** are for whoever forgets the weeding, and for the Bay, where labour is short. **Shelter trees** are for Gisborne, where most big storms come from year 3 on. In the Bay half of them come before the trees have grown. **Hives** bring the steadiest money: about $1,340 in a run, and they take most of the attention.
- **Two places are right.** With one there is no pair to think about. For three there is no room at every orchard, and with three things nothing would be left to choose.
- My first sheep were much too good: they grazed all twenty blocks each year, and the learner, who never weeds, went from 64% to 76%. So they graze once a year, ten blocks, and tread harder.

**With patient pictures too, and postcards at the stand:**

| | Learner, Gisborne: wins, Lifeline | Careful, Gisborne: wins, Lifeline | Learner, Bay: wins | Tester, Bay: wins |
|---|---|---|---|---|
| Neither | 64%, 4% | 91%, 14% | 49% | 70% |
| Pictures and postcards | 66%, 1% | 91%, 7% | 49% | 70% |
| And hives and sheep | 70%, 1% | 92%, 6% | 49% | 72% |
| And hives and shelter | 68%, 0% | 92%, 1% | 48% | 70% |
| And sheep and shelter | 70%, 0% | 91%, 3% | 48% | 72% |

Nobody wins by the farm alone. The learner gains up to 6 points with everything, which is more than the few that were allowed. Cheaper postcards ($2 for each mark instead of $5) hardly change that: 69.5%. If it is too much, the sheep are the thing to turn, by grazing five blocks and not ten. That is not measured. A farm that is bought and then left alone is not measured either.

### Does it cure the dull years?

| Places | Of the 15 dead seasons, this many hold a question | With pictures | Taps a year, with pictures |
|---|---|---|---|
| Both empty | 0 | 5 | 6 |
| Sheep and shelter | 4 | 8 | 8 |
| Hives and shelter | 11 | 12 | 22 |
| Hives and sheep | 12 | 13 | 24 |

- **The hives carry it.** They need no help from the sheep to fill the seasons. But the sheep are what makes the places a choice from the first day, and they touch the orchard itself. So **sheep belong in the first version,** and so do the shelter trees, which are the cheapest of all to build.
- The most taps in one season is 13, in a spring in which much is bought. A quiet season has 6 to 15 taps today and would have about 12 to 21: less than a winter with hunts (22 to 25). Reckoned from the buttons, not watched.
- What stays empty is mostly winters without fruit. They are for the wishes and the events.
- **Is it still a truffle game?** Yes, while the whole farm is one line on the screen, brings less in ten years than one late winter is worth ([$27,000 to $52,000](pace.md#what-was-measured)), and nothing on it has to be done.

### What is true

Each link was looked for in a source. The hives' own link is the weakest, and it is better to know that now.

| Link | What I found | In the game |
|---|---|---|
| Sheep and truffle trees | Real farms do it. In Quercy [a small flock of lambs](https://www.saint-gery.com/en/des-animaux-en-symbiose/) grazes under truffle oaks. Horses pressed the ground too hard, "and truffles do not like to be compressed". A grower in the Waikato [grazed sheep instead of hoeing or spraying](https://ourwayoflife.co.nz/sheryn-clothier-experiments-growing-truffles-waikato-home/) | Weeding saved, roots trodden |
| When they graze | One truffle farm lets them in [as soon as the harvest is over, at the end of August](https://kingstruffles.com/blogs/truffle-news/becoming-spray-free), for a few weeks | Once a year, in spring |
| Sheep and young trees | In California a stray flock [ate 300 young truffle trees](http://tehachapitruffles.blogspot.com/). Sheep [strip bark](https://www.gov.uk/government/publications/small-mammals-beavers-and-domestic-grazing-species-damage-to-trees-a-visual-guide/small-mammals-beavers-and-domestic-grazing-species-damage-to-trees) | The guards are in the price, and the card says why |
| Shelter and hives | Trees at least three metres high protect hives and [let bees fly in strong wind](https://eu-cap-network.ec.europa.eu/projects/practice-abstracts/ensuring-presence-trees-or-other-barriers-create-protection-against_en) | A quarter more honey. The amount is ours |
| Shelter and storms | That shelter belts slow the wind is [in Te Ara](https://teara.govt.nz/en/shelter-on-farms) (extract). Half the cost is ours | Storms cost half |
| Shelter and truffles | Trees that carry other root fungi of the truffle's kind should [stand 30 m away](https://www.southernwoods.co.nz/advice/truffles/). Trees of the cypress family have another kind of fungus (extract, not found for macrocarpa itself). Poplar and pine are not safe | "Shelter trees", drawn as cypresses. No claim that they help truffles |
| **Hives and truffle trees** | **None.** Hazel [is pollinated by the wind](https://www.countryfile.com/wildlife/trees-plants/hazel), and bees only take some of its pollen | No card may say that they help the crop |

**So in the first version the hives give to the stand and take from the shelter, but do nothing for the trees.** By the owner's rule that is thin. Their real reason comes with the fruit in the second version. If that is too long to wait, fruit has to come earlier. I would still begin with the hives, because without them the dull years stay dull.

About honey and the law:

- A swarm may leave in spring, less often late in summer. About 25 kg of honey is left for the winter ([Waikato beekeepers](https://waikatobeekeepers.org.nz/bee-information/beekeeping-calendar)). A frame is ripe when about 80 percent of it is closed, and thin honey may ferment ([Dummies](https://www.dummies.com/article/home-auto-hobbies/hobby-farming/beekeeping/how-to-know-when-to-harvest-honey-from-your-beehive-188377)).
- Whoever sells honey in New Zealand must meet the Food Act and have it tested ([Our Way of Life](https://ourwayoflife.co.nz/honey-making-rules-and-regulations-5-important-things-to-know-if-you-want-to-sell-honey-in-new-zealand/)). Hives must be registered (extract, council pages). The card can say "registered, as the law asks". It costs nothing in the game.
- Just "honey", never the name of a plant. I found no source for what bees fly to near Gisborne or in the Bay.
- Prices, jars and chances are ours, and the Almanac says so. Real hives give far more than seven jars a box.
- Two season cards belong to somebody else's animals: "Honey at the gate" ($160 now) and "Somebody's sheep" ($400 now, and all roots suffer a little). Each is not drawn any more once the player has their own.

### The numbers to build

```ts
export const FARM = {
  from: 4, places: 2, back: 0.5,                   // from the spring of year 1. What comes back for a thing given up
  price: { hives: 300, sheep: 300, shelter: 1_000 }, box: 40, boxes: 3,
  // Honey: jars a box with five ripe frames, by the summer's sky, and what sells in a season.
  jars: 7, dry: 0.7, wet: 0.6, lee: 1.25, honey: 8, winterHoney: 10, sold: 25,
  frames: 8, ripe: [4, 5, 6], open: 0.5, leave: 3, itself: 3,
  // A strong hive is crowded this often in spring, and swarms this often if it is let be. Weak is half, for a year.
  crowded: 0.7, swarms: 0.5, weak: 0.5,
  graze: 10, tread: 2.5,                           // blocks a spring, and what their roots lose. They count as weeded
  grown: 8, storm: 0.5,                            // seasons until the shelter stands, and what is left of a storm's bill
  alone: 0.8, card: 5,                             // the price at a stand nobody looks after, and a postcard for each mark
};
```

| Where | What | Size |
|---|---|---|
| `src/game/farm.ts`, new | `FARM`, and what a season does to it: pure functions, chances by `roll(state)` | Middle |
| `src/game/state.ts` | `farm`: the two places and since when, boxes, strength, jars, the season's question | Small |
| `src/game/step.ts` | Commands: `place` (what goes where, or away), `box`, `harvest` (which frames), `shelf` (what is kept), `graze` (which blocks). The storm's bill asks the farm. The rules know which frames are ripe, the app only sends the choice | Middle |
| `src/progress` | A higher `VERSION`. An older save has two empty places | Small |
| `src/render`, app | The stand and three things on the land, one card, one hand game | Large |

A block that only sheep have grazed does not count as worked on for the star Small.

**The tests that must hold:**

1. Nobody has to: with both places empty and no pictures, a run is the same, seed for seed, as one without the rule. So chances are rolled only for what is there.
2. At most one hand game a season, over 1,000 runs, and "End season" is never blocked by a question.
3. All eight frames never pay more over three years than the ripe ones, five at most.
4. Every frame that is ripe looks and reads as ripe.
5. Left alone, no hive and no sheep is ever lost.
6. No filling has the most wins for all four players of the table, and none costs any of them more than 2 points.
7. The learner wins at most 7 points more with the best filling and the pictures, the others at most 3.
8. Shelter trees halve the bill of every storm once they are grown, and never before.
9. Sheep never graze in autumn or winter, and never more than ten blocks a year.

### What has to be drawn

There is room beside the orchard for the stand and two places of the same size, at every orchard. The strip in front on the right, from the gate towards the caravan, is one that the companion never uses: out of the gate it turns left. Nothing covers a block or a button. A thing on the land is small for a thumb, so the line above the jobs does the same.

| | Pictures |
|---|---|
| Stand | Empty and full. On it, each by itself: jars and postcards |
| Hives | One, two and three boxes, side by side and low. Bees as fine dots by the canvas, few in winter, still with "calm" |
| Sheep | A trough on their place. Three or four sheep, there or among the trees in spring, still with "calm" |
| Shelter trees | A row, small and grown |
| An empty place | Something that says "here is room": two pegs and a string |
| Close up | A frame of honey: closed, half closed and open |

### Later

The second version: fruit in a block, which feeds the bees and is pollinated by them, and goods that are made where two things meet, such as honey with truffle.
