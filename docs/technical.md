# Technical notes

How the game in [the functional design](functional-design.md) is built, and where the two differ.

## What analysing the design found

The design was checked against itself before and while building. It is left as it was written, but for Mudge's second ear, which the owner asked for. This is what did not add up, and what the game does about it.

| The design says | The trouble | The game |
|---|---|---|
| A run is "10 years, or 40 seasons" | Its ledgers run from year 0 to year 10, which is 11 years | 11 years, 44 seasons. Year 0 is for the ground |
| Tap a 3×3 block of trees; 400 trees | 400 does not divide by 9 | 20 blocks of 20 trees, 4 across and 5 along, like the grid of the paper prototype |
| In the bad-luck run "years 6 and 7 are strikes" | Its table is also below zero in year 8, at −$6,400. It leaves out the cash of the Lifeline taken in year 7 | Every year that ends below zero is a strike. Two in a row bring the Lifeline, which sets the count back to none |
| The Bay of Plenty asks for "Profit by year 8" | In eight years a block that is started again does not earn what it costs, so there would be one right way to play | Ten years after the first, as at Gisborne. The owner decided it. The length is a value of each place (`years` in `PLACES`), so a harder one may differ |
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
| Too much lime | Full strength from pH 7.5 to 8.3. It does not say what happens above that | Above 8.3 a block gives 70% of its crop. No top-up lifts a block past 8.6. Both are the game's own numbers, see "Lime" |
| Teruel | Shared water and a water quota, a grid of traps, 60 kg a hectare with less than 15% damage, and a Beetle Surge that can also be met by an early harvest | No water to share. Four traps for twenty blocks, and four winters with 18 kg of sound truffle and less than 15% spoiled. The answer to a beetle year is two more traps |
| Spore traps | The name of the job | “Add spores”, as the traps of Teruel are for beetles. An older save keeps the old name in the ledger of the season that it was written in |
| Chinese truffle | A second contaminant, sold at 10% | Not in the game. The only contaminant is winter truffle |
| Good and bad years | Not mentioned | Each block has a poor, a fair or a rich year of its own. This is the game's rule and not a finding. See "The winter" |
| Flies | They show 15% of the ripe spots, on still mornings only | They dance over most blocks with a rich year, a few with a fair one and none with a poor one. On other mornings there are fewer |
| Rake | Finds 60% | Finds 40%, nearly half of it unripe |
| Grants | 10 to 25% of the setup | One card, worth $1,500 |
| Music | Tightens at harvest | One piece for spring and summer, one for autumn and winter and one for a hunt. It falls silent for a win, and never tightens |
| Who hunts for you | Mudge. Several dogs, and pigs that hunt, are left out of the first version | Mudge, a dachshund, a cavalier, a beagle or a piglet, one a run and all at $2,500, by the name that the player gives it. The owner asked for them later. See "The five companions" |
| Cultural advice | To be taken before the Bay of Plenty map | None is taken. The owner decided that no place waits for it. As a matter of taste, tunes are new and nothing sacred is used as decoration. The New Zealand maps have no Māori characters, patterns or stories. The only Māori words are place names and the names of four birds, weka, kererū, tūī and pūkeko, which the pages that they were checked against use too |
| Wild animals | None | Eight kinds of birds come by and can be photographed, and at Manjimup four more kinds, two of them no birds. The owner asked for them later. See "The photograph" |
| The land beside the orchard | None | A stand, and two places for hives, sheep or shelter trees. The owner asked for more to do in the quiet years. See "The small farm" |
| Events | Thirteen, for all maps together | Five of them, two at North Canterbury alone, and twenty-three smaller ones. Night Visitors, the Car-Park Broker and the Influencer Chef are the design's. The owner asked for more to do in the quiet years. See "The smaller events" |
| What people want | None | Small wishes, two open at a time. The owner asked for them later. See "The wishes" |
| After the win | The next map | Also three stars for each place. The owner asked for them later. See "The stars" |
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
| `soil` | [Hall and others, 2017](https://italianmycology.unibo.it/article/download/6794/6583): New Zealand's soils are mostly sour, pH 7.9 is best, and one orchard took about 90 tonnes of lime a hectare before planting. Lime can also leave trees short of iron and other trace elements, which small amounts of them generally put right. The range 7.5 to 8.3 is the game's, and so is the loss above it |
| `partners` | [The Truffle Association](https://nztruffles.org.nz/Purchasing-Trees): prices and tests of seedlings |
| `brule` | [Rural Delivery](https://www.ruraldelivery.net.nz/posts/New-Zealand-truffle-growing-industry): a sign that the fungus does well. That fruit is one or two years behind is the game's. In the first Gisborne orchard rings came in the first year and fruit in the fifth |
| `water`, `yields` | [Matarau](https://matarau.nz/whenua-uses-and-data/truffles/): little summer rain hurts the next season; nine years to 40 kg a hectare |
| `rivals`, the wrong-truffle event | [A paper in Mycorrhiza, 2023](https://par.nsf.gov/servlets/purl/10486748): looks alike, sells for much less, most likely comes from the nursery |
| `dogs` | [truffle-shop.com](https://www.truffle-shop.com/truffle-dog-truffle-pig/): it says **three years**, not the 12 to 18 months for which the design cites it |
| `ripe` | [Oregon State University](https://extension.oregonstate.edu/catalog/em-9369-oregon-native-edible-truffles), on Oregon's truffles. That raking hurts the roots is from the design |
| `spores` | [A paper in Scientific Reports, 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7064507/): how they are made, that Spain uses them widely, that growers call them truffle nests, wells or traps, and that how they work is open. In the orchard that it looked at, in the province of Teruel, beetles had fed on 23.1% of the truffles, and on a smaller share of those in the pockets |
| `cash` | [NZ Herald](https://www.nzherald.co.nz/nz/bay-of-plenty-truffle-company-encouraging-landowners-to-grow-black-diamonds/DZKSOGWYW2VSXKRAPPKHIDQHRY/): the cost. That it takes many years to pay is on Matarau, not there |
| `barren` | [RNZ](https://www.rnz.co.nz/news/country/445448/truffle-hunt-in-full-swing-with-expectations-of-supply-outstripping-demand): a third of 75 growers could produce truffles in 2017 |
| `price` | [Scoop](https://www.scoop.co.nz/stories/BU2605/S00058/400-truffieres-and-growing-nz-truffle-sector-launches-first-national-truffle-day.htm) |
| `noses` | [The 1989 study](https://pubmed.ncbi.nlm.nih.gov/2813372/), its summary only |
| The cabbage event | [Bristol University](https://www.chm.bris.ac.uk/motm/dimethylsulphide/dmsh.htm): dimethyl sulphide is in truffles and is the smell of cooked cabbage |
| The eight birds, in `src/story/visits.ts` | The Department of Conservation on the [fantail](https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/fantail-piwakawaka) and the [kererū](https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/nz-pigeon-kereru), and New Zealand Birds Online on the [weka](https://www.nzbirdsonline.org.nz/species/weka), [pūkeko](https://www.nzbirdsonline.org.nz/species/pukeko), [kingfisher](https://www.nzbirdsonline.org.nz/species/sacred-kingfisher), [paradise shelduck](https://www.nzbirdsonline.org.nz/species/paradise-shelduck), [swamp harrier](https://www.nzbirdsonline.org.nz/species/swamp-harrier) and [tūī](https://www.nzbirdsonline.org.nz/species/tui): what each eats and does. How often one comes is the game's |
| The four animals that are new at Manjimup, in `src/story/manjimup.ts` | Birds in Backyards on the [red-capped parrot](https://www.birdsinbackyards.net/species/Purpureicephalus-spurius), Western Australia’s parks service on the [western grey kangaroo](https://library.dbca.wa.gov.au/static/Journals/082168/082168-29.pdf), Nature Conservation Margaret River Region on the [quenda](https://natureconservation.org.au/naturecon/wp-content/uploads/2019/11/Quenda-Our-Ecosystem-Engineers.pdf) and Wikipedia on the [splendid fairywren](https://en.wikipedia.org/wiki/Splendid_fairywren): where each lives and what it does. The kingfisher comes there in spring and summer only (`away` in `content.ts`) |
| The six animals of Quercy, in `src/story/quercy.ts` | Wikipedia on the [jay](https://en.wikipedia.org/wiki/Eurasian_jay), the [red squirrel](https://en.wikipedia.org/wiki/Red_squirrel), the [roe deer](https://en.wikipedia.org/wiki/Roe_deer), the [robin](https://en.wikipedia.org/wiki/European_robin), the [little owl](https://en.wikipedia.org/wiki/Little_owl) and the [ocellated lizard](https://en.wikipedia.org/wiki/Ocellated_lizard): what each does. The lizard does not come in winter (`away` in `content.ts`) |
| `rope`, the whistle and the giant omelette | [The French inventory of living heritage](https://www.culture.gouv.fr/fr/Media/Medias-creation-rapide/La-culture-de-la-truffe-noire-du-Quercy-a-Lalbenque.pdf), on the truffle market of Lalbenque. What a full street does to the price of that day, and what a high offer hints at, are the game's. The village is made up |
| `grove` | The same inventory: about 300 tonnes a year in the Lot around 1900, and about 3 now. How fast an old oak tires is the game's |
| `prune` | [A forestry leaflet from the south of France](https://ofme.org/documents/Sylvi/FicheTK_CRPF-LR_Sylviculture-truffiere.pdf): an open grove, and trees that are cut to the ground |
| `gale` | [Wikipedia on the storm Klaus](https://en.wikipedia.org/wiki/Cyclone_Klaus), of January 2009. Nothing was found on what a gale does to a truffle grove, so the odds, the damage, the props and the mending are the game's |
| The beetle and the traps of Teruel, in `src/story/teruel.ts` | The [research centre of Aragon](https://citateruel.cita-aragon.es/wp-content/uploads/sites/19/2026/06/A2-FITE-2021-ColeopTE.pdf): the beetle eats truffle and nothing else, and the province grows 25 to 35% of the world's black truffle. The [Polytechnic University of Valencia](https://www.upv.es/noticias-upv/noticia-12667-contra-el-esca-es.html): the tunnels rot, and growers are advised to harvest often. Of [the trial with 40 and 80 traps a hectare](https://doi.org/10.1093/jee/toaa317) only the summary was read. The nests, that they spread, what a trap guards, clears and counts, the beetle year and all the numbers are the game's. No source was found that says beetles gather in some places of an orchard |
| `fair` | [Festivales de España](https://www.festivalesdeespana.com/festival/fitruf-feria-internacional-de-la-trufa-negra-sarrion), on the fair of Sarrión in December and its auction for the Spanish cancer association |
| The six animals of Teruel, in `src/story/teruel.ts` | Wikipedia on the [griffon vulture](https://en.wikipedia.org/wiki/Griffon_vulture), the [Granada hare](https://en.wikipedia.org/wiki/Granada_hare), the [Iberian ibex](https://en.wikipedia.org/wiki/Iberian_ibex), the [black redstart](https://en.wikipedia.org/wiki/Black_redstart), the [red-billed chough](https://en.wikipedia.org/wiki/Red-billed_chough) and [Dupont's lark](https://en.wikipedia.org/wiki/Dupont%27s_lark): what each does |
| `south` | [The government of Western Australia, 2023](https://www.wa.gov.au/government/media-statements/Cook-Labor-Government/Supporting-WA's-truffle-industry-to-unearth-market-opportunities--20230624): about 80% of the country's truffles, and 8.7 tonnes sent overseas in 2022. The months of the harvest are from [SBS News](https://www.sbs.com.au/news/article/exploring-the-truffles-dark-underbelly/wvr4ks4cy) |
| `box` | [Journal of Fungi, 2024](https://www.mdpi.com/2309-608X/10/5/354): fresh truffle normally keeps for 7 to 10 days. That a box waits for a week and loses a fifth of its weight is the game's, and so are the price of a flight and the rates |
| `rot`, the event of the soft ones | [Murdoch University, 2011](https://researchportal.murdoch.edu.au/esploro/outputs/conferencePresentation/Trouble-in-the-truffi%C3%A8re-Investigating-the/991005544615507891): how much rot was believed to take, that it is worst near the surface, and that working the soil between the rows halved it. That this ends it for good is the game's |
| `fire` | [Hort Innovation, AS19002](https://www.horticulture.com.au/information-hub/our-projects/project-reports/as19002), on orchards that were mostly apple. Nothing was found on fire in a truffle orchard, so the odds, the damage, the bill, the strip and the mending are the game's |
| The labrador's event | [A report on Australia's growers](https://spearswms.com/wealth/how-australia-created-the-worlds-biggest-truffle-producer-2/) for the 168 g, and [SBS News](https://www.sbs.com.au/news/article/exploring-the-truffles-dark-underbelly/wvr4ks4cy) for the whispers. Neither says that both were the same truffle |
| `bees` | [The Waikato Domestic Beekeepers Association](https://waikatobeekeepers.org.nz/bee-information/beekeeping-calendar): about 25 kg of honey or more is left for the winter, and a strong hive that is short of room gets ready to swarm |
| `flock` | [Saint-Géry](https://www.saint-gery.com/en/des-animaux-en-symbiose/), a truffle farm in Quercy: 400 kg on four hooves pressed the ground too hard, and 20 kg does so less |
| `lee` | [The EU CAP Network](https://eu-cap-network.ec.europa.eu/projects/practice-abstracts/ensuring-presence-trees-or-other-barriers-create-protection-against_en): trees at least three metres high shelter hives, and bees can fly even in strong wind. That shelter halves the cost of a storm is the game's |
| `salt` | [Ohiwa Black Diamonds](https://truffles-ohiwa.myshopify.com/products/pink-himalayan-truffle-salt), a grower in the eastern Bay of Plenty that sells salt with black truffle in it. For butter nothing was looked up, and the page says that it is ours |
| `jar` | [Truffledore](https://www.truffledore.com.au/product/truffle-honey), in Tasmania: honey from its own hives with black truffle. Ten jars to a batch is the game's |
| `dairy` | [NZ Herald](https://nzherald.co.nz/eatwell/food-news/over-the-moon/XCPLFZWQINS5PPBHAHTSDEMK3A): a New Zealand brie with black truffle won in Britain. The dairy says that it has closed since, so the page says "was once named" |
| The words of the hives, in `src/story/farm.ts` | [Countryfile](https://www.countryfile.com/wildlife/trees-plants/hazel): the wind carries the pollen of hazel, so nothing in the game may say that bees help the crop. A ripe frame is [closed for about 80%](https://www.dummies.com/article/home-auto-hobbies/hobby-farming/beekeeping/how-to-know-when-to-harvest-honey-from-your-beehive-188377). That every beekeeper has to register, and the places of the hives with it: [AsureQuality](https://www.asurequality.com/industries/apiculture/apiary-register) for New Zealand. In France every colony is [declared once a year, from the first one on](https://www.lyon.fr/demarche/commerces-et-entreprises/declarer-la-detention-de-ruches), by the page of the City of Lyon. In Western Australia whoever keeps honey bees is [legally required to register](https://www.dpird.wa.gov.au/businesses/beekeeping/your-responsibilities-as-a-beekeeper/) |

**Not checked:**

- The New Zealand Geographic page behind `pigs` and the pigs event refused to open. The [Truffle Association](https://nztruffles.org.nz/Dr-Ian-Hall-ONZM-Tribute-Page) confirms the first black truffles near Gisborne in 1993. For the pigs there was only a search engine's extract of that page.
- The article at Stuff that the design cites for barren orchards would not show its text, so `barren` uses RNZ.
- How fast lime works in Gisborne soil. The design could not confirm it either.

The labels of the three large events are the design's: the pigs are true, the wrong truffle is inspired, and cabbage day is a tall tale (`LABELS` in `src/game/events.ts`). Two more large ones belong to North Canterbury: the dry year is inspired, and the Truffle Weeks are true. Those of the smaller events, with a source for each that is not made up, are in the [plan](plans/side-jobs.md#sixteen-events).

## Technology

TypeScript, PixiJS 8 and React, built by Vite, as in [Fractured Alliance](https://github.com/brendankowitz/fracturedalliance-mobile). The game is a web page that can go on the home screen, and the same build goes into an app for iPhones. The rules on layers, the service worker, the sound engine and the workflows come from there too.

| Layer | Rule | Why |
|---|---|---|
| `src/game` | The simulation. No browser, no clock, no `Math.random` | The same seed and the same commands give the same run, so whole runs can be played in a test |
| `src/render` | PixiJS. Reads the state, never changes it | A picture can be wrong without spoiling a game |
| `src/app` | React panels, sound, and `Game.ts`, which joins everything | React stops at the canvas |
| `src/story` | The words of cards, events, endings and the Almanac, as plain data. Advice is in `src/app/advice.ts`, because it depends on the state | Words can change without touching a rule |
| `src/progress` | What is kept between visits | One place decides what of a save can be trusted |
| `src/offline` | The service worker | It runs apart from the page |
| `tools/models` | The art, run by hand. Its output is committed | Neither the app nor its players need Blender |

Three checks guard the first layer. ESLint refuses imports from every other layer, browser globals, `Math.random`, `Date.now` and the functions whose last digit may differ between browsers, such as `Math.sin`. `tsconfig.game.json` compiles it without the browser's types. `tests/lint/angles.test.ts` looks for inexact maths once more, `**` included. ESLint also keeps `src/render` from importing `src/app`.

### Where things are

| File | Job |
|---|---|
| `src/game/content.ts` | Prices, trees, seedlings, jobs and credit, and the table of places. What a card, a storm or a lesson is worth stands beside its rule |
| `src/game/state.ts` | Everything there is to know about a run, as plain data, and the check that a save holds one |
| `src/game/step.ts` | `apply(state, command)`, the only way the game moves on |
| `src/game/ground.ts` | What goes on under the trees |
| `src/game/money.ts` | Credit, costs, sales and the end of a year |
| `src/game/cards.ts`, `events.ts` | What the 23 Season Cards and the five large events do |
| `src/game/stories.ts` | The twenty-three smaller events: when each fits, what an answer does, and what comes of it later |
| `src/game/wishes.ts` | What people wish for: who asks, when it fits, how far it has come, and the thanks |
| `src/game/water.ts` | Water that is bought: the outlook, the offer, the pond, the tanker and the straw |
| `src/game/box.ts` | The box that truffle is flown out in: what it brings today, what waiting costs, and what has flown |
| `src/game/rope.ts` | The market behind the rope: when there is a day, what can be known before it, and what is paid |
| `src/game/disaster.ts` | What can befall an orchard once: the forecast, the preparation, the hit and the mending. The bushfire, the gale, and the beetle year |
| `src/game/beetles.ts` | The nests and the traps of Teruel: a week, what a trap shows, and which winters were clean |
| `src/game/hunt.ts`, `dog.ts` | A morning with a dog, and how a dog learns |
| `src/game/farm.ts` | The small farm beside the orchard: what it costs, what it asks and what it brings |
| `src/game/photo.ts` | The wild animals: when one comes, what it does, and what a picture of it is worth |
| `src/game/stars.ts` | The three stars: which a run has won, and which it still can |
| `src/game/replay.ts` | "What the ground knew": the poorest block, and when its trouble could have been seen |
| `src/game/saved.ts` | Whether a saved run can be gone on with |
| `src/progress/profile.ts` | What is saved, and how a save from an older version is read |
| `src/app/Game.ts` | Screens, saves, sound, and what the player is holding |
| `src/app/advice.ts` | The one line of advice above the panels |
| `src/app/works.ts` | The jobs that can be held over the blocks, and straw among them, with what each costs |
| `src/app/components/Water.tsx` | The water panel, at a place where water is bought |
| `src/app/trial` | Test games, see "Test games" |
| `src/app/pages.ts` | When each page of the Almanac turns up |
| `src/app/camera.ts`, `wild.ts` | The moments of the camera in time, and the pictures of the wild animals |
| `src/app/alive.ts`, `life.ts` | Portraits that move, see "The portraits" |
| `src/app/slips.ts`, `pull.ts` | What counts as a tap, and as a gentle pull |
| `src/render/Stage.ts` | The one canvas |
| `src/render/signs.ts` | Flies and the outline of a patch, for the orchard and the island |
| `src/render/Island.ts`, `src/app/island` | The evening on the island: its picture, and how it is played |
| `src/render/Orchard.ts`, `Morning.ts` | The two pictures it shows: the orchard, and the hunt |
| `src/render/life.ts` | What moves over the orchard by itself, see "The living orchard" |
| `src/render/art.ts`, `shelf.ts` | Which pictures are loaded, and when they go again |

## A season

There is no clock outside the hunt. The state has a `phase`, each command is only heard in its own phase, and anything else is ignored.

1. **Open.** The season gets 5 labour, more or less by a Season Card, and its weather. In winter it also gets a market price. If there is fruit, there may be flies, and Ferris swears by a block. An event may come first.
2. **Work.** The player spends labour and money. Winter adds the hunts, a labour each, and the basket. See "The winter".
3. **End.** The weather acts on the ground. Upkeep, interest, biscuits, pumping and storm repairs go out, hay money comes in, and the farm settles what nobody answered. Then comes whatever is still owed from a smaller event.
4. **Evening.** The weather is told, and two Season Cards are dealt. The last six dealt do not come again, unless too few others fit. Taking one opens the next season.

Winter's weather shows at once, because it decides whether there are flies. In the other seasons it shows in the evening. The card "An old forecaster" settles next summer's weather, and the panel says what it will be until that summer is over.

After winter's card the year is closed. Below zero it is a strike, and an A or a B drops to C. A second strike in a row drops it to D and brings the Lifeline, and after that has been used it ends the run. In year 10 no Lifeline is offered, because the run ends there anyway. A year in profit lifts a C or a D by one step, and two in a row lift a B to an A.

The run is won when the best winter so far is 20 kg or more, the loan is nil and Ferris has been paid back. The player may then stay until year 10.

## What is hidden, and what is shown

A block holds the truth: `ph`, `water`, `roots`, `rival` (winter truffle), `mating`, `hurt` and more. Beside it is `known`, which holds what was measured and in which season. **The panels and the picture show `known`, never the truth.** Rings, flies and what a hunt brought home are the only signs that come straight from the ground, until the replay at the end of a run. A reading does not follow the ground, so an old one can be wrong. After more than seven seasons the panel adds when the pH and black truffle readings were taken.

**Lime counts before the next test.** Whoever limes a block knows it, so `known.ph.added` holds what was put on since the test: 0.6 for a dressing, 0.3 for a top-up, and 0 again after a test. `expectedPh` in `ground.ts` adds that to the reading, takes off what rain has washed out since, and rounds to the worse side of a limit, as a test does. Cards, labels, the picture and the advisers all use it. The card says "about 7.6" and "limed since the test", and the block says "~7.6". Without lime the reading stands as it was. The card "Oyster shells" sweetens the ground a little too, and the estimate leaves that out.

| Clue | What the player gets |
|---|---|
| Soil test, $25 a block | pH to one decimal, and water. The pH is rounded, but never to the better side of a limit: 7.49 reads 7.4, and 8.31 reads 8.4 (`readPh`) |
| Root test, $90 a block | A range for black truffle and one for winter truffle, and the mating balance. The black truffle range is at most 18 points wide, or 10 the second time. It is shifted a little, but always holds the truth of that day. Winter truffle that is not there is reported as none |
| Bare ring | In spring or summer, on a block that is doing well, from three years old for hazel and four for oak, later if the run's fruit is late. A block that qualifies has a 75% chance each time |
| Flies | In winter, on blocks with more than 50 g of ripe truffle. Over a rich year on 90% of still mornings and 70% of others, over a fair one on 15% and 10%, and never over a poor one. No flies is no proof: about half of the blocks without them have a fair year or a rich one |
| The last hunt | What it brought home, in which year, and whether it was raked (`block.last`). It goes when the trees are cleared, or as spring opens if they were searched this winter. Until then the wishes still count it, and the card says it where new trees stand by now |
| Ferris | The best block 35% of the time, and otherwise any block |

Two things are decided by the seed, and not told beforehand. In 38% of runs the fruit comes a year or two late, and half of the runs have a storm that costs $5,000.

**What a block bears** is the crop for its trees' age × pH × roots × mating balance, less what rakes and pigs have done, less a dry summer, less what winter truffle has taken. `bearsOf` in `ground.ts` is that sum, for a full-grown block at most 7.5 kg. `cropOf` is the same times the block's year: 0.3 for a poor one, 0.9 for a fair one and 2.5 for a rich one.

### Lime

| pH | Share of the crop |
|---|---|
| Below 7.0 | 20% |
| 7.0 to 7.4 | 60% |
| 7.5 to 8.3 | All of it |
| Above 8.3 | 70% |

A dressing before planting adds 0.6, a top-up 0.3, and rain takes 0.013 a season away again. Below 7.5 the roots shrink back as well. Above 8.3 they do not, so that loss ends as soon as the pH has come down.

The shares below 8.3 and what lime adds are the design's. The rest is the game's own, without a source: how fast rain takes the lime away, that roots shrink in sour ground, and the loss above 8.3, which is there so that lime can be overdone. The source for the Almanac gives no figure for that loss.

While lime is held, each block that kind may go on shows how many of its dressings are left: a filled dot can still be had, a ring cannot. A season takes lime once, so late in the year there may be fewer than two left. Blocks limed this season lie dusted until the season ends. The line on a block's card is drawn from `known` and `expectedPh`, never from the true pH, and on low screens with large text it is only read out, not drawn.

### What the replay tells

The ground keeps notes as things go wrong. At the end of a run, `replay.ts` takes the planted block that would bear least in an ordinary year, finds its weakest factor, and marks the first season in which it could have been noticed. What a block gave would not do, because it depends on how often somebody looked there. If nothing was ever dug up although there was truffle, it shows the block that had most to find.

- **Sour ground** answers only for what is still wrong: the pH now, and the roots there would be without it. For that a block keeps `unsoured`, the roots it would have if the ground had never been sour.
- **Too much lime** counts for the whole run, because rain may have mended it by the end. The value of a block's `limed` note is the kilograms it has cost.

## The winter

**A hunt costs 1 labour and searches one block**, which the player picks. A block can be searched once a winter (`state.hunted`). With five labour and twenty blocks nobody can look everywhere, so the question is where to go.

**Each block has a year of its own**, drawn anew every winter: poor for 40%, fair for 35% and rich for 25% (`yieldOf` and `YIELDS` in `ground.ts`). It follows from the seed, the year and the block, so it is not in the save, and nothing that the player does changes it. **This is the game's rule and not a finding.** It is there so that flies are worth looking for and a choice of blocks is worth having. The Almanac says so on "Forty kilograms".

**The basket.** What each hunt brings goes into one basket (`state.crop`), and that is sold once. After that nobody goes out again until next winter. End season sells what is left in it, and asks first. It also asks when there is truffle in the ground and labour for another hunt.

**What there is, and what to do with it** (`Basket.tsx`, and its words in `src/story/basket.ts`). As long as the basket holds something, a button over the land shows a truffle and the weight, on every tab and while blocks are picked. Where truffle is flown out, it shows the box. A tap opens the sheet of the sale, where the basket can be sold, have its small ones made into something, or be kept. "Keep it" leads back to the same tab. Where nothing in it is ripe black truffle, the button says so and not "0 kg". It grows for a moment when a hunt has added something, but not with less movement. Nothing of it is in the save.

- **On a small screen,** up to 740 high or under 360 wide, the row under the header has room for two. The basket then stands in the place of the wishes, which come back after the sale. Until then a link in the Kennel opens them, as some are met by hunting: what has to go is only what something else opens. An animal that would stand in this row has a line in the dock for as long as there is a basket, as it does where the land has no room for it.
- **On its side** the dock covers that row, so the basket stands in the middle of the header.
- **With large text,** on a screen up to 600 high or on its side, the panel scrolls a little sooner, or the advice would lie over the basket.

**Marks.** A searched block turns dark, with a tick and the kilos that it gave, and its flies are gone. Its card says "Searched this winter: 2.1 kg. Again next winter." and in later years "Last searched in year 7: 2.1 kg." The game never calls a block empty: a hunt that brings nothing gave "no black truffle", because the dog may have missed it, and next year is another year.

**Who looks** can change from block to block. A hired dog costs $150 each time.

## The hunt

`src/game/hunt.ts` runs 30 steps a second. `Game.ts` counts the time and hands it the finger's place. The field is four rows of three trees with one to four truffles, more of them where the block bears more, and none where nothing lies there.

- **Scent drifts with the wind**, far downwind and hardly at all upwind.
- **The dog says it with its body.** It slows down where it smells something, and its tail beats faster. A better dog notices from further off. When it is close for a third of a second, it sits.
- **Praise it** before it digs by itself, which Mudge does after about ten seconds and the hired dog after nine. The other companions wait between six and twelve.
- **Lift slowly.** Pulling faster than the skin can bear costs a grade each time, and so does a dog that has dug by itself. A piglet that has costs two.
- **The morning lasts 40 seconds of walking** with Mudge or a hired dog, 37 with the dachshund, the beagle or the piglet, and 33 with the cavalier. Standing still costs nothing.

One morning stands for one block. The share of truffles found sets how much of its fruit comes in, and the grades set the price. The basket's price is the mean of its mornings, by weight. Left to it, a dog finds 92% of its usual share, at 95% of the price. A perfect morning brings 108% and 112%. A rake needs no morning: it finds 40%, nearly half of it unripe, and tears the roots of the block.

"Patient animals" in the settings stops the dog from digging, and adds a button that lifts the truffle. The hunt can also be left to the dog.

A lesson is the same hunt with one to three targets.

### Touch and keys

- **A second tap that comes too soon does nothing.** For half a second after a sheet closes or changes, no press gets through, or the second of two quick taps would press what lay under it. Leading the dog and lifting are exempt. A press on the land also belongs to the land alone: the panel may have grown under the finger by the time it is lifted, and what lies there then gets no click (`src/app/slips.ts`).
- **A busy phone does not spoil a gentle pull.** Moves that arrive all at once are counted with the time they took (`src/app/pull.ts`).
- **Two fingers zoom the page.**
- **The arrow keys lead the dog**, and a truffle can be lifted by keys too.

### The five companions

A run has one companion. Mudge is the measure, and `NATURE` in `src/game/dog.ts` says how each of the others differs. All these numbers are invented for the game. They are not facts about breeds.

| | Mudge | Dachshund | Cavalier | Beagle | Piglet |
|---|---|---|---|---|---|
| Nose, of 5 | 3 | 3 | 2 | 4 | 5 |
| Drive, of 5 | 4 | 2 | 3 | 4 | 3 |
| Stamina, of 5 | 5 | 4 | 3 | 4 | 4 |
| Steadiness, of 5 | 4 | 2 | 5 | 2 | 1 |
| Digs by itself after | 10 s | 7 s | 12 s | 7 s | 6 s |
| Trust on the first day | 3 | 4 | 5 | 4 | 3 |
| Trust from a season's play | 1.2 | 1.2 | 1.8 | 1.2 | 1.2 |
| Most trust, of 10 | 10 | 8 | 9 | 8 | 7 |
| What a lesson is worth | 1 | 1.2 | 1 | 0.85 | 1.25 |

- **The beagle** leans towards what it smells instead of going straight where it is led.
- **The piglet** eats 3% of what it finds.
- **Nose** adds or takes 2 points of the share found for each step from Mudge's.
- **Fully trained**, none finds more than Mudge. The others are ahead only while they learn.
- **The card "A day at the river"** wins trust, so it is dealt only while there is some left to win.

**Its name is the player's.** Each has one to start with: Mudge, Waldi the dachshund, Duchess the cavalier, Waffles the beagle, and Piglet. A tap on the name in the Kennel, or on Rename before one comes home, changes it for nothing and as often as anybody likes.

- **`dog.name` says which of the five it is, and `dog.called` what it answers to.** Everything that follows a rule goes by the first, and every sentence by the second. What it is stands beside its name where one is chosen.
- **`nameFor` tidies a name** wherever one comes in: from the field, from a command and from a save. It keeps ten letters of any script, and pictures. It takes out what nobody sees or what turns the line round. The signs that join letters or pictures stay only where they do that. Spaces at the ends go, and several in a row become one. Where nothing is left it is the name to start with. The field counts ten in the same way, and leaves a letter alone that is still being put together from several keys. A run whose name it would change is not a sound save.
- **It goes along** to the next orchard with its owner.

A save or a next orchard that has a companion but does not say which has Mudge. An open run that names an unknown companion is dropped, like any run that fails its checks.

## The photograph

Now and then a wild animal sits on the grass behind the blocks. Whoever taps it can take the camera, and has one picture. It costs no labour, and whoever leaves it alone loses nothing. Which kinds live at a place is `wild` in `PLACES`: six at each, the paradise shelduck not in the Bay of Plenty, the weka only there, and the swamp harrier only in North Canterbury.

**When one comes** is settled as a season opens (`visits` in `src/game/photo.ts`), and it is gone with the season. It never comes in a season with an event or with honey to take, nor two seasons running. Otherwise one comes 45% of the time, and up to year 4 for certain after three empty seasons without an event. While there are both, it is a kind without a picture in this run 80% of the time. This has a chance of its own, from the seed and the season, and not from `roll(state)`. So nothing else in a run changes with it.

**A visit is eight moments**, which follow from its seed. In each the animal is whole in the frame or half out of it (whole 70% of the time), and it looks up at you 30% of the time. Then it faces you and has stopped what it did. In the other moments it faces you 30% and is busy 45% of the time. No two in a row are alike.

- **A step nearer** can be taken once, and lasts. While the animal looks up, it drives it away.
- **The paper pays $40** for each of four things in the picture: whole, facing you, busy, and close. For a kind that has a picture in this run already, it pays only for what is better. The stand then sells postcards of it, for $5 where the paper pays $40.
- **The rules know no time.** The app sends one command, `photo`, with the moment of the step and that of the picture. What is in the picture and what it pays is worked out from the seed.
- **In the app** a moment lasts 1.8 seconds, and a tap in the first third of a second still counts for the one before. Only a step nearer that would have scared the animal in that one counts for the one that is seen. With "One moment at a time" nothing runs, and each moment stands in words. Whoever has "Patient animals" on, or asks for less movement, begins that way. Whoever asks for less movement while the camera is open has it held at once, and can let it run again in stills.

**The best picture of each kind** is kept in the Almanac, over all runs and places. It is not a picture but what it takes to draw it again: the seed, the moment, and whether it was close. So a change to the numbers in `PHOTO`, or to the order in which `momentsOf` draws them, changes the pictures that people have, and they no longer fit the marks that are kept with them. It also keeps the place where it was taken, so a kererū from the Bay of Plenty still has the Bay behind it when the Almanac is opened at Gisborne.

**The pictures.** Each kind has five, `wild-<kind>-<pose>.webp`: `face`, `face-doing`, `away`, `away-doing` and `wary`. Close, and half out of the frame, are made of the same five. Behind them lies `wild-back-<place>`. The fantail, the kererū and the tūī sit on a branch, and on the land `wild-post` holds it up. They are fetched when an animal comes and not before, and it shows itself only once all five of its kind are there. Without a net, and without them on the phone, nobody comes to be seen that season. Where the screen has no room for an animal between the header and the jobs, a line above the jobs says that it has come by, and opens the same card. After that card, whoever plays by keys is back on the animal or on that line. How they are kept is under "Without a net".

What it brings is under "Balance".

### How they move

With the moments running, the animal moves from one to the next, and on the land it stirs every few seconds. `src/app/moving.ts` says what is to be seen when, and `Moving.tsx` draws it. Nothing of this is in the rules: `GameState`, the numbers and what a picture pays are as they were.

- **Each kind has three files**: a strip of small frames (`moving-<kind>-strip.webp`), a list of where each lies in it and where it goes (the same name with `.json`), and the ground under the animal. A frame is the still with patches laid over it, so nothing jumps.
- **What is seen follows from the camera's clock alone**: the moment before, the moment now, and the seconds since it came. So the picture and its marks cannot part. First comes the way from the last pose to the new one, in about half a second at most. Then the pose rests, with a small movement now and then. None begins that would not be over before the next moment.
- **The camera swings** in 0.55 seconds when the animal goes half out of the frame or comes back, and steps nearer in 0.6. Two such moments in a row are at the same edge, in the stills too, or the camera would swing right across the animal.
- **A late tap** still counts for the moment before, as said above. Then the print shows the pose of that moment, and otherwise the very frame that was seen.
- **The stills are shown** to whoever asks for less movement, and for a kind whose strip is not there or has not come yet. A strip that arrives during a visit to the camera waits for the next one. With "One moment at a time" the moments stand still, and the animal with them.
- **Only the strip of the last animal is held**, as one takes 5 to 16 MB unpacked. The harrier's is the largest, as it flies.

It hardly changes what people are paid, as far as a simple model of players can say. That is not people, and it is not kept as a test. An ordinary thumb gets the same marks within about one in a hundred. A very quick one, 0.3 seconds after the change, gets more than with the stills: most of its taps used to count for the moment before, and now it has to see the movement first.

## The small farm

Beside the orchard, outside the fence in front, is a stand with room for two more things. There are three to choose from, each to be had once, so one is always left out. The rules are in `src/game/farm.ts`, the numbers in `FARM`, and the words in `src/story/farm.ts`. Nothing here is needed to win, none of it costs labour, and no animal is ever lost or hurt.

| | Price | What it does | What it asks |
|---|---|---|---|
| The stand | None, it is there from the first day | Sells honey, postcards of pictures, and what the kitchen makes | In autumn: sell the honey now for $8 a jar, or keep up to 25 jars for the winter? |
| Hives | $300 with two boxes, $40 for a third | Seven jars a box from five ripe frames, in a fair summer. A dry one leaves 70% of that and a wet one 60% | In 7 strong springs of 10: more room, or let them be? In summer: the honey harvest |
| Sheep | $300 | Up to ten blocks count as weeded for the year, and up to three in North Canterbury, where dry country has less grass (`graze` in `PLACES`). Each loses 2.5 points of its roots | In spring: which blocks? |
| Shelter trees | $1,000 | After eight seasons a storm costs half, and hives bring a quarter more | Nothing |

- **Things can be put there** from the spring of year 1 on. What stands there can be changed in spring only, and not in the season it came. Half the price of hives and sheep comes back, and nothing for shelter trees.
- **A crowded hive that is let be** loses half its bees in one spring of two, and brings half the honey that summer. More room costs $40. The third box stays, and after that the room is for one summer.
- **The honey harvest** has eight frames, of which four, five or six are ripe. An open one counts half. Whoever leaves fewer than three has half the honey next year. Whoever takes none has no honey this year. Both are asked about once more. No clock runs. The rules know which frames are ripe, and the command `honey` says which were taken. How many jars they fill is worked out as the summer ends, by its weather.
- **Honey in winter** goes along with truffle: one jar for every two kilos found that winter sells for $12, and each of the others for $5. It is sold as the winter ends. So the question in autumn is how much truffle will come.
- **No question holds a season up.** One that nobody answers is settled as the season ends: nothing is built for the bees, three ripe frames are taken, the stand sells at four fifths of the price, and the sheep graze the first blocks with trees that nobody has weeded this year. Where all are weeded they graze none, as they would only tread on the roots.
- **The evening says what a storm cost.** The words in `TALES` name no sum. `Sheets.tsx` adds the one that was booked, and with grown shelter trees it says that it would have been twice as much (`MENDING`).
- **The sheep are no work of the player's.** What they graze does not count for the star Small in the Bay. It counts as weeded all the same: at Quercy an old oak tires no further in that year, and a block that the gale hits bears again after one winter. So the words for such a block say "weeded", and not "pruned".
- **Chance is asked only for what is there.** A run with both places empty and no pictures is the same, roll for roll, as one before there was a farm.
- **Two Season Cards stay away.** "Somebody's sheep" is not dealt to whoever has sheep, nor "Honey at the gate" to whoever has hives. In North Canterbury the sheep come all the same, among one's own.
- **In the app** a question stands in the place of the advice, unless the player is overdrawn. Put off, it waits in the Farm tab for the rest of the season. A tap on the stand opens its card, and so does one on a place from the spring of year 1 on. Where they stand in front of a block, they take the tap only near its edge (`besideAt` in `layout.ts`). While blocks are chosen or looked at they are faint, and the ticks are drawn over them. On a screen up to 700 points high the Farm tab has no tile for it as long as the whole stand is on the screen, takes a finger over 44 points (`standFree`), and is not left out because the grass is up (`farmTaps`).
- **On the land** (`Beside.ts`, `flock.ts`) two sheep walk about by the time alone, and bees fly, few of them in winter. With less movement they stand still and no bees are drawn. An empty place has two pegs and a string.

What it is worth is under "Balance".

### The kitchen

As the winter's basket is sold, 300 g of the small and torn truffles in it can go to the kitchen instead. The rules are in `src/game/kitchen.ts`, the numbers in `KITCHEN`, and the words in `src/story/kitchen.ts`. It takes no labour, asks nothing in any other season, and nobody needs it.

| | Pays | When | Takes besides |
|---|---|---|---|
| Butter and salt | $150 | As the spring after ends | Nothing |
| Truffle honey | $240 | As the spring after ends | Ten jars from the shelf |
| Cheese | $160 | As the autumn after ends | Nothing |

- **How much is small or torn** is counted morning by morning (`small` in `Crop`): the share of what was lifted that came out as second grade or in pieces, and half of what a rake brings up. Where nobody has counted, on a morning left to the dog or one on which nothing was lifted, it is one in eight. That and the half are our figures.
- **The sum on the sheet is what the sale loses**, to the dollar: `givesUp` is the difference between two sales, with the promise, the co-op's tenth, the freight and the fine in both. The small ones were the worst of the basket, so the rest of it is of better quality. It is never worth less than nothing.
- **The restaurants come first.** Of what is promised to them the kitchen takes nothing.
- **There is one batch at a time.** It is sold before the next winter. Whoever has won and goes is paid for it at once. If the bank sells the land, it goes with the land. In the last winter there is no kitchen, as nobody would be there in spring.
- **A Lifeline takes nothing** of what the kitchen brings, and thieves and rot take a share of the sale only.
- **Manjimup has none.** What does not fly is sold there by itself after the last morning, before anybody could be asked, and at home it brings half, so there would be little to choose. If it is ever wanted, the way is to count `small` in the box.
- **A tile is only a choice.** Nothing happens until "Sell the rest". What is chosen is kept by the sheet, not in the state.

**The fence** round the blocks stands 0.063 of a block outside them behind and 0.206 in front (`FENCE` in `layout.ts`, and `land.py`). The rails have height and are seen from above, so those in front hide the grass behind them. With these distances as much bare grass is seen before the rails on all four sides.

## The smaller events

Sixteen small stories, each with two or three answers, three more that come at Manjimup alone, two at Quercy alone, and two at Teruel alone. The rules are in `src/game/stories.ts`, the numbers in `STORY`, and the words in `src/story/stories.ts`, those of Manjimup, Quercy and Teruel in `manjimup.ts`, `quercy.ts` and `teruel.ts` beside it. What each asks, does and brings back is in the [plan](plans/side-jobs.md#sixteen-events), with its label and its source.

- **How often.** Each comes once in a run at most, and none in the season after another event. When one fits, it comes three times in ten, and for certain after three seasons without any. The three large events keep their own rules, and count as events here. The three of Manjimup come as soon as they fit, and before Cabbage Day, as the scales have only three winters. An event of the season before can still take the last of them: 4% of the careful growers never see the scales. About ten smaller ones come in a run.
- **What an answer brings later** waits in `state.later` as the event, the answer and the season, and with Ferris and Gaston the block. It is told in the evening on which it comes. Only a wet winter without drains, and soft truffles that are only sorted, come back more than once.
- **None asks for more than one labour**, and all but three have an answer that costs nothing. Those three are the guests, the wet winter and the soft ones.
- **A right guess brings no reputation**, unlike after the three large events. With ten more of them it was the largest help of all.
- **The takings of a winter** are kept until the next one ends (`takings`). Night visitors and the wet winter take a share of them.
- **No animal is drunk, ill or hurt in one, not even as a joke.**
- **Neither kindness nor the quick dollar is the right answer.** `tests/balance/stories.test.ts` holds that.

## The wishes

Fifteen small things that somebody would like. The rules are in `src/game/wishes.ts`, the numbers in `WISH`, and the words in `src/story/wishes.ts`. Who asks for what, and what it brings, is in the [plan](plans/side-jobs.md#wishes).

- **Two at the start, two at the most.** Each spring brings one if there is room. Each comes once in a run, and the two are of different people where that can be.
- **None has an end date, and none fails.** One that cannot be done any more makes way for another as the next season opens. That brings no word and costs nothing. It is not asked for again in that run (`gone`).
- **Asked for only where it can be done,** and not when the orchard shows that it is done already. Ms Okafor asks for a year without a new loan only while there is a loan, but whoever then pays all of it back gets her thanks too. Honey needs hives, a truffle needs a first winter with fruit, and play needs a companion. Wishes for truffle also make way where no trees, or too few, can bear by the last winter. That goes by the first crop there can be (`canBear`): hazel at 4 years, oak at 6. Only their age is looked at, as the sheet must not tell what is hidden.
- **North Canterbury differs in two.** A year without a new loan always brings reputation there, as the outlook for the summer is told to everybody. And Mags asks for a test after lime only once some has been put on, as nobody has to lime there.
- **Counted from what the run holds,** such as the tests of this year and the hunts of this winter, also on a block that was cleared after them. What Gaston ate is no hunt. Only what leaves no trace is counted in the wish itself (`count`): a picture, a fine truffle, the lime of a season, and the seasons of work and of play. A test after lime is counted there too, as only the player's own counts, and not one that Dr Pip gives as thanks.
- **They go by what the player can know.** A test changes everything hidden, and the same wishes come.
- **Their chance is their own.** It comes from the seed and the season, so a run goes as it would without them. The one exception is Ms Okafor's forecast, which rolls next summer's weather when she tells it.
- **The thanks come in the evening,** once the bills are paid. "Done" on the sheet is said of what the season's end will bring thanks for, as things are (`isMet`). Tested roots and two kinds of trees can still be undone by clearing, so there it says "Done, as long as those trees stay" (`isSure`). What only a whole year can settle is never called done.
- **With a reputation of 10** nothing can go up, so the sheet promises a good word instead (`bringsOf`).
- **Mags's loose pages** stand in her notebook while the orchard is open. They are a matter of that run, and are not kept in the Almanac.
- **Nothing calls out.** The tag on the land says how far the nearest one has come. It has no mark and no sound, and makes room for an animal that comes by.

## The stars

Each place has three small aims beside its goal, for whoever wants more than the win. They change nothing in a run (`src/game/stars.ts`, and the numbers in `PLACES`).

| Star | Gisborne | The Bay of Plenty | North Canterbury | Manjimup |
|---|---|---|---|---|
| Early | Won by the end of year 8 | Won by the end of year 7 | Won by the end of year 8 | Won by the end of year 8 |
| Full | 50 kg of black truffle in one winter | 35 kg | 60 kg | 55 kg flown in one winter |
| Small | Won with no more than 10 blocks planted by then | Won with no more than 5 blocks worked on by then | Won with no more than 12 blocks planted by then | Won with no more than 5 blocks worked on by then |

- **What counts for Small.** At Gisborne and in North Canterbury each block that was ever planted, cleared since or not. In the Bay and at Manjimup each that was limed, weeded, given spores or cleared. Tests and hunts do not count.
- **Full does not need a win.** The other two are settled in the moment of the win, and what is planted later takes nothing away.
- **They are asked for after every command**, and one that is won stays, whatever becomes of the run. No run has to bring all three.
- **Where they show.** The ledger always has the list, and how this run stands. The card on the title and the end of a run show them once the place has been won.

## The living orchard

The sun, clouds, gusts and the companion on a walk are decoration. They have a clock and chances of their own, and are never in the state or in a save. **They must not tell anything that is hidden**, or players would read signs into them.

| File in `src/render` | What it decides |
|---|---|
| `day.ts` | Where the sun stands. A season is one day: it rises as the season opens, and sinks as the labour is used up. It goes from right to left, as it does in New Zealand |
| `air.ts` | Clouds, gusts, the petals, leaves or snow in them, and a butterfly. All follow from a seed and the time. Only winter looks at the weather, which is no secret then, and a storm while its rain is drawn. A cloud hangs over our land, in front of the hills and the poplars, and always has its shadow right below it. Where there is no room for one between the header and the orchard, there is neither cloud nor shadow, and under "Look below" there are none |
| `stroll.ts` | Where the companion walks. It is never given the orchard. It comes from the shed, goes down the lanes to the gate in front, out to a place before the fence, now and then round the corner to the strip behind it, and home the same way. The gate opens for it and shuts behind it, and it never goes through the fence. It never sits among the trees, because in a hunt that means a truffle |
| `show.ts` | The orchard behind the title before there is a run. It grows up in 13 parts of 7 seconds and begins again. It shows no lime, water or rings, so it gives no advice |
| `life.ts` | Puts these together, and has the one still picture for when nothing may move |
| `rain.ts` | Where each drop of rain falls, and what it hits. See "Rain" |
| `Heavens.ts`, `Passing.ts` | Draw it: the sky and hills behind the land, and what passes over it. The rays of the sun turn clockwise, once in eight minutes |

- **The trees grow a little every spring**, between the pictures of their four sizes (`growthOf` in `framed.ts`). A new tree is drawn at 76% of its picture and is full-grown at ten years. The old trees of the Bay of Plenty begin at 88% and grow 1.2% a year. Each block is up to 4% smaller than that, by its place on the board. So growth goes by age and place alone, and tells nothing of what is under a tree. No picture is drawn larger than it was made.
- **It never takes a tap**, and the companion stays away while blocks are being picked, while the player looks below, and during a hunt.
- **With less movement**, asked for in the settings or by the phone, nothing moves, and the same state always gives the same picture.
- **To spare the battery** the orchard is drawn about 30 times a second at most. Only a hunt gets more. A hidden page stops.

### Rain

Unlike the sun and the clouds, rain shows the weather of the run: in winter, and on the evening of any other season, when it is told. `Orchard.ts` draws it before and behind the land.

- **There are two kinds**, to be told apart at a glance: light rain for "wet", and a storm. How many drops, how far they lean, and how long, fast, thick and strong they are stands in `KINDS` in `rain.ts`.
- **A drop comes down on the grass, on a tree or a roof, or on an upper edge of the page**, with a small splash. The cut side of the land stays dry, and so does an edge close below another one.
- **It falls the way that the wind of the visit blows**, as clouds and gusts do: `windOf` in `air.ts`. While a storm is drawn, the trees stand bent the same way, more gusts come, and a drop that sets out in a gust leans further. When its rain is not drawn, nothing tells of a storm.
- **Rain aimed above the land is far away.** It is drawn behind the land and leaves no splash.
- **The app measures the page, and the canvas gets only numbers.** `useSurfaces.ts` finds the header, buttons, panels and sheets, and hands over where each lies and how round its corners are. It measures when something comes, goes, changes its size, scrolls or ends a slide, and not for every picture. A new kind of panel gets splashes once it is in `SURFACES` there.
- **Where a drop ends is worked out once for each fall**, and again when the page or the land changes, and once a second as the trees grow.
- **With less movement** the lines stand still and nothing splashes. Under "Look below" there is no rain.

The outlines of the shed, the tank, the caravan and the trees at the back are in `rain.ts`, read off the picture of the land by hand. The trees at the back differ from place to place. The trees in the blocks need none, as theirs follow from the size of their pictures. They lean with the tree: a drop asks, as it sets out, how each will stand when it lands.

### The portraits

The animals in the Kennel, the box by the road and "Who goes looking?" move a little, and so do the people who give advice. `alive.ts` shows the poses, and `life.ts` says which comes next and for how long. This is decoration too, with its own chances.

- **The animal that is looked at** blinks, wags or tilts its head, and wags when it is picked. Those beside it only blink, one at a time. Ears move only with the head.
- **People** talk while their line is new. After that they blink and glance, and smile now and then if the news is good.
- **Most poses are small patches** in a strip, such as `idle-beagle`. A patch is laid over the picture at rest once, and the result is kept as a picture of the same size. The page only changes which one is seen, so nothing jumps.
- **Poses are made one at a time**, and only while nobody touches the page. An animal's are let go of when nobody shows them any more.
- **They rest** with less movement, on a hidden page and out of sight. If a strip does not arrive, the picture stays as it is.

### Memory

A phone has to hold every picture unpacked, which takes far more room than its file. So only what is needed stays:

- **The land, trees, tiles and the farm** are loaded before the title, and stay. The farm's 20 pictures take 0.6 MB.
- **The sky and the walking companion** are on a shelf (`shelf.ts`). It keeps the old sky until the next one has replaced it, and asks again after five seconds when a picture did not arrive.
- **The land of the Bay of Plenty as it was found** is on a shelf of its own, one season at a time, and goes once most blocks have been worked on. All four seasons would take 12 MB. The land of Manjimup with its strip mown is there in the same way, in spring and summer, while there is a strip.
- **The hunt's field and one animal's sheets** come with the first hunt of a winter or a lesson. All six animals would take 253 MB, so another animal frees the one before it.
- **They stay between the hunts of one winter**, so that the next one starts at once. They go as soon as no hunt is left, because there is no labour, no block or nothing to dig, or the basket is sold. The title and a hidden page let go of them too (`#keepsHunt` in `Game.ts`). After a lesson they go too, unless there is a hunt to be had. So the next season's sky never comes on top of them.

Unpacked pictures on the canvas, measured in Chromium before there was a farm, so 0.6 MB is to be added to each. A MB is 1,048,576 bytes here:

| When | MB |
|---|---|
| In the orchard | 42 |
| Behind the title | 50, and up to 63 for a moment while its seasons turn |
| In a hunt | 82 |
| In the orchard, with hunts still to come | 87 |
| In the evening, with the next season's sky | 53 |

The portraits are not in this table, because the page holds them and not the canvas. With the choice of a companion open there are 11 more pictures, which is about 7 MB. That is worked out from their size, not measured.

**Not measured on a real iPhone:** how smoothly the orchard moves, how warm the phone gets, and how much memory any of this takes there.

### The whole screen of an iPhone

A game opened from the home screen of an iPhone can be laid out one status bar too short. `--screen` in `app.css` asks for the full height there. No test here can show that this works, but on a real iPhone, opened from the home screen, the game does fill the screen.

From iOS 26 on, an iPhone seems to lay a blur over the top of a game opened from the home screen, reaching some way below the status bar. This goes by bug reports and was not seen on a phone here. A page that lies behind the status bar cannot take it away, so `--blur` in `app.css` moves the header and the sheets down by two fifths of the status bar's height, clear of most of it. In a browser tab it is 0.

## Saves

Everything is in one entry of `localStorage`, `trufflewick.profile.1`: one open run for each place, the Almanac, the player's note, the settings, and what goes along to the next orchard. It is written after every command and when the game is put away.

- **A hunt is not saved halfway.** It starts again with the same truffles, because its seed comes from the run and the season. A lesson that is cut short has cost nothing.
- **Every field of a run is checked** when it is read (`isState`). TypeScript refuses a new field in the state that has no check. `src/game/saved.ts` then checks that the fields agree with each other, such as a market that has a crop to sell, and that labour and schooling are numbers that play can lead to. A run that fails is dropped, and the Almanac, the note and the settings stay.
- **An orchard that has ended** stays in the save until the player closes its gate.
- **When the browser will not store anything**, the game goes on and says that nothing is saved.

- **The next orchard** gets a tenth of the cash (at most $12,000), up to 2 reputation, and the companion, if there was one, half trained. Almanac pages stay for good.

### The hunt of a day

`src/game/daily.ts` makes three fields from the date, and an app on another phone makes the same three. It takes the day as a number: whoever has a clock reads the date and hands it in.

- **`DAILY.kind` goes into the seed.** It has to go up whenever the same seed gives another hunt. One day is pinned in `daily.test.ts`, number by number, and that test fails when `hunt.ts` changes what lies where or how the dog walks. Raise the number first, and take the figures anew after that.
- **The share goes by weight and grade,** against what all of it would have fetched if every skin had stayed whole. It is 100 only for all of it.
- **What is kept** is the last day only: its number, the kind of hunt, and for each field that is done the grades, the weight and the worth. No place of a truffle is in it.
- **A day begun with another kind of hunt** begins again after an update, as its other fields are no longer there. One that is done stays.

The screens are in `Daily.tsx`, and `Game.morning` holds the day while it is being hunted.

- **The day is the date on the phone.** `today()` in `src/app/daily.ts` takes year, month and day as the phone shows them, never by UTC. A day that is begun before midnight is finished as that day. Whoever has not set out by then gets the card of the new day first.
- **An orchard is not open meanwhile.** `game.state` is null, so no command can reach a run. The tests compare the saved run before and after, letter by letter.
- **It is there once a truffle has ever been found,** which is when the sign on the title is painted. Before that nothing says that it is missing.
- **It waits for a place that is on its way.** Once that one is here the pictures of the place before are freed, and a field would stand on them.
- **One try counts.** A field counts when it is done. One that was left in the middle begins again, as a hunt is never saved halfway. So somebody could leave a poor field and walk it again. That is let be: there is no table to climb.
- **The text to show somebody** is made and handed over only at a tap. Where there is no sheet for sharing it is copied, and where that fails too it is there to be read. It holds the date, the kind of hunt, the marks and the share, and nothing about the player or their orchard. The sheet of a real phone has not been tried.

Three simple players hunted the first 1,000 days, in `tests/balance/daily.ts`:

| Player | Rows apart | Finds, of 15 | Its share, middle day | One day in twenty below, one above | Leading |
|---|---|---|---|---|---|
| Walks to and fro and looks at nothing | 16 | 13.0 | 88% | 66%, 100% | 107 s |
| | 24 | 12.0 | 80% | 57%, 97% | 108 s |
| | 32 | 7.1 | 47% | 25%, 70% | 119 s |
| Walks the same rows and follows the signs, roughly | 16 | 14.0 | 95% | 78%, 100% | 98 s |
| | 24 | 13.5 | 91% | 71%, 100% | 100 s |
| | 32 | 9.2 | 61% | 37%, 84% | 116 s |
| Knows where they lie | | 15 | 100% | 100%, 100% | 23 s |

Reading the dog is worth 7 to 14 points on average in the same rows. How the field is walked is worth more than that. These are scripts, and how a person fares is not measured.

### The island that smells of cabbage

`src/game/island.ts` holds the rules of one evening: three fields, three truffles in each, six digs for you and six for Ferris. No orchard has a part in it. The plan is in `docs/plans/orchards.md`. Its words are in `src/story/island.ts`, and `island.test.ts` beside them holds what they say of the signs against the rules.

`src/render/Island.ts` is the picture of it, and draws only what `seen` tells. It is no `Orchard`: it has its own pictures, and `Stage` puts it over the orchard as it does a hunt. Only the flies, the steam and the breath of whoever lies beside the pot move. Where nothing may move, every clue is still there.

`src/app/island/Evening.ts` is how an evening is played: whose turn it is, what is chosen, the lift, and when it is kept. Ferris's dig is kept together with the player's, and shown a moment later: until then `seen` is asked to stop short of it, so neither the picture nor the baskets give it away, and leaving does not give the dig back. A truffle is torn where the Daily Hunt would call it so, by three jerks and not by a scratch. One thing can be had by leaving: the jerks are not kept, so whoever goes in the middle of a lift begins it anew. That only matters for an evening that ends level.

The page around it is `View.tsx` in the same folder, and the button under its card opens it through `openEvening` in `Game.ts`. The piece of the program that it needs may take a while, and the evening opens only if the row of cards then rests on the island. Whoever has turned to another place stays there. `Lift.tsx` is the one of the hunt. The panel under the land says in words what is on the chosen patch and what the wind means for it, for everybody, and keeps its height while a field is on, so the land never moves under a thumb. Once the field is over it may grow, as nothing is to be tapped any more. The patches that its signs speak of are lit on the turf meanwhile (`spokenOf`). That goes by the signs alone, so it tells no more than the words do. For keys and screen readers the patches are one stop, with arrow keys from one to the next. `begin`, the page and what draws the island come in one piece of the program, which is fetched when somebody opens an evening. Where it does not come within ten seconds, the title says so, and trying again begins the page anew: not every browser asks a second time for a piece that did not come, and a new release may have replaced it. Where nothing can be saved the page stays, as all that was played is in it alone, and the button says what loading it again would cost.

**Its card is the last in the row of the gates** (`AWAY` in `src/game/island.ts`). It opens by the rule of the orchards, `isOpen` in `profile.ts`: once North Canterbury was won, also in a run that still goes on. So an older save may find it open. It has no land behind it on the title, and the orchard before it stays there. What is said of the island outside of the evening, on the card and in the Almanac, is in `src/story/away.ts`, as the page needs it from the start.

**The puffin comes once an evening, at its end,** and sits for one picture. The camera is that of the orchards (`Lens` in `camera.ts` is what it asks of whoever holds it), with the same moments and marks. Where its pictures do not come, nobody hears of it. Nobody pays for the picture. It stands in the Almanac beside those of the animals, and does not count as one of the eight.

**An evening that is done brings two things to the Almanac:** the page on the smell, and Mags's lines on the island in her notebook. Winning is not asked for. No run, purse or star changes, and `View.test.tsx` holds that.

**What belongs to an evening is fetched apart,** like the pictures of a place: 32 pictures, how the puffin moves, and the piece of the program with its style, 35 files of 0.6 MB. `tests/lint/apart.test.ts` builds the game and holds that list to a megabyte, and looks that none of it, nor a longer line of `src/story/island.ts`, is in what everybody fetches. The rules of the island are there, as the save needs them.

**In the save** (`island` in the profile) are the evening that is on, the most truffles of one evening, and how many were played.

- **An evening from a save is played over by the rules** (`eveningOf` in `profile.ts`). One that could not have gone like that is dropped alone: the best, the count, and every orchard stay.
- **The puffin is a picture of no orchard** (`takenAway` in `photo.ts`). It is kept with the others as `puffin`, with `place: null` and no side of the land. No run holds it and no paper pays for it. The best one stays (`withPuffin`).
- **An evening is a seed and the player's digs,** each with whether its truffle tore. That is null until the truffle is out, and before that Ferris has no turn, nobody can dig or go on, and nothing is over or told. So whoever leaves while it is being lifted has to lift it again. The fields, the signs and Ferris's digs all follow from that. So nothing changes by leaving and coming back, and a dig that is saved before Ferris's turn is shown has his turn in it.
- **What is drawn or said comes from `seen`.** It holds the signs and the holes, and never where a truffle lies. `answerOf` tells that once the field is over.
- **A ring stays in the grass when its truffle is out,** and the flies leave with theirs. If both left, the puffins would hardly add anything.
- **A torn truffle counts,** and gives a level evening to Ferris. It turns no other.
- **Ferris digs at random,** in any patch without a hole. If he went by the rings, he would beat nearly everybody who is new to it and still almost nobody who reads the signs.
- **One evening is pinned** in `island.test.ts`. If its figures change, evenings that were saved have to begin again.

These players went there 10,000 times, in `tests/balance/island.ts`, and tore nothing. The last one went 1,000 times:

| Player | Finds, of 9 | Ferris | Won | Level | Lost | All nine |
|---|---|---|---|---|---|---|
| Digs anywhere | 2.7 | 2.7 | 41% | 18% | 42% | 0% |
| Digs in the ring itself, or under the flies | 3.6 | 2.4 | 62% | 15% | 23% | 0% |
| Knows what a ring says, and forgets the wind | 5.6 | 1.9 | 92% | 4% | 4% | 1% |
| Hasty on the first field, then reads rings and wind | 6.3 | 1.4 | 98% | 1% | 1% | 2% |
| Reads rings and wind, and never looks at the puffins | 7.7 | 0.9 | 99.9% | 0.1% | 0% | 22% |
| Reads all three signs, by rule of thumb | 8.1 | 0.7 | 100% | 0% | 0% | 36% |
| Works out every way in which they may lie | 8.4 | 0.6 | 100% | 0% | 0% | 52% |

### Test games

`?test` in the address opens a game to try things out in. `src/main.tsx` looks for the word, and only then fetches `src/app/trial`, a piece of the program of its own of about 14 KB. It is listed apart like the island (`listRelease`), so nobody else fetches it, and once it is there it works without a net.

- **It has a save of its own**, `trufflewick.test.1`, for everything that is saved: runs, settings and the hunt of a day too. `Game` gets the store and its key, and listens to other windows by that key only. The real save is neither read nor written. Where the piece does not come, also when a new version could not fetch it, the page says "Could not load" and does not open the real game instead.
- **What it opens**: a win at every place, which opens the next one and the island, the hunt of a day, which comes with the first truffle, and all pages of the Almanac. Companions have no lock. Stars and photographs open nothing, and neither does Mags's page about the island, so they stay to be won.
- **`?test=bay&year=5&season=winter`** is not made up: `grown.ts` plays an orchard there through `apply`, with the people of the balance tests, and takes another seed when one goes broke. So these people belong to the game's build, though only to this piece. `money` is the one thing that is simply set. `year=0` is the first one, before the count.
- **Opening a full link** begins a new game at its place, and leaves those at the others. The address then becomes `?test`, which goes on with what is there. So a reload loses nothing, unless the phone keeps nothing: then the test game lasts as long as the page, and a reload opens another with nothing begun. A test save from a newer version is left as it is, and the title says so, as with a real one.
- **The line at the top** has a place of its own in the page, and the game gets the rest. So whatever tells the canvas about the screen measures from the top of the game, not of the window.

### Versions

Saves are written as version 19. Version 1 is what the first release wrote, version 2 came with the companions, version 3 with a winter that goes block by block, version 4 with places, version 5 with the Bay of Plenty, version 6 with the stars and the wild animals, version 7 with the small farm, version 8 with the smaller events, version 9 with water that is bought, the hunt of a day and a sign that is painted once, version 10 with the wishes and a companion's own name, version 11 with an evening away from the orchards, version 12 with a box that flies and a fire, version 13 with Manjimup, version 14 with the kitchen, version 15 with a rope, old trees and a gale, version 16 with the notes on updates that have been read, version 17 with Quercy, version 18 with the beetles and the traps, and version 19 with Teruel. Each older version has a step of its own in `profile.ts`, and `runOf` takes them in turn: 1 to 2, 2 to 3, 3 to 4, 4 or 5 to 6, 6 to 7, 7 to 8, 8 to 9, 9 to 10, then 10 or 11 to 12, 12 or 13 to 14, 14 to 15, and 15, 16 or 17 to 18. Version 11 changes nothing in a run, so it has no step there. Version 5 changes nothing in an older save. It only keeps an older release from dropping a run at a place that it does not know. Version 13 is there for the same reason. The release before it writes version 12, and has the rules of Manjimup but not the place among those that are open. It would read a save of version 12, drop the run there without a word, and write the save again without it. A higher number it leaves alone. Version 16 changes nothing in a run, so it has no step in `runOf`: a save without the notes has read none of them. Version 17 changes nothing in an older save. It is there for the same reason as 5 and 13: the release before it has the rules of Quercy, but not the place among those that are open. Version 19 is there for that reason too, with Teruel. The opening of the island needed no version of its own: what it writes, the evening, the picture of the puffin and the page `smell`, has the shape that version 12 had before, and the release before that opening reads and saves all of it unchanged. That was tried with that release on 1,500 saves.

From version 1, `fromFirst` adds:

| Field | What it gets |
|---|---|
| `borrowed`, for each year | 0. The first release did not write down what was borrowed, so for those years the ledger cannot add up |
| `unsoured`, for each block | An estimate from the trees' age and stock where the ground was ever sour, and otherwise the roots as they are |
| The pH a soil test found | Read anew by `readPh`, if the ground still has the pH that the test rounded |
| The basket | Without the winter truffle that somebody had already noticed, which the first release left in |

From version 2, `fromSecond` adds or changes:

| Field | What it gets |
|---|---|
| `hunted`, `sold` | Every block and a sale, if that winter's harvest was over. Until version 3 one morning stood for the whole orchard |
| A morning under way | Nobody has set out yet. The 2 labour and the $750 for a hired dog are back |
| A crop at the market | It is in the basket, to be sold |
| `last`, for each block | Nothing. What a block gave was not written down |
| `known.ph.added` | The lime put on since the test, worked out from the ground in whole portions of 0.3. A save does not say when the first lime went on, so this can be too low until the next test |
| `flies`, in a winter under way | Kept over blocks with a rich year only. They used to dance over any ripe block |

From version 3, `fromThird` and `runsOf` add or change:

| Field | What it gets |
|---|---|
| `place`, in the run and in the profile | Gisborne, the only place there was |
| `runs` | The run that was `run`, under Gisborne. Each place keeps one of its own |
| `feats` | The best winter and the wins, under Gisborne. `bestKg` and `wins` stay, and count over all places |

From versions 4 and 5, `fromFifth` and `parseProfile` add:

| Field | What it gets |
|---|---|
| `wild`, in the run | Nobody has come yet, and there are no pictures. The first animal may come with the next season |
| `stars`, in the profile | Full, where the best winter of that place was enough. In which year older runs won, and with how many blocks, was not written down. A run still under way gets what it shows |
| `photos`, in the profile | None |

From version 6, `fromSixth` adds `farm` to the run: two empty places and an empty shelf. So an orchard under way can still have a farm.

From version 7, `fromSeventh` adds, in the run:

| Field | What it gets |
|---|---|
| `lastEvent` | This season, if an event is open, and otherwise none. When the last one was had not been written down |
| `later` | Nothing. Nobody owed the player anything |
| `takings` | 0. So neither night visitors nor the wet winter come before the next winter is sold |

From version 8, `fromEighth` and `parseProfile` add:

| Field | What it gets |
|---|---|
| `water`, in the run | Null. At the places there were, a pump watered the whole orchard |
| `painted`, in the profile | False. The sign still counts as painted where the save knows of a truffle |
| `daily`, in the profile | Null. No day has been hunted |

From version 9, `fromNinth` adds, in the run:

| Field | What it gets |
|---|---|
| `wishes` | None open, none granted and none that made way. The first comes with the next spring |
| `dog.called`, where there is a companion | The name to start with. So a dachshund that was only called that is Waldi now, until somebody renames it |

From version 10, `parseProfile` adds:

| Field | What it gets |
|---|---|
| `island`, in the profile | Nobody was there: no evening, no best, none played |

From versions 10 and 11, `fromEleventh` adds, in the run:

| Field | What it gets |
|---|---|
| `box`, `danger` | Null. At the places there were, a winter's basket went to market at once, and nothing burnt |
| `barren`, for each block | 0. Every block bears |

From versions 12 and 13, `fromThirteenth` adds, in the run:

| Field | What it gets |
|---|---|
| `farm.batch` | Null. There was no kitchen |
| `crop.small`, where there is a basket | 0. Nobody had counted them, so what was on the scales then goes to market whole |

From versions 15, 16 and 17, `fromSeventeenth` adds, in the run:

| Field | What it gets |
|---|---|
| `beetles` | Null. No place that was open had any |

**A save from a newer version is never written over**, and the game offers no way to clear it. The title says what to do.

**To add a field to the state**, give it a check in `isState` and raise `VERSION`. Then add a step to `runOf`, which `parseProfile` calls before `isRun` looks at the run, or everybody's open orchard is dropped. An earlier step would not do, because it would put guesses in place of what a later save knows.

**A new place** raises `VERSION` too, on the day that it opens and not on the day that its rules come. An older release would otherwise read the save, find a run at a place that is not open there, and drop it.

### Two windows

All windows share one save. When one saves, the others take that in and go back to their title. A window that was asleep looks when it wakes.

A window left open from before an update still writes the older version. Two rules keep it from undoing a newer game:

- **Who gives way.** A new window takes over what an old one plays only until somebody has played in the new one.
- **Putting back.** When an old window writes over a save that a new one holds, the new one writes it back: at once if it is awake, and otherwise when it next saves.

### Places

An orchard stands at a place: Gisborne, the Bay of Plenty, North Canterbury or Manjimup. Each opens after a win at the one before (`isOpen`). What belongs to it is data in three layers, all by the same `PlaceId`:

| What | Where |
|---|---|
| Money and loan at the start, years, goal, ground and weather | `PLACES` in `src/game/content.ts` |
| The letter and its recording, Mags's page and the endings | `PLACE_WORDS` in `src/story/places.ts` |
| Pictures | `design/art/<place>-<name>.webp`, taken by `pictureOf` in place of the shared `<name>.webp` where there is one. No place has its own faces, icons or companions |

Which place is open belongs to the profile (`place`), and a run knows its own. The rules never ask what is open. The Almanac, the settings, the notebook, and the money, name and dog that a run leaves to the next are shared by all places.

**The title** shows a card for each place, the last one played first, and that of the island at the end (`Places.tsx`). The canvas itself lies behind the card in the middle: `Game` tells the stage where the opening is, and `fitOf` lays the whole land into it. While the row is swiped, the card shows a picture of what the canvas last showed, or the small one from `design/cards`, which `tools/cards.py` puts together. A locked place can be looked at, but its pictures are not loaded. At another place the pictures of the one before are freed. In Chromium the graphics card held about 18 MB of pictures on the title, 20 after six changes, and 26 at the most in between.

**The Bay of Plenty** has rules of its own only in what stands there at the start and in its goal:

- **Every block carries grown trees, and nothing is known of them.** Each is one of four kinds, all of them in every run: good roots in sour ground (2 blocks), good roots that are nearly all of one mating type (4), winter truffle on most roots (7), and hardly any roots (7). `planted` lies before season 0, and `stock` is null, as nobody knows the nursery.
- **It has to earn back all that was put into it**, with the loan paid. The price is the first cost in the books. All income counts as earned, also from work in town, tours and hay. A loan does not, nor does the money of a Lifeline. It is judged when a year closes.
- **No storm** is set in a summer or in the first year.

Its blocks look old until something is done for them: tending, a top-up of lime or spores, but not a test. The note `rescued` says when that was. Which of the four old looks a block gets goes by its place and the age of its trees, so it gives away nothing of what is on the roots. The land turns from old to cared for once more than half of the blocks have been worked on (`framed.ts`).

**North Canterbury** has water that is bought, for one summer at a time. The rules are in `src/game/water.ts`, the numbers in `WATER` (`content.ts`), and `water` in the run holds what was bought. At the other places it is null, and rain or a pump does the work. No source gives these numbers: they are the game's.

| When | What happens |
|---|---|
| Spring opens | The outlook says how likely a dry summer is: unlikely (1 in 10), possible (4 in 10) or likely (3 in 4). After a dry summer it is likely more often, 60 times in 100 instead of 35 |
| Spring | One offer, for one to three lots of 5 blocks each. The usual price is $800, $900 or $1,100 a lot, by the outlook |
| Summer opens | The pipes run, at one labour for every 10 blocks that get water. An empty pond may still fill in spring, and then they reach further. So the water page names both sums where they differ |
| Summer | After an offer that lost, a tanker: 3 blocks for $1,800, once. Straw: $100 and one labour for 5 blocks |
| Summer ends | Only now is it rolled whether it was dry. A block without water goes thirsty if it was. The summer goes into the notes, and the pond is empty |

- **The offer** is 0.85, 1.1 or 1.3 times the usual price. What the neighbours bid lies anywhere from 0.7 to 1.3 times. So a low offer wins 1 time in 4, a fair one 2 in 3, and a high one always. Whoever loses pays nothing. The neighbours' bid is thrown away at once, and no save holds it.
- **The river is low** in the year after a dry summer: 3 blocks to a lot, at 1.4 times the price.
- **The pond** costs $4,000 and one labour, once, and waters 10 blocks. Any wet or stormy autumn, winter or spring fills it.
- **Which blocks get water** nobody chooses. The pipes go first to those that would lose most by thirst, as far as the player can know (`wouldLose`): the crop that trees of that kind and age bear, times what thirst takes of it, by the tests that were made. Where nothing was tested it takes a middling guess, so the order gives nothing away. Bare blocks get none. A block that has water keeps it when the tanker comes.
- **A lot that goes next door** takes its water with it, from the blocks that came last.
- **Clearing trees** takes the block's water and straw away (`leaveBare`). In summer the water that is left over goes to the next block with trees at once, without labour. If straw lies there, it is no longer counted, and its price is not paid back.
- **Straw** can lie only under trees without water. A thirsty hazel bears 25% of its crop, and 55% with straw. An oak bears 45%, and 65% with straw.
- **Thirst also takes roots**: 5 points, half of that from oak in its fourth year or older, and with straw a tenth of either.

**Nothing may give the summer away.** Until it ends, `sky` says fair, and the outlook is all that anybody can know, the save included. What all this comes to for different players is under "Balance".

**Manjimup** flies its truffle out, and lies beside a forest that can burn. Its goal is what has flown, over all winters together, with the loan paid. So wherever another place counts the best winter that was dug, here it is the best that flew (`bestOf` in `box.ts`): on its card, for the star Full and at the end of a run. Its words are in `src/story/manjimup.ts`, and what the screens add to them in `flown.ts` beside it. `tests/balance/words.test.ts` holds them to the rules. The [plan](plans/orchards.md#manjimup-ready-to-build) says how it is meant. The numbers are `BOX` and `FIRE` in `content.ts`. The land shows both: a strip that is mown, scorched trees while a block bears nothing, green in old ash after that (`framed.ts`), and in winter the box, by `boxOf` in `src/render/urls.ts`. The wrong truffle that is passed off goes into the box and counts towards the goal and the star Full once it has flown, on purpose and unlike anywhere else: the goal is what flies, and the header goes up by the number on the box.

*The box* (`src/game/box.ts`, and `box` in the run). What is dug goes into it, and after each morning the phase is `box` until the player has said whether it flies now.

- **What the screen names is what arrives.** `takesOf` gives every part of the sum, with a promise, a Lifeline and a tenth that was sold, and `waitingCosts` what a box loses until the next morning. The rules pay by the same two.
- **A morning that finds nothing** costs the box its fifth as well, and brings a new rate. Nobody is asked about an empty box.
- **Where no morning can follow** nobody is asked either. The box flies if that brings at least as much as a sale at home, with the fine that it saves, or if it holds what the goal still lacks. `gone` says what became of it and why: sent, the last morning, no labour left, or the winter ended by hand. A box that flies only because it ends the goal, though home would pay more, says `goal`.
- **A promise** counts over all flights of a winter, and is fined when the winter ends.
- **The goal is asked for after every flight.** Whoever wins in the middle of a winter can go on with it.
- **The star Full** goes by what flew in one winter.

*The fire* (`src/game/disaster.ts`, and `danger` in the run). A place names its disaster in `PLACES`, with the season that it is foretold in and the one at whose end it comes. The gale of Quercy and the beetle year of Teruel go by the same rules.

- **Its dice are its own**, made from the seed and the year. Nothing that a player does moves them, and they move nothing else.
- **It comes as summer ends**, after the season's growth and bills. The state gives only the outlook until then.
- **It comes from the forest by the van.** `edge` lists the rows from there inwards. It takes blocks 0 to 7 and two of 8 to 11 by lot, and with a strip three of 0 to 3. Only blocks with a tree count: where some are bare, it goes on into the next row, and it ends with block 11. Another place can name another edge.
- **A scorched block** bears nothing for two winters (`barren`), and for one where it was tended at any time in the year of the fire. That is looked at as the year ends, so autumn is in time, and the player has something to do after it.
- **Nobody and no animal is hurt by it**, and it names no real fire and no real town.

*Its three events* come as soon as they fit, before all others, as they belong to this place. The Labrador's Find comes in a winter of years 4 to 6, after the first truffle. The Soft Ones comes in a winter from year 5 on. Ten Years of Yours comes between winters from year 5 to year 7, and never to whoever has sold a quarter in the Lifeline. The card names the cash and `STORY.worth`, which is what the tenth comes to by measure. The sliding bank, the survey, the night visitors, the drains and Trevor's load are left out there: they speak of New Zealand, or of ground that is not like this. What each answer is worth is under "Balance".

**Quercy** opens after a win at Manjimup. Its trees were there long before the player and are tired, and its truffle is sold on market days, for the better or the worse of two prices. The goal is twelve baskets well sold, with the loan paid. The plan is in [orchards.md](plans/orchards.md#quercy-ready-to-build).

*The rope* (`src/game/rope.ts`, and `rope` in the run). It has a field of its own and is not the box: wherever there is a box, truffle is flown abroad.

- **A market day** comes after every second morning and after the last, and the phase is `rope` until the player has nodded or waited. Whoever sells the basket or ends the winter with truffle still in it has the last day first, and then presses again.
- **What the rope brings is in no state before the choice.** One function in `rope.ts` knows it, and nothing outside can ask. Then the day is written down with both prices, whichever was taken.
- **Its dice are its own**, made from the seed, the season and the number of the day in that winter. What is chosen today changes nothing about a later day, and one winter with fewer mornings changes no other winter.
- **Both prices have the grade of the basket in them,** in whole dollars for a kilogram, and the kilograms times that price are what is paid. So the sum on the button can be checked by eye. The co-op's tenth comes off it where there is one.
- **Nobody buys what is past its best or unripe.** It is gone with the market day, so that the basket is empty after it.
- **Whoever stops at a win in mid-winter** has the basket sold at the rope, and the day says `left`. It counts as no choice of the player's.
- **An empty basket** makes a day like any other, without a choice that matters. **A winter that was sold beforehand** asks nobody, and pays the one price on each day.
- **Well sold** is a basket of 1 kg or more that got the better price, or the same. The count is taken from the days and is not kept beside them.
- **There is no restaurant, no kitchen, no pipe and no card with a bore or a chef.** The survey, the night visitors, the spare load, the drains, the neighbour's fence and Gaston's holiday do not come there, and nobody wishes for lime. "Lime at half price" is not dealt, as no ground there needs any. Sterling Vance asks only after two market days.

*Old trees* are `tired`, from 0 to 85 of 100, and bear so much less. A winter's end adds one point where nobody tended in that year. What the player plants is not tired, and no tree is at any other place. At the end of a run, the tiredness and the few roots that old trees came with are never named as what was wrong with a block, since nobody could have done anything about them. Only what was lost since the first day counts, and the seed still knows that day. Three years without weeding are named where nothing else is much wrong. Over 250 runs each, the careful player reads in 237 that the poorest block was the worst of a good lot. Whoever plays with the same care but never weeds reads of the weeding in 207. The learner does not weed either, but adds too much lime, and reads of the lime in 205.

*The gale* is foretold in autumn and comes as autumn ends. It takes no roots. It hits the two columns on the windward side, and three blocks of the third by lot.

**Teruel** opens after a win at Quercy. Its oaks all bear, but beetles in the ground spoil what ripens, and nobody is told where their nests are. The goal is four clean winters, with the loan paid: at least 18 kg of sound truffle, and less than 15% spoiled. The plan is in [orchards.md](plans/orchards.md#teruel-ready-to-build).

*The traps* (`src/game/beetles.ts`, and `beetles` in the run). The numbers are in `BEETLES`.

- **The phase is `traps`** as winter opens and after every hunt that another can follow. Before the first week the traps go anywhere. After that, one of them may be moved in a week, and put back until the week goes by.
- **A week** spoils a share of what is still sound on each block that has not been dug: 40% on a nest, 18% beside it and 4% two blocks away, added up, and 90% at most. On a block with a trap on it or beside it that is multiplied by 0.17.
- **A trap shows none, few or many.** That is what the nests do on its block and those beside it, give or take 15%. None is always right, and the other two about nine times in ten. What a trap guards does not change its count.
- **A trap that stands on a nest for a week clears it.** The player is told so on the next sheet, or in the evening where it was the last week.
- **In the hunt** a truffle that beetles were in shows it as it comes up. About as many show it as the share that is spoiled, and one at least (`tunnelledOf` in `step.ts`). What is spoiled is weighed off the whole morning.
- **The last week** comes after the last hunt, with one more move, for the good of the next winter. In the eighth winter there is none.
- **As the next winter opens,** each nest that was left alone has another beside it, and three new ones come anywhere. From seven nests on no more are added, but for those of a beetle year.
- **The nests are in `boards`,** and no screen may read them but "What the ground knew", after the run. `tests/lint/teruel.test.ts` looks through the source for whoever asks.
- **On the land** a trap shows its last count in winter, and the oaks stand in raked earth, with rime on a frosty winter day and weeds from summer on until they are pulled (`trapOf` and `oldOf` in `src/render/framed.ts`).
- **What is said once in a run** is kept in `hinted` and `warned`, so it is not said again after the game was closed.
- **Its dice are its own**, made from the seed and the year, as with the fire. What is done with the traps changes no count but through where they stand.
- **A winter is judged** once its harvest is sold or the winter is over. Until then a later hunt can still spoil it. Only what was dug counts, and not what stayed in the ground.

*The beetle year* is foretold in autumn from year 3 on, and comes at most once in a run, as winter opens: 1 time in 50 after a cold autumn, 1 in 8 after a mild one, and 2 in 5 after one as warm as September. It brings up to three more nests, as there are never more than ten. Two more traps can be ordered in any such autumn, for one labour and $2,000, and stand for that winter.

*Its two events* come as soon as they fit. At the fair a truffle can be given to the auction, from the winter of year 1 on. In autumn of year 5 or 6 Sterling Vance pays for one of the traps to stand in his window, and there is one fewer that winter.

*The survey and the night visitors do not come there* (`near` in `stories.ts`). The survey asks the growers of New Zealand, and the visitors are thieves, whose note speaks of New Zealand too. No theft is told of at Teruel.

## Without a net

`src/offline/worker.ts` is the service worker, and `release.ts` holds its decisions so that they can be tested. The build writes the worker to `sw.js` with a list of every file and its hash, the recordings in a list of their own (`listRelease` in `vite.config.ts`). `vite dev` has none.

- **Once the title is up**, it fetches the whole game but the recordings, three files at a time. It goes to work only when all of them are there and match their hashes.
- **Each release has its own cache**, and a page gets files of one release only, `index.html` too. Otherwise an older game could meet a newer save. Only a recording that has changed and is not on the phone comes to an old window from the newer release. The net is asked only when the phone has lost a file or its storage has not answered for three seconds.
- **The pictures of the Bay of Plenty, North Canterbury, Manjimup and Quercy** are in a list for each and a cache of their own, about 1.4, 0.6, 1.7 and 2.1 MB. Those of the Bay are fetched once its gate is open, which is the moment a run at Gisborne has won, or when somebody goes there before that is done. Its voices and its song come after them, and a new release brings those that have changed to whoever has them. It waits ten seconds at most for them, so that a request that hangs does not hold it up. Only the small picture on its card comes with the game. Without them its card says so and offers another try, and Gisborne never waits for them. Whoever was last there starts at Gisborne instead when no picture of the Bay has come for ten seconds, and the Bay follows when it can. North Canterbury goes the same way, after a win in the Bay. It has a song and no voices. Manjimup goes the same way too, after a win in North Canterbury, and has a song and no voices as well. The faces of Sterling Vance and the pictures of the box, the strip and the forecast are in its list too. Teruel goes the same way after a win at Quercy, and its list has Beetle Bea and the pictures of the traps. Quercy goes the same way after a win at Manjimup, with a song and no voices, and its list has the buyer and the pictures of the rope and the gale. Sterling Vance speaks there too, so his face is in both lists and fetched once. Only the strip of his small movements is left to Manjimup, as the list of Quercy has no room for it.
- **What belongs to the island** is one more such list, 0.6 MB with its piece of the program and the puffin as it moves. It is fetched once its card is open. After that an evening can be played without a net. Its song comes after it, once there has been a touch, and to nobody whose card is still locked.
- **The pictures of the wild animals** are listed apart in the same way, 43 files of 0.6 MB together: the eight kinds of birds, and what lies behind them. The perch comes with the game itself, as animals of more than one list sit on it. The page fetches the five of the animal that has come, and the worker then all of this list, those of that animal before the others. So the next kind can come without a net. The four kinds that live at Manjimup alone are not in it. They come with the pictures of Manjimup, the six of Quercy with those of Quercy, the six of Teruel with those of Teruel, and the puffin with the island (`OWN` in `vite.config.ts`). A new release brings those that have changed to whoever has any.
- **The wild animals as they move** are not in the first download. Each kind is a list of its own, 0.1 to 0.3 MB, but for the puffin, which comes with the island. Once one has come by, the worker keeps the strips of all kinds of that orchard, its own first. Nobody who asks for less movement fetches any of these lists.
- **A new release** is looked for at every start, and when the player comes back to a game that last looked an hour ago or more. It takes over when the game is closed everywhere, or when the player taps "A new version is ready" on the title. It never reloads a game being played.
- **Old caches go** at a later start, once no other window or release wants them.
- **Without a worker**, as in some private windows, the game loads as any page does.

If a published worker is ever broken, set `RETIRED` in `worker.ts` to `true` and publish. It then deletes the caches and takes itself away. `sw.js` must never vanish from the site, because a phone that finds none keeps the old one.

If a published release breaks, "Try again" on the error page drops the worker and the caches and loads the newest one, but only after the net has answered. That code is in `index.html`, so it works even when the game's own does not. The game's address with `?fresh` at the end does the same. Neither touches the save. In the app for iPhones there is no newer one to load.

### In the app for iPhones

Capacitor wraps the same build as an app, and `isWrapped` in `src/app/wrapped.ts` tells whether the game runs in it.

- **It carries its own files.** It has no service worker and never fetches a newer release. Only an update of the app brings one.
- **"Try again" starts the same release anew.** So the error page speaks of an update of the app before it offers to clear the save, and a save from a newer version asks for an update too.
- **Recordings come without a status.** Capacitor hands sound files over so, and it reads as 0. `Recordings.ts` takes that for an answer, and what is no sound fails when it is unpacked.

**Not tried on a real iPhone yet:** any of this.

## How the art is made

The pictures are modelled in Python, rendered with Blender and printed like a linocut.

| File in `tools/models` | Makes |
|---|---|
| `press.py` | Shapes, camera, light, and the print itself |
| `land.py` | The slab of land in four seasons, fence, irrigation, gate, and what lies on a block |
| `trees.py` | Hazel and oak at four sizes, in four seasons |
| `wild.py`, `birds.py` | The wild animals, large, for the camera |
| `backdrop.py` | What lies behind them, for each place |
| `canterbury.py`, `farm.py` | North Canterbury, and what stands beside an orchard |
| `island.py` | The Island That Smells of Cabbage: its land, sea, puffins and what is dug there |
| `manjimup.py`, `bush.py` | Manjimup: its land, forest, skies and boxes, and its four animals |
| `bay.py` | The Bay of Plenty: its land, hills and skies, and the old trees and ground |
| `companions.py` | The five companions and the hired dog, Biscotti: for the hunt, and their portraits |
| `living.py` | What moves over the orchard: the parts of the skies, clouds, small things in the air, and the companions on a walk |
| `idle.py` | Small movements for the portraits |
| `people.py` | The four people, and Sterling Vance of Manjimup: looking, blinking and talking |
| `things.py` | Truffles, icons, the goods of the kitchen, the trees and ground of the hunt, skies, roots |
| `pack.py` | Trims them and writes the small files |
| `contact.py`, `look.py`, `idle-look.py` | Lay finished pictures side by side to be looked at. They make nothing for the game |

**The print.** `press.py` renders each scene three times: flat colour, light, and the direction of each surface. From these it cuts the picture. Bright parts are gouged out as strokes, darker ones are hatched, and the darkest are solid ink. Lines go where the surface turns or the colour changes, and small specks are left where the ink did not take. The lines wobble a little, as a hand does.

**Not everything is a model.** The roots seen under "Look below" are drawn as branching lines and turned into watercolour with numpy: soft inside, darker at the edge. The skies and the ground of the hunt are drawn with numpy and Pillow too, as flat prints.

**The animals** are rendered at 16 headings with the light held still. Turning a finished picture would turn its shadows too. The ears of a dog are set anew for each heading, and the bake stops when one of the two cannot be seen, because a dog with one ear looks like a mistake. The piglet has a body and ears of its own, and is not measured this way. Mudge's chest is brown in the hunt and cream in the portrait, and the dachshund's collar is left out where the jaw hides it.

**Packing.** `pack.py` cuts the empty margins off land, trees, tiles and roots, because they cost memory on the graphics chip, and notes what it cut in `design/art/frames.json`. `src/render/art.ts` uses that to put each picture in its place. The 533 pictures in `design/art` are 16.1 MB, and a fifth of that is the strips of the wild animals as they move. When each is loaded is under "Memory".

**All of them are in the build**, and `src/render/urls.test.ts` holds that. The service worker fetches the whole build, or a list of it once a place is open, so a picture that nothing shows costs every phone something.

**A place that is built but not open** is kept shut by `PLACE_IDS` in `content.ts` alone: what is in `PLACES` and not there is on no card and in no save. Its words, pictures and song have to be kept out of the build as well. No place is built and shut now, so what did that for Teruel went on the day that it opened. `git log -p -- src/story/apart.ts` finds the change that took it out, and with it all that has to come back for the next one: that file between the words and the game, the patterns for the pictures in `urls.ts`, `UNOPENED` and `ORCHARDS=all` in `vite.config.ts`, and the test that builds the game both ways and looks for the words.

To bake them again:

```bash
npm ci   # the gate is lettered with the game's own font
python3 -m venv .venv && .venv/bin/pip install bpy numpy pillow fonttools brotli
tools/models/bake-all.sh "$PWD/.venv/bin/python" "$PWD/bake"
.venv/bin/python tools/models/pack.py bake design/art public
.venv/bin/python tools/cards.py   # the cards of the places on the title, put together from the packed pictures
```

**A full bake takes long.** Each of the nineteen animals that move is about fifty pictures, which is most of the work. To bake one thing only, call its script with its line from `bake-all.sh`. The small movements of the portraits are cut from packed ones, so they come last. The head of `bake-all.sh` says how.

**What is held to the script:** `tests/lint/bake.test.ts` fails if a picture in `design/art` has no line in `bake-all.sh`, or a line has no picture there. It does not look at `design/cards`. So run `cards.py` whenever the land, the tiles or the trees of a place have changed.

**After a new bake of the land**, mend the outlines that were drawn by hand after the picture. They stand in two places: `tests/e2e/life.spec.ts` has the shed, the tank, the caravan and the hedges, and the test that the companion walks past those things is only as good as they are. `src/render/rain.ts` has the shed, the tank, the caravan and the trees at the back of each place, and rain splashes in the air where they are wrong.

`JOBS` sets how many bakes run at once, and is 3 if left out. `public` at the end also writes the icons of the app, if they were baked. `bpy` is Blender as a Python package, and each release of it wants one version of Python.

## Sound

No sound effect is a file. `src/app/audio/synth.ts` holds a recipe for each: a few layers of swept tones or filtered noise, each with a level and a length. Web Audio plays them. Birds, crickets or a bell come by season, and single plucked strings, which are silent while recorded music plays.

Music and voices are recordings, MP3 files in `public/sound`. Each of them may be missing, and the game then sounds as it does without it. So far a win has no music.

| File | Where |
|---|---|
| `music-title` | The title, with the card of Gisborne in the middle, or of an open place that has no song. A locked card changes nothing |
| `music-plenty` | The title, with the card of the Bay of Plenty in the middle |
| `music-canterbury` | The title, with the card of North Canterbury in the middle |
| `music-cabbage` | The title, with the card of the island in the middle once it is open, and an evening there |
| `music-manjimup` | The title, with the card of Manjimup in the middle |
| `music-quercy` | The title, with the card of Quercy in the middle |
| `music-teruel` | The title, with the card of Teruel in the middle |
| `music-warm`, `music-cold` | The orchard in spring and summer, and in autumn and winter |
| `music-hunt` | A morning with a dog or a pig, and a lesson |
| `music-won` | The end of a run that was won. There is no such file yet |
| `voice-<id>` | The sheet with that text. `src/story/voices.ts` has the ids and the words |

- **To add or change one**, put the file in the folder. The build lists what is there in `index.html`, each with a part of its hash in its address, so nothing is asked for that does not exist. `src/app/audio/recorded.test.ts` checks the names, that those of a new player take no more than 3 MB together, and those of each further place no more than 1 MB.
- **A voice says only what stands on its sheet**, once in a season. `src/app/recorded.test.tsx` compares the two, so a changed word on the screen fails until it is recorded anew. A tap stops it.
- **Through Web Audio, not an `<audio>` element**, because by the draft of the [Audio Session API](https://www.w3.org/TR/audio-session/) that one counts as `playback`, which should not mix with other sound, and Web Audio as `ambient`, which does. How a real iPhone treats either, the switch at its side included, has not been tried.
- **Unpacked music is large**, about 8 MB a minute in mono at 32 kHz. So only the piece of this place is held, and a second one while they change over. Nothing is fetched before the first touch.
- **Each orchard has its song on the title**, by the name of the place, and so has the island. It changes once the row of cards has come to rest, and not while it is swiped. The new one waits another 0.3 seconds (`LEAFING_MS` in `Game.ts`) before the page fetches and unpacks it, so whoever leafs through the places unpacks no song on the way. Whoever comes back to a card waits anew. A title in a hidden window fetches no song, but one that plays already goes on. The service worker keeps the songs of the open places all the same, for playing without a net. The pieces of the seasons and of a hunt are shared.
- **A piece ends, rests for 12 seconds and starts again.** An MP3 cannot promise a loop without a gap. After a hunt, the orchard's piece goes on where it was. One fades out and the next one in, over a second and a half. Music makes room for a voice and for a sitting dog.
- **Without a net**, the service worker plays them from a cache of their own, which it fills after the first touch, as far as there is room. A new release keeps what has not changed. A release does not wait for them.

At most six sounds play at once, and nine when one of them matters, such as a dog sitting down. A browser only allows sound after a touch, so the engine wakes at the first one. After a minute in the background it is made anew, because an iPhone's old one may stay silent. The switch on the side of an iPhone should silence it. If anything about sound fails, the game goes on without it. A voice can speak over a screen reader, because a page cannot know that one is on.

## Testing

| Command | What it does |
|---|---|
| `npm run verify` | Lint, types, unit and balance tests, and the production build |
| `npm run test:e2e` | Runs `tests/e2e` against the built game in Chromium and WebKit, on the screen of an iPhone 13 |
| `npm run screenshots` | Takes the pictures for the README from the built game, and joins them into strips in `docs/screenshots`. Run by hand, in about two minutes. It fails when a figure that the README names is not in its picture |

GitHub runs the first two for every pull request, and the first again before it publishes.

`tests/lint` checks the rules on layers, and how the script that bakes the art is called. One test lints a file that breaks the rules on purpose, so that a rule that stops working is noticed.

### Balance

`tests/balance/players.ts` holds scripted players. Each has habits: how often they lime, which trees and seedlings they buy, whether they test, weed, sign contracts or work in town, who hunts for them, and how well the hunt goes. They play whole runs through the same commands as the game, on many seeds, all of them on the same ones. Changing one habit and nothing else shows what that habit is worth.

For each player the report gives how many win and when, how many need the Lifeline, how many lose the orchard, and the harvest and cash by year. The hunt is not played but given a result by the player's skill. The yearly figures can be laid beside the design's two ledgers, bearing in mind what those leave out.

They see only what a person could: their own tests, the ledger, and whether there is truffle to look for, which the app tells everybody.

`balance.test.ts` fails when the balance shifts: when a careful grower stops winning or strays from the design's harvests, when a mistake that should lose starts to win, when cheap trees stop being a gamble, when irrigation stops paying in dry years, or when one companion becomes a better or worse choice than Mudge. Its limits lie well outside what chance does to 400 runs. After changing a number, look at the whole table too:

```bash
REPORT=1 npx vitest run tests/balance/report.test.ts --reporter=verbose
```

**The careful grower** limes three times before planting, tops up, buys 400 certified hazels, a fence and irrigation, tests, weeds, works in town and gives tours, promises 70% of last winter's harvest, and hires a dog. In winter all labour goes into hunts first, on blocks with flies, then on those with a bare ring. The others differ from that only as the table says. Each played the same 120 seeds, so a share of wins can be off by up to 9 points either way.

| Player | Wins | In year | Needs the Lifeline | kg in year 8 | kg in year 10 | Cash after year 10 |
|---|---|---|---|---|---|---|
| Careful | 92% | 9.0 | 13% | 20.9 | 49.1 | $67,200 |
| Trains Mudge instead of hiring | 95% | 8.6 | 10% | 26.7 | 62.5 | $90,700 |
| Trains a dachshund | 96% | 8.7 | 9% | 26.0 | 61.0 | $91,500 |
| Trains a cavalier | 96% | 8.7 | 9% | 26.0 | 60.9 | $91,200 |
| Trains a beagle | 94% | 8.6 | 9% | 26.6 | 61.4 | $90,400 |
| Trains a piglet | 96% | 8.7 | 9% | 25.4 | 59.5 | $88,600 |
| Only oak | 84% | 9.4 | 35% | 14.0 | 52.9 | $48,500 |
| Half oak, half hazel | 90% | 9.3 | 24% | 18.0 | 51.1 | $57,400 |
| Bargain trees | 48% | 9.7 | 0% | 8.5 | 19.6 | $24,600 |
| Do-it-yourself trees | 68% | 9.5 | 0% | 9.8 | 22.2 | $35,500 |
| Plants ten blocks | 98% | 8.9 | 0% | 16.7 | 36.4 | $62,800 |
| Plants five blocks | 86% | 9.3 | 0% | 12.2 | 26.9 | $51,000 |
| Limes once, then plants | 37% | 9.8 | 38% | 6.6 | 23.0 | $14,500 |
| Never limes | 0% | | 69% | 0.0 | 0.0 | $2,600 |
| No town work or tours | 79% | 9.4 | 87% | 19.1 | 47.0 | $36,300 |
| No irrigation | 89% | 9.0 | 1% | 19.1 | 43.4 | $60,400 |
| No tests | 93% | 8.9 | 5% | 20.7 | 40.5 | $64,300 |
| No weeding | 89% | 9.2 | 18% | 17.8 | 43.0 | $54,600 |
| Never promises anything | 90% | 9.2 | 14% | 20.4 | 49.8 | $52,600 |
| Rakes | 0% | | 12% | 5.7 | 12.5 | $9,200 |
| Hunts badly | 83% | 9.4 | 19% | 16.3 | 39.5 | $34,900 |
| Looks anywhere | 65% | 9.6 | 28% | 11.5 | 27.9 | $22,800 |
| Learner | 79% | 9.4 | 2% | 13.6 | 32.0 | $35,700 |
| Learner without paid work | 69% | 9.4 | 12% | 18.6 | 37.0 | $32,600 |
| First-timer | 0% | | 95% | 2.3 | 3.2 | $1,100 |

The five in the "Trains" rows refuse the Season Card that brings Mudge for less, so that they start alike. The learner trains Mudge, hunts less well, promises less, plants a third in oak, and neither tests, tops up nor weeds. The one without paid work plants only hazel, weeds, and borrows when short. "Looks anywhere" pays no heed to flies, rings or Ferris. The first-timer limes twice, never tops up, tests or takes paid work, trains Mudge, and plants a third in oak.

What it shows:

- **The good orchard is where the design wants it.** The design's ledger harvests 1, 4, 10, 20, 40 and 50 kg in years 5 to 10. The careful grower's mean is 1.3, 3.6, 9.1, 20.9, 36.8 and 49.1.
- **Lime decides the run.** Two dressings without top-ups never win, however good the rest is.
- **Cheap trees leave more cash early and less truffle late**, and win about half to two thirds of the time.
- **Flies and rings are worth following.** Whoever looks anywhere wins 65% instead of 92%, with little more than half of the truffle in year 10.
- **Twenty blocks are more than anybody needs to win.** With ten, less money goes into the ground at the start, and the harvest passes 20 kg all the same. Twenty give a third more truffle in year 10, because there are more rich years to choose from. Five are few enough to search all of them every winter.
- **No companion is a wrong choice.** Over several draws of 3,200 other seeds, a learner who plants only hazel won about 82% with Mudge, and within about a point of that with any of the others. The piglet is furthest behind, with about 3% less truffle and 4% less cash in year 10. A late buyer sees the difference sooner: for one who brings the companion home in the spring of year 5, that winter's harvest is 12% above Mudge's with the dachshund, 14% with the piglet, 2% with the cavalier, and 1% below with the beagle.
- **The piglet is hard on a player who is slow to praise**, which the table cannot show, because it gives every companion the same score for the hunt. In 1,000 runs with the mornings really walked, the same learner, always taking seven seconds, won 78% with the piglet and 88% with Mudge. That is a script that finds every truffle, which people will not, so trust the direction more than the figures. One who took a second and a half won 86% and 88%. "Patient animals" in the settings takes the wait away.
- **The Lifeline is not at 30% for a script that errs like a beginner.** It is at 95% for the first-timer. That says how hard those habits are punished, not how often people will have them.

**The Bay of Plenty**, 120 orchards each, from `REPORT=1`. The players are in `tests/balance/bay.ts` and go by `known` alone. They search a block that their tests gave up on only when no other is left. The money is what the orchard has earned back beyond all costs: for the tenth from below, the middle one and the tenth from above.

| Player | Wins | In year | Earned back |
|---|---|---|---|
| Tests all blocks, acts on it, hires a dog | 93% | 8.5 | $6,000, $33,000, $69,000 |
| The same, with a dog of their own | 99% | 7.7 | $23,000, $62,000, $98,000 |
| Tests all, and replants four of the hopeless blocks | 84% | 8.7 | −$5,000, $31,000, $71,000 |
| Learner: half the tests a year late, half as good at lessons, a dog of their own | 80% | 9.0 | −$10,000, $20,000, $50,000 |
| Rescues all, tests nothing | 11% | 9.9 | −$49,000, −$27,000, $1,000 |
| Replants all, tests nothing | 0% | | |
| Hunts and does nothing else, or does nothing at all | 0% | | |

It lasts ten years after the first, as Gisborne does. Starting four blocks again comes out about even with leaving them. More does not: six won 40% of 400 orchards, and eight 24%. Over 1,200 orchards four and none both earn back $31,000 on average, and win 84% and 88% of the time. By year 8 it would be 26% and 41%.

**North Canterbury**, 3,000 orchards each, by the players that `REPORT=1` runs over 600, with nothing beside the orchard and the kind answer to every event. At the end of a run, trees that came with good roots and lost them to thirst are put down to the drought, and not to the nursery. Water is bought there each spring, before anybody knows the summer. The players are in `tests/balance/canterbury.ts`. They never lime, and buy from year 4 or 6 on, but for those who always buy three lots, who do so from year 1. The money is cash less the loan and what Ferris is owed.

| Player | Wins | Needs the Lifeline | Money at the end |
|---|---|---|---|
| Buys by the outlook, digs a pond, spreads straw when it may be dry | 84% | 0% | $98,700 |
| The same, with Mudge | 92% | 0% | $126,500 |
| The same without straw | 79% | 0% | $93,200 |
| The same without a pond | 78% | 0% | $92,200 |
| Three lots every year, whatever the outlook | 62% | 52% | $43,800 |
| Three lots every year, a pond and straw | 70% | 83% | $43,600 |
| Always offers low | 47% | 0% | $69,800 |
| Always offers low, and spreads straw | 59% | 0% | $87,000 |
| Never buys, only hazel | 39% | 0% | $63,500 |
| Never buys, only hazel, and spreads straw | 57% | 0% | $88,700 |
| Never buys, only oak, and spreads straw | 69% | 0% | $90,100 |
| Learner who buys by the outlook at the fair price, and neither tests nor tends | 39% | 0% | $56,700 |
| The same learner, with two labour of straw | 50% | 0% | $64,600 |

What an offer is worth, with a pond and straw for everybody, over the same 3,000 orchards. A tanker comes only to whoever made an offer that spring and lost, so nobody gets one by keeping quiet or by parting with a lot. Each cell has the wins and the money at the end:

| Trees | Fair offers, a tanker when one fails | Low offers, a tanker when one fails | No offers |
|---|---|---|---|
| Hazel | 82.7%, $100,000 | 79.7%, $98,600 | 71.1%, $98,300 |
| Half and half | 81.7%, $98,900 | 79.9%, $98,900 | 74.5%, $99,000 |
| Oak | 79.4%, $93,000 | 78.6%, $94,000 | 76.2%, $95,700 |

Whoever never bids ends with about as much money and wins less often, the more so with hazel. `tests/balance/canterbury.test.ts` compares low offers with none over the same 1,400 orchards, with a margin of two standard errors, about $1,300. It notices once a low offer wins 35 times in a hundred and not 25.

The rain tank among the cards of an evening is not dealt here. It would water every block for nothing, and make the offers, the straw and what the panel says of thirst untrue. With it gone a thirsty block loses 5 points of roots (`WATER.roots`), and old oak half as many. At 9, over 1,000 orchards, the first player here won 77% and the learner 27%.

Reading the outlook beats buying everything, a pond and straw both pay, and oak with straw is a way without any bidding. Nobody can go under before the end of year 3, here or anywhere, as that takes two bad years before the Lifeline and two after it. What the summer will be is rolled only as it ends, so nothing in the state gives it away: until then `sky` says fair. No answer to its two events is a trap: over 1,200 orchards each, none moved the wins of four players by more than 4 points.

**Manjimup**, 3,000 orchards each, with nothing beside the orchard and with the events and wishes of the place. A share of wins can be off by about 1.5 points. The players are in `tests/balance/manjimup.ts`. They keep their tenth, loosen the soil and weigh in public. The money is cash less the loan and what Ferris is owed.

| Player | Wins | Needs the Lifeline | Flights | Money at the end |
|---|---|---|---|---|
| Careful: flies by the sum and by the day's rate, mows unless the forest is quiet | 86% | 2% | 15.8 | $132,400 |
| The same, only by the sum on the screen | 86% | 2% | 15.2 | $131,800 |
| The same, with Mudge | 92% | 1% | 16.9 | $161,300 |
| Flies every morning | 86% | 66% | 29.9 | $107,300 |
| Flies every second morning | 84% | 10% | 15.7 | $121,500 |
| Flies once, after the last morning | 52% | 2% | 5.4 | $98,600 |
| Mows every spring | 86% | 1% | 15.9 | $130,300 |
| Mows only in fire weather | 85% | 7% | 15.6 | $131,000 |
| Never mows | 83% | 13% | 15.2 | $126,800 |
| Neither tests nor tends | 80% | 1% | 14.9 | $124,800 |
| No pipes | 66% | 0% | 14.3 | $105,400 |
| Works on no more than five blocks | 80% | 0% | 15.2 | $125,700 |
| Goes out three times a winter at most | 60% | 1% | 11.4 | $100,400 |
| Learner: a dog of their own, neither tests nor tends, flies every second morning, mows in fire weather | 81% | 7% | 15.4 | $116,900 |
| The same learner, who tends in autumn what a fire has scorched | 82% | 7% | 15.5 | $118,300 |
| The same learner, who flies once a winter and never mows | 37% | 4% | 5.2 | $92,000 |
| Does nothing | 0% | 87% | 0 | $8,300 |

- **Too late loses the goal, and too early loses money.** One flight a winter costs 34 points of wins. A flight every morning costs none, but $25,100, and brings the bank to two in three.
- **A fire comes in more than half of all runs.** The careful grower wins hardly less often after one. The strip is worth $5,600 against never mowing, and $2,100 more than one every spring. Tending what is scorched is worth $1,400 to a learner. No run ends by a fire.
- **With events and wishes** the plan's numbers still hold, except that the learner wins 3 points more often.

What the events are worth, over the same 12,000 orchards, and the Lifeline over 4,000. A difference in wins under half a point may be chance, and so may one of $500:

| Event | Answer | Careful | Learner | Whoever is short, or goes out seldom |
|---|---|---|---|---|
| Ten Years of Yours | The $8,000 taken | $6,000 less, 0.1 points less | $3,600 less, 0.6 points less | Never mows: 1.1 points more, the Lifeline 5% and not 14%. Flies every morning: 1.2 points more, 35% and not 66% |
| The Soft Ones | Sorted, not loosened | $2,100 less, 0.7 points less | $1,700 less, 0.8 points less | Goes out three times a winter: $2,700 less, 3.4 points less |
| The Labrador's Find | Not weighed | $100 more, 0.2 points more | $100 more, 0.6 points more | Flies every morning: $1,200 less, 0.2 points more |

The $8,000 are 56% of what the tenth comes to for the careful grower, $14,400. For the learner it comes to $11,800, so the card says $13,000. At first loosening took two labour, and sorting lost a tenth again in every wet winter. Then loosening was right for everybody. Now it takes one labour, and a wet winter a twentieth.

**Quercy**, five sets of 1,000 orchards each, with nothing beside the orchard and with its events. The players are in `tests/balance/quercy.ts`, and `quercy.test.ts` holds what the plan asks for. A share of wins can be off by about 1 point. “First copy” is the throw-away copy of the rules that the plan was first measured with.

The table was measured again before the place opened. The points below it are from before the card for cheap lime was no longer dealt there, when the careful player won 90.3%, and are to be compared with that.

| Player | Wins | First copy | Baskets well sold | Cash less loan at the end |
|---|---|---|---|---|
| Careful: reads the street and the offer, props unless it is calm | 89.9% | 90.5% | 14.2 | $42,900 |
| The same, with Mudge | 90.2% | 91.5% | 14.2 | $49,900 |
| The same, reads only the street | 73.9% | 76.3% | 12.9 | $43,700 |
| Nods to a low offer, waits after a high one | 25.5% | 27.8% | 10.0 | $32,100 |
| Always nods | 14.6% | 15.7% | 9.1 | $27,800 |
| Always waits | 13.6% | 14.5% | 9.0 | $35,200 |
| Tosses a coin | 13.7% | 14.5% | 9.0 | $31,400 |
| Nods to a high offer, waits after a low one | 6.6% | 7.8% | 8.1 | $31,000 |
| Careful, props every autumn | 90.2% | 90.6% | 14.2 | $42,000 |
| Careful, never props | 87.2% | 87.7% | 14.1 | $39,400 |
| Careful, does not tend | 87.8% | 87.1% | 14.0 | $34,700 |
| Learner | 64.0% | 65.5% | 12.4 | $25,300 |
| Learner who heeds the offer too from year 3 on | 74.8% | 73.1% | 13.1 | $24,900 |
| Learner who tends | 69.1% | 71.8% | 12.7 | $32,500 |
| Learner who never props | 60.5% | 59.7% | 12.2 | $22,600 |
| Learner who tosses a coin, nods, or waits | 8.6% to 9.3% | 9.1% to 9.9% | 8.6 to 8.7 | $9,800 to $15,700 |
| Does nothing | 0% | 0% | 0 | −$60,200 |

- **The loan has to be paid, and not only covered.** The game asks for a loan of nothing, while the plan counted cash in hand. The players of the other places always keep $9,000 back. Here whoever has the twelve baskets pays all of it as soon as the money is there. That is fair to a real player, as Ms Okafor says so at that very moment. The learner wins 64.0% with it and 60.3% without, and the careful player 90.3% and 89.1%.
- **The four events that do not come there** cost about a point of wins. The plan was measured with them.
- **Sterling Vance's winter**, over the five sets: the careful player wins 85.8% with it instead of 90.3%, and has $500 more. The learner wins 61.3% instead of 64.0%, and has $500 more. Whoever always nods wins 17.5% instead of 14.6%, and has $2,700 more.
- **The omelette** moves the wins by 0.2 points at most, measured before the grade was in the price.
- **What stands beside the orchard** moves wins by about 2 points for the learner and 1.5 for the careful player. For the learner, who wins 64.0% with nothing there: hives and sheep 65.2%, hives and shelter 62.8%, sheep and shelter 66.0%, and with patient pictures too 65.2%, 63.2% and 66.4%. Pictures alone 63.9%, and wishes granted 65.0%. For the careful player, from 90.3%: 88.8%, 90.7% and 89.5%, with pictures 88.9%, 90.6% and 89.6%, pictures alone 90.2%, wishes granted 90.2%.
- **Market days in a winter:** two in a quarter of them, three in two thirds, and four in 6 to 7 of 100.
- **What would make it easier,** tried and not taken: with eleven baskets the learner wins 78% and the careful player 96%. With a grove and a loan that are $3,000 or $4,000 smaller, the learner wins 64.4% or 64.5%. The baskets decide here, and not the money.

**Teruel**, five sets of 1,000 orchards each, with nothing beside the orchard and with its events. The players are in `tests/balance/teruel.ts`, and `teruel.test.ts` holds what the plan asks for.

| Player | Wins | Clean winters | Spoiled | Cash less debts at the end |
|---|---|---|---|---|
| Careful: reads the counts and the flies, orders traps unless the autumn was cold | 91.2% | 5.5 | 12% | $81,400 |
| The same, and never leaves a trap where it was by mistake | 95.2% | 6.1 | 10% | $85,300 |
| That one, with Mudge | 95.7% | 6.1 | 11% | $104,600 |
| The one without mistakes, orders two more traps every autumn | 96.7% | 6.4 | 9% | $83,500 |
| The one without mistakes, never orders any | 93.3% | 5.6 | 12% | $86,900 |
| Guards the best crop, moves a trap as the crop is dug | 74.2% | 4.4 | 14% | $75,300 |
| Guards the best crop, never moves a trap in winter | 73.3% | 4.4 | 14% | $74,800 |
| Goes by the counts alone, not by the flies | 67.5% | 4.4 | 16% | $70,800 |
| The same four blocks every winter | 19.9% | 2.5 | 22% | $52,900 |
| Goes round the orchard in a fixed order | 7.0% | 1.9 | 27% | $40,600 |
| Anywhere | 6.1% | 1.8 | 28% | $37,900 |
| No traps | 0% | 0.3 | 59% | −$59,000 |
| Learner: traps by the flies, and one that shows none goes beside one that shows many | 62.6% | 4.0 | 15% | $50,000 |
| Learner who reads the counts like the careful one | 83.4% | 5.2 | 12% | $55,200 |
| Learner, the same four blocks | 10.6% | 2.0 | 24% | $29,100 |
| Learner, no traps | 0% | 0.3 | 61% | −$62,000 |
| Does nothing | 0% | 0 | 0% | −$132,500 |

- **Two more traps** are a better chance to win, and no gain in money. Whoever orders them every autumn wins 96.7% instead of 93.3%, and ends with $3,400 less. The card says so.
- **A beetle year** comes in 46 of 100 runs.
- **The Lifeline** comes to 26.6% of those without traps, to 6.7% of the learners without them, and to all who do nothing. It comes to 1.1% of the others at most.
- **Tending wins nothing here, but brings more truffle.** The careful player wins 91.2% with it and 91.1% without tending and soil tests. With them they end with $3,300 more, and have a full winter in 18% of the runs and not in 13%.
- **With Mudge** the one without mistakes has a full winter in 56% of the runs, and with a hired dog in 22%. A test game at Teruel is grown by the one with Mudge.

**The pictures.** `tests/balance/photo.test.ts` has people with a camera, who see each moment and nothing of the ones to come (`hands.ts`). These are means of 1,200 orchards for each player. A visit is counted without what a better picture was paid already. The postcards are not in it, and add an eighth:

| With the camera | One visit | A whole run |
|---|---|---|
| Takes the picture at any moment, from afar | $61 | $450 |
| Steps nearer at once, then any moment | $70, and 30% drive it away | Not measured |
| Waits for a good moment, from afar | $94 | Not measured |
| Waits, and steps nearer when it is safe | $134 | $870 |

About 14 animals come in a run, and all six kinds of the place. The money is much the same for every player at Gisborne and in the Bay. Nobody wins by it: the learner and the careful player at Gisborne, and the learner and two who test in the Bay, win at most 1 point more often with it. The test fails above 3. At Manjimup, over 4,000 orchards, any moment brings $470 and patience $940, and neither the learner nor the careful grower wins more than 0.1 points more often.

**The small farm.** `tests/balance/farm.test.ts` holds its limits, with the people in `farmers.ts`. The figures here are from 12,000 orchards for each, without the smaller events, measured by hand and not part of the report. A share of wins can be off by a little under 1 point. Each cell has the wins, then the Lifeline at Gisborne or the mean money at the end in the Bay, less the loan.

| Beside the orchard | Learner, Gisborne | Careful, Gisborne | Learner, Bay | Tester, Bay |
|---|---|---|---|---|
| Nothing | 78.6%, 2% | 91.2%, 13% | 73.3%, $136,200 | 87.9%, $151,500 |
| Hives | 80.3%, 1% | 91.5%, 11% | 75.0%, $137,400 | 88.5%, $152,900 |
| Sheep | 82.4%, 2% | 91.4%, 15% | 71.7%, $135,300 | 88.1%, $152,000 |
| Shelter trees | 79.1%, 0% | 91.4%, 7% | 73.0%, $135,900 | 87.7%, $151,400 |
| Hives and sheep | 84.6%, 2% | 92.0%, 14% | 73.4%, $136,700 | 89.1%, $153,400 |
| Hives and shelter trees | 81.0%, 0% | 91.5%, 6% | 75.0%, $137,400 | 88.7%, $152,900 |
| Sheep and shelter trees | 82.9%, 1% | 91.6%, 10% | 71.3%, $135,000 | 87.9%, $151,800 |
| Pictures alone | 79.2%, 1% | 91.5%, 9% | 74.6%, $137,200 | 88.8%, $152,600 |
| Pictures, hives and sheep | 85.0%, 1% | 92.3%, 10% | 74.9%, $137,700 | 89.7%, $154,400 |
| Pictures, hives and shelter trees | 81.7%, 0% | 92.0%, 3% | 76.4%, $138,400 | 89.5%, $153,900 |
| Pictures, sheep and shelter trees | 83.5%, 0% | 91.9%, 6% | 72.9%, $136,200 | 88.7%, $152,800 |
| Hives, left alone | 80.1%, 2% | 91.3%, 13% | 73.9%, $136,700 | 87.9%, $152,000 |
| Sheep, left alone | 82.0%, 2% | 91.4%, 15% | 72.7%, $136,000 | 87.7%, $151,600 |
| Hives and sheep, left alone | 83.5%, 3% | 91.5%, 16% | 74.0%, $136,800 | 87.5%, $152,100 |
| Sheep and shelter trees, left alone | 82.5%, 1% | 91.6%, 10% | 72.4%, $135,800 | 87.6%, $151,500 |

- **It matters most to the learner at Gisborne**, who never weeds: 6.4 points with hives, sheep and pictures together. At most 7 were meant. For the learner in the Bay it is about 3 with hives, shelter trees and pictures, and 3 is the aim there. So neither has room for more.
- **For the other two it is less than 2 points.** The careful player at Gisborne needs the Lifeline less often with shelter trees: 7% instead of 13%.
- **Hives bring about $1,300 in a run**, and $1,500 behind shelter trees. Left alone they bring about $350, a little more than they cost.
- **Sheep cost the learner in the Bay** up to 2 points, because of what they tread. Left alone they are no trap: there they cost 1 point at most, as they then leave out what is weeded.

**With everything but the kitchen, which comes below**: two things on the places, patient pictures, the smaller events and the wishes. **Both games have the same events.** An empty farm without them, set against a full one with them, gives gains and losses that are not the farm's. Each row was measured for all three pairs of things, with the kind answers and with the quick ones, and with wishes granted or left alone. The figures are points of wins over the same player with an empty farm, from the worst of those cases to the best:

| Player | Nothing: wins | With everything | Meant at most |
|---|---|---|---|
| Learner, Gisborne | 78.8% | +2.8 to +6.7 | 7 |
| Careful, Gisborne | 91.4% | +0.6 to +1.1 | 3 |
| Learner, Bay | 72.7% | +0.9 to **+3.6** | 3 |
| Tester, Bay | 88.1% | +0.5 to +2.1 | 3 |
| Learner, North Canterbury | 39.9% | −1.1 to +3.9 | 7 |
| Learner with straw, North Canterbury | 49.8% | −0.8 to +4.5 | 7 |
| Buys by the outlook, North Canterbury | 83.3% | −0.3 to +0.5 | 3 |
| Learner, Manjimup | 80.7% | −0.7 to +6.1 | 7 |
| Careful, Manjimup | 86.3% | −0.7 to +0.3 | 3 |

- **The learner in the Bay is over the limit** in three cases, by 3.6, 3.5 and 3.1 points instead of 3. A figure can be off by 0.3 to 0.65, so it is about at the limit or a little above. That was accepted. The kitchen has added 0.3 since. It leaves no room there for anything more that brings money.
- **Granting wishes decides nothing.** The simulated players do what is asked with labour that is left over (`tests/balance/wishers.ts`). Against leaving them alone it is worth −1.1 to +0.7 points over 42 cases, in no clear direction.
- **At North Canterbury shelter trees do not help a learner win.** With hives beside them the learner is no better off than with an empty farm.
- **The wins with nothing** are with the kind answers, over 36,000 orchards for the learner in the Bay, 5,000 for the reader at North Canterbury, 4,000 at Manjimup and 12,000 for the others.

**The kitchen**, with the same events in both games, two things on the places, patient pictures and wishes that are granted. The players look at both sums and cook when it pays. That 40 in 100 truffles are small or torn for the learners, and 15 in 100 for the others, is a guess. Over 12,000 orchards for each player and each pair of things:

| Player | Batches in a run | Wins, with hives and sheep | Wins, with hives and shelter trees |
|---|---|---|---|
| Learner, Gisborne | 2.2 | 0.0 | +0.1 |
| Careful, Gisborne | 2.1 | 0.0 | +0.1 |
| Learner, Bay | 6.1 | +0.3 | +0.2 |
| Tester, Bay | 5.8 | +0.1 | +0.1 |
| Learner, North Canterbury | 2.1 | 0.0 | 0.0 |
| Learner with straw, North Canterbury | 2.1 | 0.0 | 0.0 |
| Buys by the outlook, North Canterbury | 2.0 | 0.0 | +0.1 |

- **It may add half a point at most**, and `tests/balance/kitchen.test.ts` holds that. In the Bay trees bear from the start, so there is something to cook in most winters. There the learner comes to +3.9 points with everything, instead of +3.6.
- **Whoever does not cook plays the same game as before.** 52 kinds of player at the four places were played 300 times each with these rules and with those before them, and every run came out the same, but for the new name in the books of what was the card "Truffle butter".

Without any events the three at North Canterbury win 41.2%, 53.4% and 84.3%. `farm.test.ts` holds the limits, with the events in both games and each limit one point wider. Two rules keep a flock from being worth more there. It grazes three blocks. And the evening card with the neighbour's sheep, which costs every block 1.5 points of roots, is dealt to whoever has sheep too. Elsewhere it is not. Without that second rule a flock was worth up to 9 points to a learner, three to five of them for keeping the card away.

**The stars**, from the same 1,200 orchards as the pictures, but without them:

| Player | Early | Full | Small |
|---|---|---|---|
| Gisborne: careful | 23% | 59% | 0% |
| Gisborne: careful, plants ten blocks | 31% | 25% | 92% |
| Gisborne: learner | 4% | 14% | 0% |
| Bay of Plenty: tests all blocks, hires a dog | 19% | 40% | 0% |
| Bay of Plenty: the same, with a dog of their own | 39% | 74% | 0% |
| Bay of Plenty: learner | 3% | 53% | 0% |
| Manjimup: careful | 52% | 43% | 0% |
| Manjimup: careful, with Mudge | 65% | 73% | 0% |
| Manjimup: careful, works on five blocks | 41% | 27% | 80% |
| Manjimup: learner | 39% | 28% | 0% |
| Quercy: careful | 24% | 35% | 0% |
| Quercy: careful, does not tend | 22% | 14% | 86% |
| Quercy: learner | 8% | 15% | 0% |
| Teruel: careful | 32% | 18% | 0% |
| Teruel: careful, neither tends nor tests the soil | Not measured | 13% | 91% |
| Teruel: learner | 3% | 13% | 0% |

At Gisborne Full and Small pull against each other. With ten blocks one run in ten brings all three. Small in the Bay needs a plan of its own, which none of these players has. The rows of Manjimup are from 3,000 orchards of their own, with events and wishes, and those of Quercy and Teruel from 5,000. Early is by the end of year 4 there, Full 22 kg sold in one winter, and Small five blocks worked on. Early is easier at Manjimup than elsewhere: by the end of year 7 hardly 1 in 100 has won, so there was nothing between. At Teruel Early is by the end of year 4, Full 53 kg of sound truffle in one winter, and Small three blocks worked on. Small is easy there, as nobody has to tend to win.

**Does irrigation pay?** On hazel, yes, unless the summers are kind. This compares cash less all debts at the end, for the careful grower with and without it, over 2,400 other seeds:

| Dry summers in years 5 to 10 | With | Without | Difference |
|---|---|---|---|
| None | $59,800 | $68,800 | -$9,000 |
| One | $64,200 | $62,200 | $2,000 |
| Two | $67,600 | $56,100 | $11,500 |
| Three or more | $72,000 | $52,300 | $19,700 |
| All runs | $66,900 | $58,200 | $8,700 |

The first row rests on about 270 runs a side, so it says little more than that irrigation then does not pay for itself.

## Publishing

**Whoever changes something that a player will notice adds a note** to `NEWS` in `src/story/news.ts`, with the day it goes live. Small mends get none, and nothing is told before it can be played.

`vite build` writes a site with relative links, so one build runs from GitHub Pages or a preview. `deploy-pages.yml` tests and publishes every push to `main`. It needs **Settings, Pages, Source: GitHub Actions** turned on once.

The same build is what the iPhone app carries. Capacitor wraps `dist` in `ios/`, with bundle id `com.brendankowitz.trufflewick`. A wrapped app never registers the service worker: it already has its own files. The **TestFlight** workflow uploads a signed build from `main` when it is started by hand. Signing material stays in the `testflight` environment and is never committed.
