/** Everything there is to know about one run. It is plain data, so that it can be saved as it is. */
import { count, flag, isRecord, list, number, one, orNull, shape, text, upTo, type Check } from './check';
import { ACROSS, BLOCKS, FARM, GOODS, isCompanion, JOBS, KINDS, LIFELINES, PHOTO, PLACES, RATINGS, STOCKS, STORY_IDS, THINGS, TIRED_MOST, TREES, WISH_IDS, type Companion, type Good, type Kind, type Lifeline, type PlaceId, type Rating, type Season, type Stock, type StoryId, type Thing, type Tree, type WishId } from './content';
import { createRng } from './rng';

export type Sky = 'fair' | 'dry' | 'wet' | 'frost' | 'storm' | 'still';
/** What a test said, and when. */
export interface Reading { readonly value: number; readonly at: number }
/** What a soil test said of the lime, and how much the player has put on since, in pH. */
export interface PhReading extends Reading { readonly added: number }
/** A laboratory never gives one number for living roots. */
export interface Range { readonly lo: number; readonly hi: number; readonly at: number }
/** Every kind has words of its own on the last sheet, and there are none for any other. */
const NOTE_KINDS = ['planted', 'sour', 'dry', 'rival', 'thin', 'raked', 'pigs', 'brule', 'mating', 'limed', 'rescued', 'burnt', 'broken'] as const;
/** Something that happened to a block out of sight, kept for "What the ground knew". The value of `limed` is the kilograms that the lime cost, beside the block's `given`. */
export interface Note { readonly at: number; readonly kind: (typeof NOTE_KINDS)[number]; value: number }

export interface Block {
  readonly id: number;
  tree: Tree | null;
  stock: Stock | null;
  /** The season it was planted in. */
  planted: number | null;
  ph: number;
  water: number;
  /** How much of the roots black truffle holds, of 100. */
  roots: number;
  /** What it would hold by now if this ground had never been sour while the trees were in it. */
  unsoured: number;
  /** The most it will ever hold here. */
  room: number;
  /** The same for winter truffle, which looks much like it. */
  rival: number;
  mating: number;
  /** Whether last summer was too dry for it. */
  thirsty: boolean;
  /** Harm from rakes and pigs, between 0 and 1. */
  hurt: number;
  /** How tired its trees are, of 100: so much less they bear. Everybody is told that they are old, and nobody how much. */
  tired: number;
  /** The winters, this year's first, in which it bears nothing after a fire or a gale. */
  barren: number;
  doses: number;
  topped: number;
  tended: boolean;
  /** Whether lime was spread this season already. */
  limed: boolean;
  brule: boolean;
  flies: boolean;
  /** What the ground was given back over the years, in kilograms. */
  given: number;
  /** Its last hunt under these trees, whoever saw it: in which season, how, and the kilograms of black truffle, overripe included, that came home from it. */
  last: { readonly at: number; readonly kg: number; readonly way: Way } | null;
  known: { ph: PhReading | null; water: Reading | null; roots: Range | null; rival: Range | null; mating: Reading | null };
  notes: Note[];
}

export interface Dog { /** Which of the five it is. */ name: Companion; /** What the player calls it. */ called: string; /** Seasons of schooling so far, of 5. */ schooling: number; bond: number; /** Lessons this season. */ lessons: number; played: boolean }
/** One year in the ledger. */
export interface Year { readonly year: number; kg: number; income: number; costs: number; /** From the bank. */ borrowed: number; /** To the bank, and to Ferris. */ repaid: number; cash: number }
/** One line of money in or out. */
export interface Entry { readonly what: string; readonly amount: number }
export interface Crop { black: number; /** The kilograms of that which came out small or torn. Not counted where truffle is flown out. */ small: number; over: number; unripe: number; rival: number; /** Price against that of first grade. */ quality: number; /** Who went looking last. */ way: Way }
/** 'mudge' is the player's own companion, whoever that is. */
export type Way = 'mudge' | 'hire' | 'rake';
export type EventId = 'pigs' | 'wrong' | 'cabbage' | 'neighbour' | 'weeks' | StoryId;
/** What can come of an event, and what an evening can tell of its season. Each has words of its own. */
const OUTCOMES = ['walked', 'fenced', 'guarded', 'guardedSome', 'gap', 'held', 'eaten', 'waited', 'bribed', 'ferrisRight', 'ferrisWrong', 'honest', 'pulled', 'caught', 'away', 'gave', 'sold', 'kept', 'opened', 'peace', 'first', 'second', 'third', 'robbed', 'loosened', 'sorted', 'weighed', 'talked', 'taken', 'refused', 'stirred', 'ate', 'given', 'looked', 'lent'] as const, TALES = ['bigStorm', 'storm', 'firstRing', 'rings', 'thirst', 'unharvested', 'barren',
  'friends', 'bankHeld', 'bankFell', 'tip', 'tests', 'printed', 'favour', 'page', 'heardRight', 'heardWrong', 'robbed', 'spared', 'heard', 'quiet', 'talked', 'kept', 'broken', 'rot', 'noticed', 'label', 'gaston', 'soft', 'fire', 'gale', 'surge',
  'wishSoil', 'wishRoots', 'wishBird', 'wishNoLoan', 'wishNoLoanKnown', 'wishNoLoanWord', 'wishSavings', 'wishLime', 'wishTown', 'wishJar', 'wishBoth', 'wishNamed', 'wishNamedWrong', 'wishBest', 'wishPlay', 'wishPlayFull', 'wishAgain', 'wishNoRake', 'wishThree'] as const;
export type Tale = (typeof TALES)[number];
export type Outcome = (typeof OUTCOMES)[number];
export interface Happening { readonly id: EventId; step: 'ask' | 'told' | 'guessed'; choice: number; /** What came of it, and nothing before it is answered. */ outcome: Outcome | ''; right: boolean }
/** How likely a dry summer is: unlikely, possible or likely. */
export type Outlook = 0 | 1 | 2;
/** What is offered for water: low, fair or high. */
export type Offer = 0 | 1 | 2;
/** A summer that is over, for the last sheet: what was foretold, what was offered for and what came of it. The blocks are counted under trees. */
export interface Summer { readonly year: number; readonly outlook: Outlook; /** Whether the river was low. */ readonly low: boolean; readonly offer: Offer | null; /** The lots that were bid for, and those that were there in the end. */ readonly asked: number; readonly lots: number; readonly tanker: boolean; /** Whether the pond was full. */ readonly pond: boolean; readonly dry: boolean; readonly watered: number; readonly straw: number; readonly thirsty: number }
/** Water where it is bought. All of it may be shown. What the neighbours offer is nowhere, and `sky` says fair until a summer here is over. */
export interface Water {
  /** This year's, told in spring. */
  outlook: Outlook;
  /** The dry summers in a row, up to the last one. */
  dry: number;
  /** This year's offer, whether it won or not. */
  bid: { readonly lots: number; readonly offer: Offer; readonly won: boolean } | null;
  lots: number; tanker: boolean;
  /** Whether there is a pond, and whether it is full. */
  pond: boolean; full: boolean;
  /** The blocks that have water or straw this year. Both are kept until the next spring. */
  watered: number[]; straw: number[];
  summers: Summer[];
}
/** Why a box has gone: somebody sent it, there was no labour or no block for another morning, or the winter was brought to an end. */
const REASONS = ['sent', 'labour', 'last', 'ended', 'goal'] as const;
/** What has become of a winter's truffle, in kilograms: what was soft and never got into a box, what flew, what was sold at home and what was lost by waiting. `money` is what the flights brought before any share or cost. */
export interface Winter { readonly year: number; soft: number; flown: number; home: number; lost: number; /** Past its best, unripe or the wrong truffle, which never gets into a box and is sold beside it. */ beside: number; flights: number; money: number }
/** The box, where truffle is flown out. All of it may be shown. */
export interface Box {
  /** What is in it, and the price of that against first grade. */
  kg: number; grade: number;
  /** The day's rate, against the winter's price, and whether it has to be said if the box goes or waits. */
  rate: number; asks: boolean;
  /** What was in it before the week that has just passed, or nothing if it was empty or has gone since. */
  was: number;
  /** What the restaurant has had of its promise this winter. */
  served: number;
  /** Whether a tenth of every flight is somebody else's. */
  tenth: boolean;
  /** How the last box of this winter went: where to, why, with how much in it and what arrived. */
  gone: { readonly flew: boolean; readonly why: (typeof REASONS)[number]; readonly kg: number; readonly arrives: number } | null;
  readonly winters: Winter[];
}
/** How many baskets there are in the street, and what the buyer murmurs. */
const STREETS = ['few', 'some', 'many'] as const, MURMURS = ['low', 'high'] as const, HOW = ['nod', 'wait', 'watch', 'fixed', 'left'] as const;
export type Street = (typeof STREETS)[number];
export type Murmur = (typeof MURMURS)[number];
/** A market day that is over. All prices are for a kilogram of first grade, in whole dollars. */
export interface Day {
  readonly year: number; readonly street: Street; readonly offer: Murmur;
  /** Sold before the rope, or at it. With an empty basket there was nothing to choose, and in a winter sold beforehand nobody was asked. What was left in the basket by whoever stopped at a win went at the rope, and that was no choice either. */
  readonly how: (typeof HOW)[number];
  /** What the basket held. */
  readonly kg: number;
  /** For a kilogram of what was in the basket: what was offered, or was agreed for the winter, and what the rope brought, whoever sold at it. */
  readonly price: number; readonly rope: number;
  /** What was paid for the basket, before washing and before what a Lifeline takes. */
  readonly money: number;
  /** Whether it was the better of the two prices, in a basket that is large enough to count. */
  readonly well: boolean;
}
/** The market behind the rope. All of it may be shown. What the rope will bring is nowhere in it until the day is over. */
export interface Rope {
  /** What can be seen and heard while there is something to choose. `last` is the last one of the winter. */
  today: { readonly street: Street; readonly offer: Murmur; readonly last: boolean } | null;
  /** The year whose winter has been sold beforehand. */
  fixed: number | null;
  readonly days: Day[];
}
/** What a trap shows after a week. */
const TALLIES = ['none', 'few', 'many'] as const;
export type Tally = (typeof TALLIES)[number];
/** What is known of a week: what the trap on that block showed, in which week of this winter, and whether it stood on a nest and cleared it. */
export interface Counted { readonly block: number; readonly tally: Tally; readonly week: number; readonly cleared: boolean }
/** A winter with beetles in it, for the last sheet. But for its year and its kilograms nobody is told any of it before the run is over. */
export interface Board {
  readonly year: number;
  /** How many traps there were. */
  readonly traps: number;
  /** The ripe black truffle that was dug, before the kitchen or a gift took any: what was sound of it, and what was not. */
  sound: number; spoiled: number;
  /** The nests, the block whose nest each came from, and whether a trap has cleared it. */
  readonly nests: { readonly block: number; readonly from: number | null; cleared: boolean }[];
  /** For each block the weeks that a trap has stood there, and the share of its truffle that is spoiled by now, or was when it was dug. */
  readonly stood: number[]; readonly harm: number[];
}
/** The beetles and the traps. `boards` is kept from the player. The rest may be shown. */
export interface Beetles {
  /** Where the traps stand, or stood last, and how many lie beside the board. */
  traps: number[]; spare: number;
  /** The trap that was moved since the last week, and where it stood, or null for beside the board. */
  moved: { readonly from: number | null; readonly to: number } | null;
  /** The weeks of this winter that are over, and whether the last one is. */
  week: number; last: boolean;
  /** What the traps showed this winter, the newest last. */
  counts: Counted[];
  /** Whether one of the traps stands in a window this winter. */
  lent: boolean;
  /** What the last morning of this winter dug, sound and not, and whether a trap guarded the block. */
  dug: { block: number; sound: number; spoiled: number; guarded: boolean } | null;
  /** Whether the one hint at a block between two traps was given. */
  hinted: boolean;
  /** Whether somebody was told that a second thing for the farm leaves little money. It is said once in a run. */
  warned: boolean;
  /** One for each winter so far. */
  readonly boards: Board[];
}
/** What can befall an orchard once. The outlook is there from the season that it is told in until the danger is past, and null in all other seasons and years. */
export interface Danger {
  outlook: Outlook | null; ready: boolean;
  /** When it came, what had been foretold, whether somebody had prepared, how many blocks in its reach had trees, and those that it hit. */
  struck: { readonly year: number; readonly outlook: Outlook; readonly ready: boolean; readonly near: number; readonly blocks: readonly number[] } | null;
}
/** What is still to come of an answer: which it was, the season it was given in, and the block that it is about. */
export interface Owed { readonly id: StoryId; readonly choice: number; readonly since: number; block: number | null }
/** What somebody would like, and since which season. `count` is for what leaves no trace in the orchard. */
export interface Wish { readonly id: WishId; readonly since: number; count: number }
export interface Wishes { open: Wish[]; /** Those that have been granted, the first one first. */ readonly done: WishId[]; /** Those that made way. Nobody asks for them again. */ readonly gone: WishId[]; /** Whether Trevor's next load comes at half price. */ half: boolean }
export type Phase = 'work' | 'event' | 'hunt' | 'box' | 'rope' | 'traps' | 'evening' | 'lifeline' | 'won' | 'over';
export type Ending = 'won' | 'short' | 'fallow';

/** The best picture of a kind: how many things are in it, and all it takes to draw it again. */
export interface Photo { readonly marks: number; readonly seed: number; readonly at: number; readonly close: boolean; /** Where it was taken, for what lies behind the animal. */ readonly place: PlaceId }
/** One that was taken at none of the orchards. */
export interface FarPhoto extends Omit<Photo, 'place'> { readonly place: null }
/** The wild animals. */
export interface Wild {
  /** The one that is here this season, and what its moments come from. */
  visit: { readonly kind: Kind; readonly seed: number } | null;
  /** The season of the last visit, and the empty ones since. */
  last: number | null; empty: number;
  /** The best picture of each kind in this run. */
  readonly photos: Partial<Record<Kind, Photo>>;
}

/** What is beside the orchard, and what it asks this season. */
export interface Farm {
  /** What stands on each place, and since which season. */
  readonly places: ({ readonly what: Thing; readonly since: number } | null)[];
  /** The boxes of the hives. Weak ones bring half this year, and tired ones are weak the next. */
  boxes: number; weak: boolean; tired: boolean;
  /** Whether there are too many bees for the boxes, this spring. */
  crowded: boolean;
  /** Which frames are ripe, while they wait to be looked at, and then those that were taken. */
  frames: boolean[] | null; taken: { readonly ripe: number; readonly open: number } | null;
  /** The jars at the stand, and whether somebody has looked after it since the harvest. */
  jars: number; minded: boolean;
  /** Whether the sheep have been on the orchard this year. */
  grazed: boolean;
  /** What the kitchen has made, and the season as which ends the stand sells it. */
  batch: { readonly what: Good; readonly ready: number } | null;
}

export interface GameState {
  version: 1;
  readonly place: PlaceId;
  readonly seed: number;
  rng: number;
  season: number;
  phase: Phase;
  labour: number;
  cash: number;
  loan: number;
  /** What Ferris is owed for the caravan. */
  owed: number;
  rating: Rating;
  strikes: number;
  goodYears: number;
  reputation: number;
  blocks: Block[];
  fence: boolean;
  irrigation: boolean;
  /** Null where a pump waters the whole orchard. */
  water: Water | null;
  /** Null where a winter's basket goes to market at once. */
  box: Box | null;
  /** Null where nothing is sold behind a rope. The basket itself is `crop`. */
  rope: Rope | null;
  /** Null where nothing in the ground eats truffle. */
  beetles: Beetles | null;
  /** Null where nothing of the kind can come. */
  danger: Danger | null;
  dog: Dog | null;
  sky: Sky;
  /** How late the first fruit comes, in years. Nobody is told. */
  readonly late: number;
  wild: Wild;
  farm: Farm;
  /** The season of the one great storm, or null for a lucky run. */
  readonly storm: number | null;
  /** Whether this year's summer was a dry one, which makes truffle dear. */
  dryYear: boolean;
  /** What truffle fetches this year, against an ordinary one. */
  market: number;
  signed: number;
  worked: number;
  tours: number;
  /** The blocks that somebody has looked through this winter. Each can be looked through once. */
  hunted: number[];
  /** Whether this winter's basket has gone to market. It goes once, and nobody looks any further after that. */
  sold: boolean;
  /** The block that is looked through now, or was last, and the one Ferris swears by. */
  start: number | null;
  ferris: number | null;
  /** The basket: all that this winter's mornings have brought so far, until it is sold. */
  crop: Crop | null;
  /** The rate at which this winter's truffle is found, changed by what has happened. */
  luck: number;
  event: Happening | null;
  seen: EventId[];
  /** The season of the last event, and what is still to come of them. */
  lastEvent: number | null;
  later: Owed[];
  /** What the last basket that went to market brought. */
  takings: number;
  wishes: Wishes;
  cards: string[];
  dealt: string[];
  /** Set by a Season Card, for a while. */
  perks: { limeHalf: boolean; treesOff: boolean; labour: number; rain: number; chef: boolean; forecast: Sky | null; tours: number; noInterest: boolean };
  news: Entry[];
  tale: Tale[];
  years: Year[];
  bestKg: number;
  firstTruffle: number | null;
  lifeline: Lifeline | null;
  won: boolean;
  ending: Ending | null;
}

export const neighbours = (id: number): number[] => [id % ACROSS > 0 ? id - 1 : -1, id % ACROSS < ACROSS - 1 ? id + 1 : -1, id - ACROSS, id + ACROSS].filter((other) => other >= 0 && other < BLOCKS);

/** The next random number between 0 and 1. The state remembers where it was. */
export function roll(state: GameState): number { const rng = createRng(state.rng), value = rng.next(); state.rng = rng.state; return value; }
export const between = (state: GameState, lo: number, hi: number): number => lo + (hi - lo) * roll(state);
export const clamp = (value: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, value));

/** Books money in or out. */
export function book(state: GameState, what: string, amount: number): void {
  const whole = Math.round(amount), year = state.years.at(-1);
  if (whole === 0 || year === undefined) return;
  state.cash += whole;
  if (whole > 0) year.income += whole; else year.costs -= whole;
  const same = state.news.findIndex((entry) => entry.what === what);
  if (same >= 0) state.news[same] = { what, amount: (state.news[same]?.amount ?? 0) + whole }; else state.news.push({ what, amount: whole });
}

const least: Check = (value) => number(value) && Number(value) >= 0, reading = orNull(shape<Reading>({ value: number, at: count })), range = orNull(shape<Range>({ lo: number, hi: number, at: count }));
const way = one('mudge', 'hire', 'rake'), sky = one('fair', 'dry', 'wet', 'frost', 'storm', 'still'), keysOf = (of: object): Check => one(...Object.keys(of));
/** A season, which for trees that were found there lies before the first. */
const past: Check = (value) => Number.isInteger(value) && Number(value) >= -200;
const block = shape<Block>({
  id: count, tree: orNull(keysOf(TREES)), stock: orNull(keysOf(STOCKS)), planted: orNull(past), ph: number, water: number, roots: number, unsoured: number, room: number, rival: number, mating: number, thirsty: flag, hurt: number, tired: upTo(TIRED_MOST), barren: upTo(2),
  doses: count, topped: count, tended: flag, limed: flag, brule: flag, flies: flag, given: number,
  last: orNull(shape<NonNullable<Block['last']>>({ at: count, kg: least, way })),
  known: shape<Block['known']>({ ph: orNull(shape<PhReading>({ value: number, at: count, added: least })), water: reading, roots: range, rival: range, mating: reading }), notes: list(shape<Note>({ at: count, kind: one(...NOTE_KINDS), value: number })),
});
const event = one('pigs', 'wrong', 'cabbage', 'neighbour', 'weeks', ...STORY_IDS);
const third = one(0, 1, 2), water = shape<Water>({
  outlook: third, dry: count, bid: orNull(shape<NonNullable<Water['bid']>>({ lots: count, offer: third, won: flag })), lots: count, tanker: flag, pond: flag, full: flag, watered: list(count), straw: list(count),
  summers: list(shape<Summer>({ year: count, outlook: third, low: flag, offer: orNull(third), asked: count, lots: count, tanker: flag, pond: flag, dry: flag, watered: count, straw: count, thirsty: count })),
});
const box = shape<Box>({
  kg: least, grade: least, rate: least, asks: flag, was: least, served: least, tenth: flag, gone: orNull(shape<NonNullable<Box['gone']>>({ flew: flag, why: one(...REASONS), kg: least, arrives: number })),
  winters: list(shape<Winter>({ year: count, soft: least, flown: least, home: least, lost: least, beside: least, flights: count, money: least })),
});
const rope = shape<Rope>({
  today: orNull(shape<NonNullable<Rope['today']>>({ street: one(...STREETS), offer: one(...MURMURS), last: flag })), fixed: orNull(count),
  days: list(shape<Day>({ year: count, street: one(...STREETS), offer: one(...MURMURS), how: one(...HOW), kg: least, price: count, rope: count, money: count, well: flag })),
});
const aBlock = upTo(BLOCKS - 1), each = (check: Check): Check => (value) => list(check)(value) && (value as unknown[]).length === BLOCKS, share: Check = (value) => least(value) && Number(value) <= 1;
const beetles = shape<Beetles>({
  traps: list(aBlock), spare: count, moved: orNull(shape<NonNullable<Beetles['moved']>>({ from: orNull(aBlock), to: aBlock })), week: count, last: flag, lent: flag, hinted: flag, warned: flag, dug: orNull(shape<NonNullable<Beetles['dug']>>({ block: aBlock, sound: least, spoiled: least, guarded: flag })),
  counts: list(shape<Counted>({ block: aBlock, tally: one(...TALLIES), week: count, cleared: flag })),
  boards: list(shape<Board>({ year: count, traps: count, sound: least, spoiled: least, nests: list(shape<Board['nests'][number]>({ block: aBlock, from: orNull(aBlock), cleared: flag })), stood: each(count), harm: each(share) })),
});
const danger = shape<Danger>({ outlook: orNull(third), ready: flag, struck: orNull(shape<NonNullable<Danger['struck']>>({ year: count, outlook: third, ready: flag, near: count, blocks: list(upTo(BLOCKS - 1)) })) });
const picture = { marks: upTo(4), seed: count, at: upTo(PHOTO.moments - 1), close: flag };
export const isPhoto: Check = shape<Photo>({ ...picture, place: keysOf(PLACES) });
export const isFarPhoto: Check = shape<FarPhoto>({ ...picture, place: (value) => value === null });
const wild = shape<Wild>({ visit: orNull(shape<NonNullable<Wild['visit']>>({ kind: one(...KINDS), seed: count })), last: orNull(count), empty: count, photos: (value) => isRecord(value) && Object.entries(value).every(([kind, photo]) => one(...KINDS)(kind) && isPhoto(photo)) });
const farm = shape<Farm>({
  places: (value) => list(orNull(shape<NonNullable<Farm['places'][number]>>({ what: one(...THINGS), since: count })))(value) && (value as unknown[]).length === FARM.places && THINGS.every((what) => (value as Farm['places']).filter((place) => place?.what === what).length < 2),
  boxes: upTo(FARM.boxes), weak: flag, tired: flag, crowded: flag, frames: orNull((value) => list(flag)(value) && (value as unknown[]).length === FARM.frames), taken: orNull(shape<NonNullable<Farm['taken']>>({ ripe: upTo(FARM.frames), open: upTo(FARM.frames) })), jars: count, minded: flag, grazed: flag, batch: orNull(shape<NonNullable<Farm['batch']>>({ what: one(...GOODS), ready: count })),
});
/** Whether a save holds a run that can be gone on with. One bad field can stop a game for good, so each is looked at. */
export const isState: Check = shape<GameState>({
  version: one(1), place: keysOf(PLACES), seed: count, rng: count, season: count, phase: one('work', 'event', 'hunt', 'box', 'rope', 'traps', 'evening', 'lifeline', 'won', 'over'), labour: count, cash: number, loan: number, owed: number, rating: keysOf(RATINGS), strikes: count, goodYears: count,
  reputation: number, blocks: (value) => list(block)(value) && (value as unknown[]).length === BLOCKS, fence: flag, irrigation: flag, water: orNull(water), box: orNull(box), rope: orNull(rope), beetles: orNull(beetles), danger: orNull(danger), dog: orNull(shape<Dog>({ name: isCompanion, called: text, schooling: number, bond: number, lessons: count, played: flag })), sky, late: count, wild, farm, storm: orNull(count), dryYear: flag, market: number, signed: number,
  worked: count, tours: count, hunted: list(count), sold: flag, start: orNull(count), ferris: orNull(count), crop: orNull(shape<Crop>({ black: number, small: least, over: number, unripe: number, rival: number, quality: number, way })), luck: number,
  event: orNull(shape<Happening>({ id: event, step: one('ask', 'told', 'guessed'), choice: number, outcome: one('', ...OUTCOMES), right: flag })), seen: list(event), lastEvent: orNull(count), later: list(shape<Owed>({ id: one(...STORY_IDS), choice: upTo(2), since: count, block: orNull(upTo(BLOCKS - 1)) })), takings: least, wishes: shape<Wishes>({ open: list(shape<Wish>({ id: one(...WISH_IDS), since: count, count: upTo(5) })), done: list(one(...WISH_IDS)), gone: list(one(...WISH_IDS)), half: flag }), cards: list(text), dealt: list(text),
  perks: shape<GameState['perks']>({ limeHalf: flag, treesOff: flag, labour: number, rain: number, chef: flag, forecast: orNull(sky), tours: count, noInterest: flag }),
  news: list(shape<Entry>({ what: text, amount: number })), tale: list(one(...TALES)), years: list(shape<Year>({ year: count, kg: number, income: number, costs: number, borrowed: number, repaid: number, cash: number })), bestKg: number, firstTruffle: orNull(count),
  lifeline: orNull(keysOf(LIFELINES)), won: flag, ending: orNull(one('won', 'short', 'fallow')),
});
export type { Season, JOBS };
