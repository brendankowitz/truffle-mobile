/** The words of the fifth orchard, in Quercy. What stands in braces is filled in by whoever shows it, with money, kilograms and odds already written out. Where a number can be one, there is a line for one. The rules are in “Quercy, ready to build” in docs/plans/orchards.md. */
import type { Page } from './almanac';
import type { EventWords } from './events';
import type { Person } from './people';
import type { PlaceWords } from './places';
import type { KindWords } from './visits';

/** The village and its market. Both are made up. No village of this name was found. */
export const VILLAGE = 'Saint-Patient';

export const PLACE: PlaceWords = {
  name: 'Quercy', problem: 'Old trees, and a price nobody says aloud', locked: 'Win at Manjimup once to open this gate',
  opening: ['Quercy, in the south-west of France. The oaks have borne truffle for longer than you have known the word. They are tired now, but they still bear, from the first winter on.', 'In winter the baskets stand behind a rope in the village street, without a price. Before it drops, a buyer murmurs one. You nod, or you wait for the rope.', 'Twelve baskets well sold, and the loan cleared. A basket is well sold if you took the better of the two prices.'],
  mags: ['Quercy. The trees were older than my mother, and in a better mood.', 'I nodded at the first good price, for eight winters.', 'The unsolved bit: what did they know?'],
  endings: {
    won: { title: 'The rope is down', who: 'okafor', said: '“Twelve baskets well sold. I asked how. Somebody murmured something.”', told: 'Twelve baskets well sold, and the loan is cleared. On market days they keep a place for you behind the rope.' },
    short: { title: 'The street is swept', who: 'okafor', said: '“It is a good grove. The street and I had both hoped for a little more.”', told: 'The twelve baskets or the last of the loan did not come in time. The gate is still yours, and the oaks are in no hurry.', clear: { said: '“You owe me nothing. Not even a murmur.”', told: 'The loan is cleared, but the twelve baskets did not come in time. The gate is still yours, and the oaks are in no hurry.' } },
    fallow: { title: 'Fallow', who: 'pip', said: '“They were here before the bank. They will not notice.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. In autumn a jay hides an acorn by the gate.' },
  },
};

/** On the card of the place. The game hands a loan out as cash, so what is in hand is said as it is once the grove is paid for. What was saved elsewhere comes on top. */
export const START = 'You begin with $15,000 in hand, and any savings on top. You owe $46,000 for the grove.';

/** What the regulars say here, each at most once a run. The second market day has two of them, who do not agree. Ferris is wrong. */
export const REGULARS: readonly { readonly who: Person; readonly when: string; readonly said: string }[] = [
  { who: 'okafor', when: 'The first market day', said: '“Why does nobody write the price down?”' },
  { who: 'ferris', when: 'The second market day', said: '“A high price is a high price. Shake the hand!”' },
  { who: 'okafor', when: 'The second market day', said: '“If it is only worth that, why the hurry?”' },
  { who: 'okafor', when: 'The first basket that was not well sold', said: '“Ah. If they wrote it down, you would know.”' },
];

/** Gaston is at home here. He is retired, does not hunt, and gives his opinion of a basket by its grade. */
export const GASTON = {
  is: 'Gaston lies by the wall. He has retired, and he is well fed.',
  good: 'Gaston lifts his nose at your basket, and keeps it there.', fair: 'Gaston lifts his nose at your basket, and puts it down again.', poor: 'Gaston looks at your basket, and then at the wall.',
} as const;

/** The street before the rope drops. Each stands under its picture, so that nobody needs the picture. From the fewest baskets to the most. */
export const STREET = {
  few: { name: 'Few baskets', today: 'Few baskets today.', more: 'Most of the benches are empty.' },
  some: { name: 'Some baskets', today: 'Some baskets today.', more: 'About half of the benches are empty.' },
  many: { name: 'Many baskets', today: 'Many baskets today.', more: 'There is no room left on the benches.' },
} as const;
/** What the buyer in the grey cap murmurs. In words too it has to be plain whether it is a low offer or a high one. */
export const OFFER = {
  low: { name: 'A low offer', buyer: 'The buyer in the grey cap looks at your basket, and then along the street.', said: '“{price} a kilogram. It is not much, I know. Before the rope.”' },
  high: { name: 'A high offer', buyer: 'The buyer in the grey cap leans over the rope.', said: '“{price} a kilogram. That is a good deal. Before the rope.”' },
} as const;

export const MARKET = {
  name: 'Market day',
  /** Before the first choice of a run, and beside the count of baskets. */
  first: 'A basket is well sold if you took the better of the two prices. It has to hold at least 1 kg.',
  /** At the top of every market day. How many a winter will have is not known beforehand, so it is not said. The second is for more than twelve. */
  top: { so: 'Market day {day} this winter · {count} of 12 well sold', over: 'Market day {day} this winter · {count} well sold' },
  holds: 'Your basket holds {kg} kg.', small: 'That is under 1 kg, so it does not count towards the twelve.',
  /** Under `holds`, where something in the basket does not go behind the rope: what is past its best, unripe or the wrong truffle. Nobody buys it here, and the basket is empty after every market day. Not where it is under 50 g. */
  beside: 'Another {kg} kg is not fit for the rope. Nobody pays for it, and it is gone after today.', /** In place of `empty`, where that is all there is in the basket. */ unfit: 'The {kg} kg in your basket is not fit for the rope, so today you only watch. Nobody pays for it, and it is gone after today.', /** In the Kennel, where the market day may be another morning. */ besides: 'Another {kg} kg is not fit for the rope. Nobody pays for it, and it does not keep.', /** The same at the Kennel, where there is no market day yet. */ left: 'The basket holds only {kg} kg that is not fit for the rope. Nobody pays for it, and it does not keep.',
  /** For whoever does not see the button over the land that shows what is in the basket. */ basket: 'Basket, {kg} kg. Last market day now, or keep it',
  /** On going to the last market day of a winter by choice, where there are hunts left. */ next: 'There is a market day after one more hunt. Go today, and it is the last one this winter, with no more hunts after it.',
  /** Nothing was dug since the last one. There is nothing to choose, but the street and the rope can still be seen. */
  empty: 'Your basket is empty, so today you only watch.', watch: 'Watch the rope',
  nod: { label: 'Nod', does: 'Sold now, for {money}' },
  wait: { label: 'Wait for the rope', does: 'Sold at what the rope brings. Nobody knows that yet' },
  /** After it, whatever was chosen. The first line for whoever waited, the second for whoever nodded or only watched. */
  rope: { waited: 'The rope drops. It brings {rope} a kilogram. You were offered {price}.', nodded: 'The rope drops. It would have brought {rope} a kilogram. You took {price}.', watched: 'The rope drops. It brings {rope} a kilogram. The offer was {price}.' },
  got: '{money} for the basket.',
  /** The two prices side by side, once the rope is down. In a winter that was sold beforehand his price stands in place of the offer. */
  boxes: { offer: 'The offer', rope: 'The rope', sterling: 'Sterling’s price', each: '{price} a kilogram' },
  /** On a box. “Took” is on the one that the basket went for, and on neither if there was no basket. His has “agreed” instead. “Better” is on the higher one, taken or not. Where both are the same to the dollar, it is on neither, and “same” stands under them. */
  marks: { took: 'You took it', agreed: 'Agreed beforehand', better: 'Better', same: 'Both prices are the same.' },
  well: 'Well sold.', /** Where it was the wrong one of the two. */ nodded: 'Not well sold: the rope was better.', waited: 'Not well sold: the offer was better.', /** Where it was the right one, but in a basket too small to count. */ light: 'The better price, but under 1 kg it does not count.', /** Too small as well, where neither was better. */ even: 'Both the same, but under 1 kg it does not count.', /** Where the basket was empty. */ only: 'You only watched today.',
  goal: '{count} of 12 baskets well sold', /** Once there are more. */ over: '{count} baskets well sold, and twelve were enough', done: 'That was the twelfth.', /** The baskets are there, and the loan is not cleared. */ owes: 'Twelve baskets are well sold. Now clear the loan.',
  /** Where somebody ends the season and there is still truffle in the basket. The first is said before the choice. The second comes after the rope, as the season has not ended by that. */
  ends: { /** On the button that ends the season, at the first tap. */ sure: 'Market day first?', first: 'There is still truffle in your basket, so there is one more market day before the season ends.', after: 'That was the last market day of this winter. End the season when you are ready.', /** In the Kennel, with truffle in the basket and no more hunts. */ hint: 'Take the basket to market now, or End season opens the last market day first.' },
  /** Closes the page after the rope. */ button: 'Go on',
  /** In a winter that was sold beforehand. */
  fixed: 'Sterling has this winter’s baskets. {money} for this one, at his price.', /** In place of the lines under `rope`. */ fixedRope: 'The rope drops. It brings {rope} a kilogram. Sterling pays {price}.',
} as const;
/** What has to be done here, wherever the game says it: in the letter, in the header, and in what Ms Okafor says. */
export const GOAL = {
  letter: 'Twelve baskets well sold, over all winters together, and the loan paid back.',
  head: { so: 'Well sold {count} of 12', over: 'Well sold {count}' },
  cleared: { line: 'Twelve baskets are well sold. Now clear the loan: {money}.', more: 'That is all that is missing. You can do it at the Bank.' },
  best: 'Best winter, sold', all: 'Sold in all', soFar: 'Best winter so far, sold, {kg} kg', nothing: 'Nothing sold yet',
} as const;
/** After the harvest. */
export const AFTER = {
  days: { none: 'No market day this winter.', one: 'One market day.', more: '{count} market days.' },
  well: { none: 'No basket well sold.', one: 'One basket well sold.', more: '{count} baskets well sold.' },
} as const;

/** On the card of a block whose oaks stood there from the start, and not of one that was planted anew. It gives no number and no levels, as nobody measures how tired a tree is. */
export const OLD = { name: 'Old oaks', line: 'These oaks are old and tired, and bear less than they did. Weeding and pruning them every year keeps them from tiring further.' } as const;
/** Weeding and pruning goes on under its usual name. This is what it does here besides. */
export const PRUNE = { does: 'The old oaks get no more tired this year', more: 'Dead wood comes out and light comes in. It does not make them young again.' } as const;

/** Nothing is said in years 0 to 2, nor once there has been a gale. Else the three outlooks of an autumn, from the least likely gale to the likeliest. `odds` is how the rules have to come out in words. */
export const WIND = {
  calm: { name: 'calm', odds: '1 in 50', pip: '“Smoke goes straight up. I have nothing to add.”' },
  about: { name: 'unsettled', odds: '1 in 8', pip: '“The old limbs creak. They have creaked before, and they were right once.”' },
  gale: { name: 'gale warning', odds: '2 in 5', pip: '“I do not like this one. I would prop the heavy limbs.”' },
} as const;
export const FORECAST = { card: 'Wind: {outlook}. A gale before the harvest: {odds}.' } as const;
export const PROPS = {
  label: 'Prop the old limbs', does: '1 labour and $800. If a gale comes, it breaks limbs in 3 blocks and not 13, and clearing up costs $2,000 and not $9,000',
  more: 'You set props under the heavy limbs on the windward side, and take out the dead wood. They hold for this autumn.',
  done: 'The old limbs are propped for this autumn.',
} as const;
/** The evening after the gale. Nobody jokes here, nobody is blamed, and what is first is that nobody was hurt. */
export const EVENING = {
  title: 'After the gale', who: 'pip', /** On the page of the season, in place of the weather. */ season: 'The morning after',
  said: '“Nobody was out in it, and everybody is well, on two legs and on four. An oak that loses a limb is not a dead oak.”',
  told: 'The gale came over the woods in the night. It is quiet now.', /** Where nothing was hit. The bill stays, as clearing up is for the land. */ bare: 'No tree stood on the windward side, so none was broken.',
  hit: 'It broke limbs in {blocks} on the windward side.', /** After that, unless it is none. */ props: 'The props kept it from {saved} more.',
  bill: 'Clearing up costs {money}.',
  /** Only where a block was hit. */
  next: 'A block that was hit bears nothing this winter. If it has been weeded this year when the winter ends, it can bear again in the next.',
  button: 'Go on',
} as const;
/** On a block that was hit, and on the list of blocks. What is done says “weeded” and no more, as sheep weed too and do not prune. */
export const BROKEN = {
  name: 'Broken limbs', now: 'It bears nothing this winter.',
  untended: 'Weed and prune it before the winter ends, or it bears nothing next winter either.', tended: 'It has been weeded this year, and can bear again next winter.',
  /** In the second winter without a crop. */
  still: 'Nobody weeded it in the year of the gale. It bears nothing this winter either.',
} as const;
/** In the ledger. */
export const TALE = 'A gale came over the woods. Everybody is well. There is clearing up to pay for.';

/** “What the ground knew”: the market and the gale, beside what is said of the poorest block. */
export const KNEW = {
  market: {
    title: 'The rope',
    /** One line for each kind of street there was: its name, the days, how often they waited, how often the rope was better. Days without a basket, and a winter that was sold beforehand, are left out. */
    days: { one: '{street}: one market day.', more: '{street}: {count} market days.' }, waits: { none: 'You never waited.', one: 'You waited once.', two: 'You waited twice.', more: 'You waited {count} times.' }, rope: { none: 'The rope was never better.', one: 'The rope was better once.', two: 'The rope was better twice.', more: 'The rope was better {count} times.' },
    /** `two` is for exactly two. */
    /** Nodded to a high offer, and the rope was better. Not where it is none. */
    high: { one: 'Once you nodded to a high offer, and the rope was better.', two: 'Twice you nodded to a high offer, and the rope was better.', more: '{count} times you nodded to a high offer, and the rope was better.' },
    short: { one: 'You were one basket short of twelve.', more: 'You were {count} baskets short of twelve.' }, met: 'You had your twelve baskets all the same.',
    could: 'With few baskets, wait. With many, nod. In between, listen to the offer: a high one is a reason to wait. It is right about two times in three.',
  },
  gale: {
    title: 'The gale', was: 'The forecast in autumn was “{outlook}”: {odds}.',
    /** Both only where it is more than none. */
    props: 'There were props, and they saved {blocks}.', none: 'There were no props. They would have saved {blocks}.',
    /** Instead of those two, where it is none. */
    few: { props: 'There were props. Too few trees stood there for them to save one, but clearing up cost $2,000 and not $9,000.', none: 'There were no props. Too few trees stood there for them to save one, but clearing up would have cost $2,000 and not $9,000.' },
    /** Only where it came out of a calm autumn. */
    luck: 'Bad luck. One in fifty.', could: 'The forecast in autumn gives the odds. Props pay when they are bad.',
  },
} as const;
/** The end of a run: what is not so here in the words for every other place. */
export const OLD_CAUSES = {
  thin: { was: 'The oaks were old, and for years nobody weeded or pruned here.', could: 'Weeding and pruning keeps them from getting worse. What they have lost does not come back here.' },
  dry: { was: 'The summer was too dry. What should have swollen, shrivelled.', could: 'Nobody sells pipes here. A rain tank helps for one summer, when there is one to be had.' },
  broken: { was: 'The gale broke limbs here, and nothing grew in the winter after it.', could: 'With props set in autumn, a gale breaks limbs in 3 blocks and not 13. A block that is weeded in the year of the gale can bear again the next winter.' },
} as const;
/** The same for trees that were planted here, where the words for every other place are wrong. Nobody has to wait for lime on this ground. */
export const NEW_CAUSES = {
  young: { was: 'The trees were still too young to bear.', could: 'The only cure was planting sooner. This ground needs no lime, so they could go in on the first day, once the old ones were out.' },
  dry: OLD_CAUSES.dry, broken: OLD_CAUSES.broken,
} as const;
/** What each star is for here. */
export const STARS = { early: 'Won by the end of year {year}', full: '{kg} kg sold in one winter', small: 'Won with no more than {blocks} limed, weeded, given spores or cleared by then' } as const;

type Told = Omit<EventWords, 'who'> & { readonly who: Person | 'sterling'; readonly label: 'true' | 'inspired' };
/** It only explains the first market day, so there is one button and nothing to choose. */
export const WHISTLE = {
  title: 'The whistle', who: 'trevor', label: 'true',
  told: ['“You can look. You can murmur. You can’t buy. It’s like a museum, with truffles.”', `Market day in ${VILLAGE}. The baskets stand on low benches behind a rope, each with a cloth in it, and none has a price. At the whistle the rope drops.`],
  button: 'Stand behind the rope',
  truth: `At Lalbenque, in the Lot, the winter truffle market begins like this: a whistle, and the rope drops. Before that, buyers and sellers settle their prices in low voices. ${VILLAGE} is made up, and so is the buyer in the grey cap.`,
} as const;
/** The short page before the second market day of a run. What the two of them say is in REGULARS. */
export const SECOND = { title: 'Two opinions', told: 'Ferris and Ms Okafor have come along. They do not agree.', button: 'Look at the street' } as const;
export const EVENTS: Readonly<Record<'omelette' | 'winter', Told>> = {
  omelette: {
    title: 'The giant omelette', who: 'ferris', label: 'true',
    told: ['“I have counted the eggs. I had to stop. It was becoming personal.”', 'It is July, and the village cooks one omelette for everybody, with truffle in it. Yours comes out of a jar, as ours is not ripe before winter.'],
    choices: [{ label: 'Help to stir', does: 'One labour. Reputation up' }, { label: 'Bring your own fork', does: 'Costs nothing' }],
    outcomes: { stirred: 'The spoon is as long as an oar. By the end you know everybody at the pan, and how each of them would have done it.', ate: 'You eat standing up, beside somebody who has come every year and still will not say what the secret is.' },
    truth: 'Every July they cook a giant omelette with truffle in it at Lalbenque. That ours comes out of a jar is our guess, and the length of the spoon is ours too.',
  },
  winter: {
    title: 'A price for the winter', who: 'sterling', label: 'inspired',
    told: ['“You are paying for suspense. I sell sleep.”', 'Aurum Ground Holdings would like the whole of the coming winter, basket by basket, at one price. The man has brought his own pen.'],
    choices: [{ label: 'Take it', does: 'The money is sure: 90% of what truffle is worth this winter. You are not asked on market days. A basket is well sold only if the rope brings less' }, { label: 'Show him the street', does: 'Costs nothing. You sell your baskets yourself' }],
    outcomes: { taken: 'He writes down the price, and that is all he writes down. This winter somebody else will stand behind the rope.', refused: 'He looks along the empty street for a while. “And people do this in the cold?” he says.' },
    truth: 'Sterling, his firm and his offer are made up. That people would like to know a price beforehand is not.',
  },
};

/** The wrong truffle, in place of its choices and outcomes elsewhere. It can only come from trees that were planted here. Nobody behind the rope buys it for what it is, and no broker or restaurant is there. Only what is different stands here, the choices by their number. The rest is so here too. */
export const WRONG: { readonly choices: Readonly<Record<number, EventWords['choices'][number]>>; readonly outcomes: EventWords['outcomes'] } = {
  choices: { 0: { label: 'Say what it is', does: 'It brings nothing, as nobody here buys it. Reputation up' }, 2: { label: 'Say nothing', does: 'It goes in with the rest, at the same price, if nobody looks closely' } },
  outcomes: {
    honest: 'You lay it beside the basket and say what it is. Nobody buys it, but one grey cap is lifted. Word of it gets round.',
    caught: 'A buyer cuts one open in the street. The truffle goes in the bin, $1,500 goes back with an apology, and the word goes round.',
  },
};
/** Older words that are not so here. */
export const HERE = {
  /** A storm's bill, in an ordinary stormy spring or autumn, so that nobody takes it for the gale that is foretold. The sum follows, and “to mend”. The second is for the evening of that gale. */
  storm: { alone: 'A stormy night. Branches down, and a gate off.', besides: 'The wind took a gate as well.' },
  /** What Dr Pip says to whoever taps, while trees are not weeded. */ tend: 'Weed and prune once a year. In a year in which they are looked after, the old oaks get no more tired.',
  /** On the page of the first truffle, in place of its last line. */ first: 'The oaks have done this for longer than you have known the word. This is the first one of yours.',
  /** Below what the shelter trees do elsewhere. They halve the bill of an ordinary stormy season, and not that of the gale. */ shelter: 'Here that is the bill of a stormy night. They do nothing against the gale, and its bill stays whole.',
  /** Below what the sheep do elsewhere. What they graze counts as weeded. */ sheep: 'Old oaks that they weed tire no further that year, and bear again sooner after a gale.',
} as const;

/** For the Almanac. “In this game” says what is ours. */
export const PAGES: Readonly<Record<'rope' | 'grove' | 'prune' | 'gale', Page>> = {
  rope: {
    title: 'Before the rope', text: ['At the truffle market of Lalbenque the baskets stand behind a rope, without a price. Before it drops, the first buyers choose their baskets, talk about the price with the sellers, and agree.', 'A basket is sold whole. Officially nobody knows the price.'],
    source: { name: 'French inventory of living heritage', url: 'https://www.culture.gouv.fr/fr/Media/Medias-creation-rapide/La-culture-de-la-truffe-noire-du-Quercy-a-Lalbenque.pdf' }, game: `${VILLAGE}, its buyer and all the prices are ours. So is what a street full of baskets does to the price of that day, and that a high offer hints at a better rope. We found no source for either.`,
  },
  grove: {
    title: 'Three hundred tonnes', text: ['Around 1900 the Lot, the part of France that Lalbenque lies in, gave about 300 tonnes of truffle a year. Now it gives about 3.', 'A tree there bears after 5 to 10 years, and goes on for 10 to 20.'],
    source: { name: 'French inventory of living heritage', url: 'https://www.culture.gouv.fr/fr/Media/Medias-creation-rapide/La-culture-de-la-truffe-noire-du-Quercy-a-Lalbenque.pdf' }, game: 'How fast our oaks tire is ours. No pipes are sold here, and that is our choice too: the old growers advised against watering, but today some groves are watered, and often bear more for it.',
  },
  prune: {
    title: 'Cut back', text: ['A forestry leaflet from the south of France advises keeping a truffle grove open, with the trees over 40 to 60% of the ground. Without care the crop probably falls.', 'A tree that is cut to the ground in March or November shoots again, and its roots become young.'],
    source: { name: 'CRPF Languedoc-Roussillon, on truffle groves', url: 'https://ofme.org/documents/Sylvi/FicheTK_CRPF-LR_Sylviculture-truffiere.pdf' }, game: 'Here weeding and pruning only keeps an oak from getting more tired. You cannot cut one to the ground, and the leaflet does not say how long it takes to bear again.',
  },
  gale: {
    title: 'January 2009', text: ['On 24 January 2009 a great storm, called Klaus, crossed the south-west of France. It did great damage in the woods.'],
    source: { name: 'Wikipedia, on Cyclone Klaus', url: 'https://en.wikipedia.org/wiki/Cyclone_Klaus' }, game: 'We found nothing on what a gale does to a truffle grove. The odds, the damage, the bill, the props and the time to mend are all ours, and a gale is far likelier here than on a real farm. For real advice, ask the weather service.',
  },
};
/** The wild animals that are new here. The lizard is shown from spring to autumn only. */
export const ANIMALS: Readonly<Record<'jay' | 'squirrel' | 'deer' | 'robin' | 'owl' | 'lizard', KindWords>> = {
  jay: { name: 'Jay', a: 'a jay', doing: 'Pushing an acorn into the grass', on: 'ground', fact: 'It buries acorns to eat in winter. Some of them grow, and so it has planted oaks far and wide.', source: { name: 'Wikipedia, on the Eurasian jay', url: 'https://en.wikipedia.org/wiki/Eurasian_jay' } },
  squirrel: { name: 'Red squirrel', a: 'a red squirrel', doing: 'Holding a nut in both paws', on: 'branch', fact: 'It does not hibernate. It stores nuts and acorns, and sometimes a fungus, up in a tree.', source: { name: 'Wikipedia, on the red squirrel', url: 'https://en.wikipedia.org/wiki/Red_squirrel' } },
  deer: { name: 'Roe deer', a: 'a roe deer', doing: 'Listening, with one foot up', on: 'ground', fact: 'It keeps to the woods by day, and comes out into the open at night and in the half-light.', source: { name: 'Wikipedia, on the roe deer', url: 'https://en.wikipedia.org/wiki/Roe_deer' } },
  robin: { name: 'Robin', a: 'a robin', doing: 'Singing', on: 'branch', fact: 'It sings in winter too. It comes close to people who dig, for what they turn up. Here it watches your dog.', source: { name: 'Wikipedia, on the European robin', url: 'https://en.wikipedia.org/wiki/European_robin' } },
  owl: { name: 'Little owl', a: 'a little owl', doing: 'Staring back', on: 'post', fact: 'It often sits in full view by day, and nests in holes in trees, walls and old buildings.', source: { name: 'Wikipedia, on the little owl', url: 'https://en.wikipedia.org/wiki/Little_owl' } },
  lizard: { name: 'Ocellated lizard', a: 'an ocellated lizard', doing: 'Lying on a warm stone', on: 'ground', fact: 'One of the largest of its family, 30 to 60 cm with its tail. It has bright blue spots along its sides.', source: { name: 'Wikipedia, on the ocellated lizard', url: 'https://en.wikipedia.org/wiki/Ocellated_lizard' } },
};
