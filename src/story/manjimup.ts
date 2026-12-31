/** The words of the fourth orchard, Long Timber. The place is imagined, and the code calls it `manjimup`, after the real town near by. What stands in braces is filled in by whoever shows it, with money, kilograms and odds already written out. The rules are in “Manjimup, ready to build” in docs/plans/orchards.md. */
import { BOX as RULES, FIRE as DANGER, PLACES } from '@game/content';
import type { Page } from './almanac';
import type { EventWords } from './events';
import type { Person } from './people';
import type { PlaceWords } from './places';
import type { KindWords } from './visits';

const dollars = (sum: number): string => `$${sum.toLocaleString('en')}`, [UNPREPARED, PREPARED] = DANGER.bill, { cash, loan } = PLACES.manjimup;

/** Met here alone, in one event. So he is not among the people of people.ts, who are everywhere: see speakers.ts. */
export const STERLING = { name: 'Sterling Vance', job: 'Aurum Ground Holdings' } as const;

export const PLACE: PlaceWords = {
  name: 'Long Timber', problem: 'Easy ground, and a plane to catch', locked: 'Win in North Canterbury once to open this gate',
  opening: ['Long Timber lies among the tall trees in the south-west of Western Australia. Truffle is not hard to grow there. The trees went in two years ago, and the ground is limed.', 'The buyers are overseas, and a truffle that is out of the ground does not wait. After each morning of the harvest you choose: send the box, or fill it first.', 'Behind row A, by the van, the forest begins. From year 3 on, look at its forecast each spring.'],
  mags: ['Long Timber. Easy ground, once it is limed. I grew more than I could sell.', 'I had a cool room, and thought I had time.', 'The unsolved bit: how do you hurry something that took five years?'],
  endings: {
    won: { title: 'A hundred kilograms', who: 'okafor', said: '“One hundred kilograms, by air. I have filed the receipts under birds.”', told: '100 kg have flown, and the loan is cleared. Where they land it is summer, and somebody is grating your winter over an egg.' },
    short: { title: 'The plane has left', who: 'okafor', said: '“It is a good orchard. It is a little behind its own truffles.”', told: 'The 100 kg or the last of the loan did not come in time. The gate is still yours, and the box is clean and dry.', clear: { said: '“You owe me nothing. I looked for something, out of habit.”', told: 'The loan is cleared, but 100 kg did not fly in time. The gate is still yours, and the box is clean and dry.' } },
    fallow: { title: 'Fallow', who: 'pip', said: '“The lime wears off. The trees do not hold it against you.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. By spring there is grass in the tracks of the van.' },
  },
};

/** For the card that opens the place. The bank hands the loan out at once, and what was saved elsewhere comes on top. */
export const START = `You begin with ${dollars(cash + loan)} in hand, and any savings on top. ${dollars(loan)} is borrowed.`;
/** A Season Card that does something else here than at every other place. The others are as true here. */
export const CARDS = { chef: { does: `Every box you fly brings ${String(Math.round((RULES.chef - 1) * 100))}% more until winter is out` } } as const;

/** What the regulars say here, each at most once a run. */
export const REGULARS: readonly { readonly who: Person; readonly when: string; readonly said: string }[] = [
  { who: 'ferris', when: 'The first spring', said: '“I drove. In the old blue van. I am sure that it could have flown.”' },
  { who: 'okafor', when: 'The first flight', said: '“A thousand dollars, for a box I could carry.”' },
];

export const BOX = {
  name: 'The box',
  /** Before the first choice of a run. */
  first: 'Ripe truffle goes into the box, and shrinks while it waits. A flight costs {flight}, however full the box is. Only what flies counts towards the 100 kg.',
  morning: 'Morning {morning} of {mornings}', holds: 'In the box: {kg} kg.', empty: 'The box is empty.',
  rate: 'Today they pay {price} a kilogram.', tomorrow: 'Nobody knows what they will pay next week.',
  /** While something is promised that has not flown yet. */
  promised: 'The next {kg} kg go to the restaurant, at the full price.',
  sum: 'Waiting costs about {waiting}. A flight costs {flight}.',
  send: { label: 'Send it', does: '{money}, with the flight and the washing paid', /** The flight costs more than the box brings. */ loses: 'Costs you {money}: the box brings less than it takes to send it' },
  fill: { label: 'Fill it first', does: 'What is in it now will be {kg} kg by next week' },
  /** When it goes by itself: why, and then whether it flew or was sold here. */
  alone: { last: 'That was the last morning.', labour: 'There is no labour left for another morning.', ended: 'The harvest is over.', /** After one of these, where it flew only because the goal lacked no more than it held. */ goal: 'With this box the 100 kg are complete, so it flew, though it would have brought more at home.' },
  sent: 'The box is on its way. {kg} kg have flown.', sold: 'It was not worth a flight. At home they pay half of what the other buyers abroad do: {money}, with the washing paid. That does not count towards the 100 kg.', waited: 'A week in the box: {before} kg have become {after} kg.',
  goal: '{kg} of 100 kg flown',
} as const;
/** After the harvest. Each line only where its number is not nothing. */
export const AFTER = {
  dug: 'Dug {kg} kg.', flown: 'Flown {kg} kg.', home: 'Sold at home {kg} kg.', lost: 'Lost to waiting {kg} kg.', soft: 'Soft and thrown away {kg} kg.', /** What never goes into the box. */ beside: 'Past its best, unripe or the wrong truffle, and sold beside the box, {kg} kg.',
  /** The money before any costs. */
  flights: { none: 'No flight this winter.', one: 'One flight. The box sold for {money}, before costs.', more: '{count} flights. The boxes sold for {money}, before costs.' },
} as const;

/** Nothing is said in years 0 to 2, nor once there has been a fire. Else the three outlooks of a spring, from the least likely fire to the likeliest. `odds` is how the rules have to come out in words. */
export const FOREST = {
  quiet: { name: 'quiet', odds: '1 in 50', pip: '“Damp underfoot. I would still look up now and then.”' },
  dry: { name: 'dry', odds: '1 in 8', pip: '“The leaves crackle. That is not a forecast, but it is not nothing.”' },
  weather: { name: 'fire weather', odds: '2 in 5', pip: '“I do not like this one. I would clear the edge.”' },
} as const;
export const FORECAST = { card: 'Forest: {outlook}. A fire this summer: {odds}.' } as const;
export const STRIP = {
  label: 'Clear a strip', does: '1 labour and $1,000. If a fire comes, it scorches up to 3 blocks and not up to 10, and repairs cost $2,000 and not $8,000',
  more: 'You mow the edge towards the forest, behind row A, and clear it down to the soil. It lasts for this summer.',
  done: 'The strip is clear for this summer.',
} as const;
/** The evening of the fire. Nobody jokes here, nobody is blamed, and what is first is that everybody is well. */
export const FIRE = {
  title: 'After the fire', who: 'pip',
  said: '“Everybody is well, on two legs and on four. The rest is wood and soil, and we can work on that.”',
  told: 'Late in the summer, lightning set the forest alight, and the fire came as far as your land. It is out now.', /** Where nothing was hit. The bill stays, as repairs are for the land. */ bare: 'No tree stood on the side of the van, so none was scorched.',
  hit: 'It scorched {blocks} on the side of the van.', /** After that, unless it is none. */ strip: 'The strip kept it from {saved} more.',
  bill: 'Repairs cost {money}.',
  /** Only where a block was hit. */
  next: 'A scorched block has lost some of its fungus, and bears nothing this winter.', /** After that, while there is a winter after. */ again: 'If it is tended this year, it can bear again in the winter after.',
  button: 'Go on',
} as const;
/** On a scorched block, and on the list of blocks. */
export const SCORCHED = {
  name: 'Scorched', now: 'It bears nothing this winter.',
  untended: 'Tend it this year, or it bears nothing next winter either.', tended: 'It has been tended, and can bear again next winter.',
  /** In the second winter without a crop. */
  still: 'Nobody tended it in the year of the fire. It bears nothing this winter either.',
} as const;
/** In the ledger. */
export const TALE = 'A fire came out of the forest as far as your land. Everybody is well. There are repairs to pay for.';

/** “What the ground knew”: the box and the fire, beside what is said of the poorest block. */
export const KNEW = {
  box: {
    title: 'The box', was: 'Waiting cost {kg} kg in all.', none: 'Nothing was lost to waiting.',
    /** By how many were missing in the end. */
    enough: 'You were {short} kg short of 100. Flown sooner, what was lost to waiting would have been enough.', less: 'You were {short} kg short of 100, and that is more than waiting cost.', home: 'You sold {kg} kg at home, which did not count.', met: 'You had your 100 kg all the same.',
    could: 'Each morning the box shows what waiting costs, beside the price of a flight. Send it once waiting costs more.',
  },
  fire: {
    title: 'The fire', was: 'The forecast in spring was {outlook}: {odds}.',
    /** Both only where it is more than none. */
    strip: 'There was a strip, and it saved {blocks}.', none: 'There was no strip. One would have saved {blocks}.',
    /** Where it is none, as only a few trees stood there. The bill is another all the same. */
    few: { strip: `There was a strip. Too few trees stood there for it to save one, but repairs cost ${dollars(PREPARED)} and not ${dollars(UNPREPARED)}.`, none: `There was no strip. Too few trees stood there for it to save one, but repairs would have cost ${dollars(PREPARED)} and not ${dollars(UNPREPARED)}.` },
    /** Only where it came out of a quiet forest. */
    luck: 'Bad luck. One in fifty.', could: 'The forecast in spring gives the odds. A strip pays when they are bad.',
  },
} as const;
/** The end of a run: what is not so here in the words for every other place. */
export const LIMED_CAUSES = {
  sour: { was: 'The lime had worn off, and the fungus shrank back.', could: 'This ground is sour by nature. A $25 soil test shows how far the lime has gone, and a top-up puts it back.' },
  young: { was: 'The trees were too young.', could: 'The only cure was planting sooner. The trees that stood here had two years’ start on them.' },
} as const;

/** In the ledger, in a wet winter after the soft ones were only sorted. */
export const ROT = 'It was a wet winter, and a twentieth of the ripe truffle was soft again.';
/** What each star is for here. Only what has flown fills the second. */
export const STARS = { early: 'Won by the end of year {year}', full: '{kg} kg flown in one winter', small: 'Won with no more than {blocks} limed, weeded, given spores or cleared by then' } as const;

type Told = Omit<EventWords, 'who'> & { readonly who: Person | 'sterling'; readonly label: 'true' | 'inspired' };
export const EVENTS: Readonly<Record<'soft' | 'labrador' | 'ten', Told>> = {
  soft: {
    title: 'The soft ones', who: 'pip', label: 'inspired',
    told: ['“I can tell you what helps. I cannot tell you why. That should worry you less than it worries me.”', 'Some of the truffles near the top of the soil have gone soft. You can find them without a dog, and wish that you had not.'],
    choices: [{ label: 'Loosen the soil between the rows', does: 'One labour. You lose a twentieth of this winter’s ripe truffle, and none in later winters' }, { label: 'Sort harder', does: 'You lose a tenth of this winter’s ripe truffle, and a twentieth again in each wet winter' }],
    outcomes: { loosened: 'Up one row and down the next, not too near the trees. Dr Pip writes down everything, including the weather.', sorted: 'Two buckets. One of them goes a long way from the house.' },
    truth: 'Your soft ones are made up, but the rot is real. In 2011 it was believed to take more than a third of Australia’s truffles. In a trial, loosening the soil between the rows halved it, and nobody could say quite how. That it ends the rot for good is ours.',
  },
  labrador: {
    title: 'The labrador’s find', who: 'trevor', label: 'true',
    told: ['“They’re saying you buried it yourself. I told them you’d never dig that neatly.”', 'A labrador has found one of 168 g. By noon the whole town has heard of it, and half of the town has a theory.'],
    choices: [{ label: 'Weigh it in public', does: 'One labour. Reputation up' }, { label: 'Let them talk', does: 'Costs nothing' }],
    outcomes: { weighed: 'On the scales in the hall, with everybody leaning in. 168 g. Somebody asks to see it again, and it is still 168 g.', talked: 'They talk until there is something else to talk about. The labrador has no comment.' },
    truth: 'Near Manjimup, in 2003, a labrador found a truffle of 168 g. Of the first one found there that year, people whispered that it had been brought in and planted. Whether both were the same truffle we could not find out. The scales in the hall are ours.',
  },
  ten: {
    title: 'Ten years of yours', who: 'sterling', label: 'inspired',
    told: ['“You wait for trees. I buy waiting.”', 'Aurum Ground Holdings has sent a man. His shoes are clean, and he does not look at the trees. He offers cash today for a tenth of what every flight brings from here on.'],
    choices: [{ label: 'Take it', does: '{cash} now. A tenth of what each flight brings goes to him, and that may well come to {worth}. All of it still counts towards the 100 kg' }, { label: 'Show him the gate', does: 'Costs nothing' }],
    outcomes: { taken: 'He signs without asking what is in the ground. He is gone before the kettle has boiled.', refused: '“It’s a very nice gate,” he says. He has another orchard at three.' },
    truth: 'Sterling Vance, his firm and his offer are made up. The trouble that he lives on is not: an orchard costs money for years before it pays.',
  },
};

/** For the Almanac. “In this game” says what is ours. */
export const PAGES: Readonly<Record<'box' | 'rot' | 'fire' | 'south', Page>> = {
  south: {
    title: 'Winter in June', text: ['Western Australia grows about 80% of the country’s truffles. In 2022 it sent 8.7 tonnes of them overseas.', 'The harvest there runs from about May to September, when it is summer in Europe and North America.'],
    source: { name: 'Government of Western Australia, 2023', url: 'https://www.wa.gov.au/government/media-statements/Cook-Labor-Government/Supporting-WA\'s-truffle-industry-to-unearth-market-opportunities--20230624' }, game: 'Long Timber, its numbers and its people are made up. The months are from a report by SBS News in 2014.',
  },
  box: {
    title: 'A week, or ten days', text: ['Fresh truffle normally keeps for only 7 to 10 days, and loses its scent in that time.'],
    source: { name: 'Journal of Fungi, 2024', url: 'https://www.mdpi.com/2309-608X/10/5/354' }, game: 'Here a box waits for a week at a time, and loses a fifth of its weight. Real growers do not wait like that. The price of a flight is ours, and so are the rates.',
  },
  rot: {
    title: 'The soft ones', text: ['In 2011 rot was believed to take more than 35% of Australia’s truffles in a year. Those in the top 5 cm of the soil were over three times as likely to rot as those below.', 'In a trial, working the soil between the rows halved the rot. How it helps was not clear.'],
    source: { name: 'Murdoch University, 2011', url: 'https://researchportal.murdoch.edu.au/esploro/outputs/conferencePresentation/Trouble-in-the-truffi%C3%A8re-Investigating-the/991005544615507891' }, game: 'Here it is a tenth at most, and loosened soil ends it for good. Both are ours.',
  },
  fire: {
    title: 'After a fire', text: ['Researchers followed Australian orchards, most of them apple, for three to four seasons after bushfires. Trees that had only felt the heat had recovered by the second season. Where the fire had smouldered, trees died.'],
    source: { name: 'Hort Innovation, AS19002', url: 'https://www.horticulture.com.au/information-hub/our-projects/project-reports/as19002' }, game: 'We found nothing on fire in a truffle orchard. The odds, the damage, the bill, the strip and the time to mend are all ours, and the odds are far higher than on a real farm. For real advice, ask the fire service.',
  },
};
/** The wild animals that are new here. The kingfisher, which comes in spring and summer only, and the harrier have their words already. */
export const ANIMALS: Readonly<Record<'parrot' | 'kangaroo' | 'quenda' | 'wren', KindWords>> = {
  parrot: { name: 'Red-capped parrot', a: 'a red-capped parrot', doing: 'Picking the seeds out of a capsule', on: 'branch', fact: 'It lives only in the south-west of Western Australia. With its long bill it picks the seeds out of the large, woody capsules of a eucalypt called marri.', source: { name: 'Birds in Backyards', url: 'https://www.birdsinbackyards.net/species/Purpureicephalus-spurius' } },
  kangaroo: { name: 'Western grey kangaroo', a: 'a western grey kangaroo', doing: 'Grazing', on: 'ground', fact: 'It rests in the shade by day, and comes out to graze from late afternoon to early morning.', source: { name: 'Western Australia’s parks service, Fauna Note 29', url: 'https://library.dbca.wa.gov.au/static/Journals/082168/082168-29.pdf' } },
  quenda: { name: 'Quenda', a: 'a quenda', doing: 'Digging, with its nose in the hole', on: 'ground', fact: 'A small bandicoot. It digs cone-shaped holes for food, much of it wild fungi that grow underground as truffles do, and it carries their spores about. It leaves yours alone.', source: { name: 'Nature Conservation Margaret River Region', url: 'https://natureconservation.org.au/naturecon/wp-content/uploads/2019/11/Quenda-Our-Ecosystem-Engineers.pdf' } },
  wren: { name: 'Splendid fairy-wren', a: 'a splendid fairy-wren', doing: 'Carrying a petal', on: 'branch', fact: 'The male plucks petals, most of them pink or purple, and shows them to females. Most males are blue all over only while they breed, and mostly brown for the rest of the year. In our pictures he is always blue.', source: { name: 'Wikipedia, on the splendid fairywren', url: 'https://en.wikipedia.org/wiki/Splendid_fairywren' } },
};
