/** Every number of the game. What a place has of its own is in `PLACES`, and the rest is the same everywhere. All money is in New Zealand dollars. */
import type { Sky } from './state';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

/** Four blocks across and five along, with twenty trees in each: 400 trees on one hectare. */
export const ACROSS = 4, ALONG = 5, BLOCKS = ACROSS * ALONG, TREES_A_BLOCK = 20;

export const LABOUR = 5;
/** The good name that anybody begins with. */
export const REPUTATION = 3;

export type Goal = { readonly kind: 'winter'; readonly kg: number } | { readonly kind: 'winters'; readonly kg: number; readonly times: number } | { readonly kind: 'flown'; readonly kg: number } | { readonly kind: 'sold'; readonly times: number } | { readonly kind: 'clean'; readonly kg: number; readonly share: number; readonly times: number } | { readonly kind: 'earned' };
type Span = readonly [from: number, to: number];
/** A block as it is found. Every run has `of` of each kind, in a new order. `side` is how far its mating lies from the middle, to either side. */
export interface Found { readonly of: number; readonly ph: Span; readonly roots: Span; readonly rival: Span; readonly side: Span }
/** The wild animals that come by, and are only looked at. Which of them live at a place is a thing of the place. */
export const KINDS = ['fantail', 'kereru', 'tui', 'pukeko', 'kingfisher', 'shelduck', 'weka', 'harrier', 'parrot', 'wren', 'kangaroo', 'quenda', 'jay', 'squirrel', 'deer', 'robin', 'owl', 'lizard', 'vulture', 'hare', 'ibex', 'redstart', 'chough', 'lark'] as const;
export type Kind = (typeof KINDS)[number];

/** What is foretold at a place. The outlook is 0 for the best of the three, and 2 for the worst. */
interface Foretold {
  /** The season that it is foretold and prepared for in. */
  readonly told: Season;
  /** How likely each outlook is, and the disaster under it. */
  readonly outlook: readonly [number, number, number]; readonly odds: readonly [number, number, number];
  /** The first year of it, and how many a run can have. */
  readonly from: number; readonly most: 1;
  readonly prepare: { readonly labour: number; readonly cost: number };
}
/** What hits blocks, and can be mended. */
export interface Disaster extends Foretold {
  readonly kind: 'fire' | 'gale';
  /** The season as which ends it comes. */
  readonly comes: Season;
  /** The rows from the side that it comes from inwards, and how many blocks it hits and what the bill is, without and with preparation. Without, it takes row after row, and the last of them by lot. With it, some of the first, by lot. */
  readonly edge: readonly (readonly number[])[]; readonly blocks: readonly [number, number]; readonly bill: readonly [number, number];
  /** The points of roots that a block loses, and the winters that it bears nothing: where it is tended in that year, and where not. */
  readonly roots: number; readonly barren: readonly [number, number];
}
/** A year with more beetles in it. It comes as winter opens: so many more nests, and so many more traps for whoever ordered them. */
export interface Surge extends Foretold { readonly kind: 'beetles'; readonly comes: 'winter'; readonly nests: number; readonly traps: number }
/** What the rules of a place have of their own. */
export interface Place {
  /** Year 0 is for the ground, and is one of them. */
  readonly years: number;
  /** What wins, once the loan is paid: the kilograms of one winter, those of so many winters, those flown out over all of them, so many baskets well sold, so many winters with enough sound truffle and little that was spoiled, or that the orchard has earned back all that was put into it. */
  readonly goal: Goal;
  /** What the three stars are for: won by the end of that year, so many kilograms in one winter (flown out, sold behind the rope or sound, where that is what counts), and won with no more blocks worked on than that. */
  readonly stars: { readonly early: number; readonly full: number; readonly small: number };
  /** The wild animals that come by there. */
  readonly wild: readonly Kind[];
  /** The seasons in which one of them is somewhere else. */
  readonly away?: Readonly<Partial<Record<Kind, readonly Season[]>>>;
  /** What the orchard itself costs. It is the first line in the books. */
  readonly price: number;
  /** What stands there already, or null for bare ground: how old the trees are, how many doses of lime the ground had, how much further the roots can fill, and what can be the matter with a block. */
  readonly found: { readonly age: readonly [from: number, to: number]; readonly oaks: number; readonly doses: number; readonly room: number; readonly states: readonly Found[] } | null;
  readonly cash: number; readonly loan: number;
  /** The ground before anybody has touched it: its pH and how far a block can lie from that, and its water. */
  readonly ground: { readonly ph: number; readonly spread: number; readonly water: number };
  /** The skies of each season, each with the chance of it or of one before it. */
  readonly weather: Readonly<Record<Season, readonly (readonly [sky: Sky, upTo: number])[]>>;
  /** The seasons that the one great storm can come in. */
  readonly storms: readonly number[];
  /** Whether water is bought there, a summer at a time and by the block, or null where a pump waters the whole orchard. */
  readonly water: typeof WATER | null;
  /** The most blocks that sheep graze in a spring. */
  readonly graze: number;
  /** How truffle is flown out there, or null where a winter's basket goes to market at once. */
  readonly box: typeof BOX | null;
  /** The one disaster that can come there, foretold and prepared for, or null. */
  readonly danger: Disaster | Surge | null;
  /** What eats truffle there, and the traps against it, or null. */
  readonly beetles: typeof BEETLES | null;
  /** How truffle is sold behind the rope there, or null anywhere else. Where it is, no restaurant is promised any, and there is no kitchen. */
  readonly rope: typeof STREET | null;
  /** Whether pipes can be had there. Where water is bought, they lie in the ground already. */
  readonly pipes: boolean;
  /** How tired the trees are that stand there already, and what a year adds, untended and tended, or null where they are in their best years. */
  readonly old: { readonly tired: Span; readonly year: readonly [untended: number, tended: number] } | null;
}
/** What is dug goes into a box, and after each morning it is flown out or kept to be filled. */
export const BOX = {
  /** What a flight costs, however full the box is, and the share that a box loses from one morning to the next. */
  flight: 1_000, waits: 0.2,
  /** How far the day's rate can lie to either side of the winter's price. */
  rate: 0.2,
  /** The shares of that price for what the restaurant was promised and for all else abroad. What stays at home brings a share of the second, also where it was promised. */
  promised: 1, abroad: 0.8, home: 0.5,
  /** What the chef's card makes of a box, and the share of a flight that is sold ahead for cash. */
  chef: 1.05, tenth: 0.1,
} as const;
/** The bushfire. The outlook is 0 for a quiet forest, 1 for a dry one and 2 for fire weather. */
export const FIRE = {
  kind: 'fire', told: 'spring', comes: 'summer',
  outlook: [0.5, 0.35, 0.15], odds: [0.02, 0.125, 0.4],
  from: 3, most: 1,
  prepare: { labour: 1, cost: 1_000 },
  edge: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]],
  blocks: [10, 3], bill: [8_000, 2_000],
  roots: 25, barren: [1, 2],
} as const satisfies Disaster;
/** The gale. The outlook is 0 for calm, 1 for wind about and 2 for a gale warning. */
export const GALE = {
  kind: 'gale', told: 'autumn', comes: 'autumn',
  outlook: [0.5, 0.35, 0.15], odds: [0.02, 0.125, 0.4],
  from: 3, most: 1,
  prepare: { labour: 1, cost: 800 },
  // The windward side is a column, and the third column is only reached in some of its blocks, by lot.
  edge: [[0, 4, 8, 12, 16], [1, 5, 9, 13, 17], [2, 6, 10, 14, 18]],
  blocks: [13, 3], bill: [9_000, 2_000],
  roots: 0, barren: [1, 2],
} as const satisfies Disaster;
/** The sale behind the rope. What is dug lies in the basket until the next market day, and is sold whole. */
export const STREET = {
  /** A market day after so many mornings, and after the last. */
  every: 2,
  /** How often there are few baskets, some, and many. */
  baskets: [0.3, 0.4, 0.3],
  /** How often many buyers came, and how often the offer tells the truth about it. */
  buyers: 0.5, honest: 0.72,
  /** The offer when it is low and when it is high, as a share of the winter's price. */
  offer: { low: 0.65, high: 0.85 },
  /** What the rope brings, as such a share too: with few buyers, and with many. And up to so much of that to either side, evenly. */
  rope: { few: [0.85, 1.3], some: [0.5, 1.15], many: [0.35, 0.7] }, noise: 0.33,
  /** From which grade of a basket on Gaston thinks well of it, and not too badly. Truffle of first grade throughout is 1. Somebody who nicks one now and then hears each of his three opinions. */
  nose: { good: 0.99, fair: 0.93 },
  /** The kilograms that a basket must hold to count. */
  least: 1,
  /** Sterling Vance's price for a whole winter. */
  winter: 0.9,
} as const;
/** The beetles, and the traps. Two blocks that share an edge are beside each other. */
export const BEETLES = {
  traps: 4,
  /** Nests in the first winter, new ones each year after, and from how many on no more are added. */
  start: 2, fresh: 3, most: 7,
  /** The share of what is still sound that a nest spoils in a week: on its block, beside it, and two blocks away. All of them together spoil no more than `worst`. */
  near: [0.4, 0.18, 0.04], worst: 0.9,
  /** What is left of that on a block that is guarded. */
  guard: 0.17,
  /** A count is what the nests do on the block of the trap and on those beside it, give or take `noise`. It is few from the one on, and many from the other. */
  noise: 0.15, few: 0.1, many: 0.55,
  /** Whoever has less than this left after the first year here is short of money in the first winters. */
  keep: 10_000,
} as const;
/** The beetle year. The outlook is 0 for cold early, 1 for mild and 2 for as warm as September. */
export const BEETLE_YEAR = {
  kind: 'beetles', told: 'autumn', comes: 'winter',
  outlook: [0.5, 0.35, 0.15], odds: [0.02, 0.125, 0.4],
  from: 3, most: 1,
  prepare: { labour: 1, cost: 2_000 },
  nests: 3, traps: 2,
} as const satisfies Surge;
/** The most that a block can be tired, of 100. One that is 60 tired bears 40 of 100 of what it would. */
export const TIRED_MOST = 85;
/** Water that is bought in lots, each spring for the summer after it. The outlook is 0 for a dry summer that is unlikely, 1 for one that is possible, and 2 for a likely one. */
export const WATER = {
  /** How likely a dry summer is, for each outlook. When it is not dry, it is fair so often, and otherwise wet. */
  dry: [0.1, 0.4, 0.75], fair: 0.8,
  /** How likely each outlook is. The second row counts after a dry summer, so droughts run on. */
  outlook: [[0.3, 0.35, 0.35], [0.1, 0.3, 0.6]],
  /** The usual price of a lot, for each outlook, and how far to either side of it the neighbours' offer lies. */
  price: [800, 900, 1_100], spread: 0.3,
  /** The three offers, against the usual price. */
  offers: [0.85, 1.1, 1.3],
  /** Blocks to a lot, and the most lots. */
  lot: 5, most: 3,
  /** After a dry summer the river is low: fewer blocks to a lot, at a higher price. */
  low: { lot: 3, price: 1.4 },
  /** What a tanker costs in summer, and the blocks that it waters. It comes only to whoever made an offer in spring and lost. */
  tanker: { cost: 1_800, blocks: 3 },
  /** Filled by any wet or stormy season since the last summer, and empty after the next. */
  pond: { cost: 4_000, blocks: 10 },
  /** Blocks to one labour, each: the pipes in summer, and straw with what it costs. */
  pipes: 10, straw: { blocks: 5, cost: 100 },
  /** What a thirsty block still bears, without and with straw. In place of `thirst` in TREES. */
  bears: { hazel: [0.25, 0.55], oak: [0.45, 0.65] },
  /** The points of roots that a thirsty block loses, the share of that for oak from its fourth year on, and with straw. */
  roots: 5, oldOak: 0.5, straws: 0.1, grown: 4,
} as const;
/** Ten orchard years, as in the ledgers of the design. */
const GISBORNE = {
  years: 11, goal: { kind: 'winter', kg: 20 }, stars: { early: 8, full: 50, small: 10 }, wild: ['fantail', 'kereru', 'tui', 'pukeko', 'kingfisher', 'shelduck'], price: 0, found: null, cash: 40_000, loan: 30_000, ground: { ph: 6.0, spread: 0.25, water: 58 },
  weather: { spring: [['fair', 0.6], ['wet', 0.9], ['storm', 1]], summer: [['dry', 0.3], ['fair', 0.72], ['wet', 1]], autumn: [['fair', 0.6], ['wet', 0.9], ['storm', 1]], winter: [['still', 0.5], ['frost', 0.75], ['wet', 1]] },
  storms: [14, 15, 18, 19, 22], water: null, graze: 10, box: null, danger: null, beetles: null, rope: null, pipes: true, old: null,
} as const satisfies Place;
/** Old trees that nobody looked after. Nobody can tell the four kinds of block apart by their looks. */
const PLENTY = {
  years: 11, goal: { kind: 'earned' }, stars: { early: 7, full: 35, small: 5 }, wild: ['fantail', 'kereru', 'tui', 'pukeko', 'kingfisher', 'weka'], price: 125_000, cash: 120_000, loan: 30_000, ground: { ph: 6.5, spread: 0.2, water: 62 },
  found: { age: [12, 16], oaks: 0.35, doses: 0, room: 6, states: [
    // Good roots in sour ground.
    { of: 2, ph: [6.6, 6.9], roots: [45, 65], rival: [0, 0], side: [0, 12] },
    // Good roots and good ground, but nearly all of one mating type.
    { of: 4, ph: [7.55, 7.9], roots: [45, 65], rival: [0, 0], side: [40, 48] },
    // Winter truffle has most of the roots.
    { of: 7, ph: [7.1, 7.6], roots: [10, 25], rival: [55, 80], side: [0, 30] },
    // Hardly any truffle at all.
    { of: 7, ph: [6.4, 7.2], roots: [2, 12], rival: [0, 0], side: [0, 40] },
  ] },
  weather: { spring: [['fair', 0.5], ['wet', 0.92], ['storm', 1]], summer: [['dry', 0.12], ['fair', 0.55], ['wet', 1]], autumn: [['fair', 0.5], ['wet', 0.92], ['storm', 1]], winter: [['still', 0.45], ['frost', 0.65], ['wet', 1]] },
  storms: [8, 10, 11, 14, 15, 18], water: null, graze: 10, box: null, danger: null, beetles: null, rope: null, pipes: true, old: null,
} as const satisfies Place;
/** Sweet ground under an uncertain sky. The drought is its disaster, so it has no great storm. */
const CANTERBURY = {
  years: 11, goal: { kind: 'winters', kg: 30, times: 2 }, stars: { early: 8, full: 60, small: 12 }, wild: ['fantail', 'kereru', 'shelduck', 'pukeko', 'kingfisher', 'harrier'], price: 0, found: null, cash: 42_000, loan: 30_000, ground: { ph: 7.75, spread: 0.2, water: 50 },
  // Its summers go by the outlook, in WATER.
  weather: { spring: [['fair', 0.75], ['wet', 0.92], ['storm', 1]], summer: [['dry', 0.4], ['fair', 0.9], ['wet', 1]], autumn: [['fair', 0.7], ['wet', 0.92], ['storm', 1]], winter: [['still', 0.45], ['frost', 0.85], ['wet', 1]] },
  // Dry country has less grass. With ten, a flock would be worth far too much to whoever never weeds.
  storms: [], water: WATER, graze: 3, box: null, danger: null, beetles: null, rope: null, pipes: true, old: null,
} as const satisfies Place;
/** Young trees on limed ground, and a long way to the plate. The fire is its disaster, so it has no great storm. */
const MANJIMUP = {
  years: 10, goal: { kind: 'flown', kg: 100 }, stars: { early: 8, full: 55, small: 5 }, wild: ['parrot', 'wren', 'kangaroo', 'quenda', 'kingfisher', 'harrier'], away: { kingfisher: ['autumn', 'winter'] }, price: 0, cash: 25_000, loan: 60_000,
  // The natural ground, to which the lime wears off.
  ground: { ph: 6.2, spread: 0.2, water: 58 },
  // Weaker roots with more room to grow would make a flock of sheep worth far too much to whoever never weeds.
  found: { age: [2, 2], oaks: 0.15, doses: 3, room: 16, states: [
    { of: 18, ph: [7.8, 8.0], roots: [65, 80], rival: [0, 0], side: [0, 6] },
    { of: 2, ph: [7.8, 8.0], roots: [65, 80], rival: [20, 45], side: [0, 6] },
  ] },
  weather: { spring: [['fair', 0.6], ['wet', 0.95], ['storm', 1]], summer: [['dry', 0.6], ['fair', 0.95], ['wet', 1]], autumn: [['fair', 0.65], ['wet', 0.95], ['storm', 1]], winter: [['still', 0.3], ['frost', 0.45], ['wet', 1]] },
  storms: [], water: null, graze: 10, box: BOX, danger: FIRE, beetles: null, rope: null, pipes: true, old: null,
} as const satisfies Place;
/** Old trees, and a price that nobody says aloud. The gale is its disaster, so it has no great storm. */
const QUERCY = {
  years: 7, goal: { kind: 'sold', times: 12 }, stars: { early: 4, full: 22, small: 5 }, wild: ['jay', 'squirrel', 'deer', 'robin', 'owl', 'lizard'], away: { lizard: ['winter'] },
  // The grove is paid from cash and loan together, which leaves $15,000.
  price: 41_000, cash: 10_000, loan: 46_000, ground: { ph: 7.9, spread: 0.2, water: 50 },
  // Weaker roots with more room to grow would make a flock of sheep worth far too much to whoever never weeds.
  found: { age: [25, 25], oaks: 1, doses: 0, room: 5, states: [{ of: 20, ph: [7.7, 8.1], roots: [50, 70], rival: [0, 0], side: [0, 15] }] },
  weather: { spring: [['fair', 0.6], ['wet', 0.95], ['storm', 1]], summer: [['dry', 0.35], ['fair', 0.85], ['wet', 1]], autumn: [['fair', 0.6], ['wet', 0.95], ['storm', 1]], winter: [['still', 0.4], ['frost', 0.75], ['wet', 1]] },
  storms: [], water: null, graze: 6, box: null, danger: GALE, beetles: null, rope: STREET, pipes: false, old: { tired: [50, 70], year: [1, 0] },
} as const satisfies Place;
/** Oaks that bear from the first winter on, and something in the ground that eats what they bear. The beetle year is its disaster, so it has no great storm. */
const TERUEL = {
  years: 8, goal: { kind: 'clean', kg: 18, share: 0.15, times: 4 }, stars: { early: 4, full: 53, small: 3 }, wild: ['vulture', 'hare', 'ibex', 'redstart', 'chough', 'lark'],
  // The grove is paid with the loan, which leaves the cash in hand.
  price: 105_000, cash: 15_000, loan: 105_000, ground: { ph: 7.9, spread: 0.2, water: 45 },
  found: { age: [14, 18], oaks: 1, doses: 0, room: 8, states: [{ of: 20, ph: [7.7, 8.1], roots: [50, 70], rival: [0, 0], side: [0, 15] }] },
  weather: { spring: [['fair', 0.7], ['wet', 0.95], ['storm', 1]], summer: [['dry', 0.5], ['fair', 0.92], ['wet', 1]], autumn: [['fair', 0.7], ['wet', 0.95], ['storm', 1]], winter: [['still', 0.45], ['frost', 0.85], ['wet', 1]] },
  storms: [], water: null, graze: 6, box: null, danger: BEETLE_YEAR, beetles: BEETLES, rope: null, pipes: true, old: null,
} as const satisfies Place;
export const PLACES = {
  gisborne: GISBORNE,
  plenty: PLENTY,
  canterbury: CANTERBURY,
  manjimup: MANJIMUP,
  quercy: QUERCY,
  teruel: TERUEL,
} as const satisfies Readonly<Record<string, Place>>;
export type PlaceId = keyof typeof PLACES;
/** The places that a player can come to, in order. A place is in no save and on no card until it stands here. Teruel has its rules, and no screens yet. */
export const PLACE_IDS: readonly PlaceId[] = ['gisborne', 'plenty', 'canterbury', 'manjimup', 'quercy'];
/** The wild animals that a player can meet, which are those of the places above. */
export const LIVING: readonly Kind[] = KINDS.filter((kind) => PLACE_IDS.some((place) => (PLACES[place].wild as readonly Kind[]).includes(kind)));
/** The kilograms of one winter that count at a place, or null where another thing does. */
export const goalKgOf = (place: PlaceId): number | null => { const goal: Goal = PLACES[place].goal; return goal.kind === 'winter' || goal.kind === 'winters' ? goal.kg : null; };
export const lastSeasonOf = (place: PlaceId): number => PLACES[place].years * 4 - 1;

export const TREES = {
  /** Share of a full crop by the age of the tree, in winters. */
  hazel: { crop: [0, 0, 0, 0, 0.01, 0.04, 0.12, 0.28, 0.55, 0.9, 1.05], first: 5, thirst: 0.5 },
  oak: { crop: [0, 0, 0, 0, 0, 0, 0.05, 0.16, 0.42, 0.8, 1.2], first: 6, thirst: 0.85 },
} as const;
export type Tree = keyof typeof TREES;

/** `room` is how much further the roots can fill, and `reach` how many blocks one labour plants. Rolling your own roots in spores is slow work. */
export const STOCKS = {
  certified: { price: 70, roots: [60, 80], rival: 0.03, mating: 24, room: 28, reach: 5 },
  bargain: { price: 30, roots: [0, 70], rival: 0.25, mating: 40, room: 4, reach: 5 },
  diy: { price: 14, roots: [20, 50], rival: 0.15, mating: 34, room: 8, reach: 3 },
} as const;
export type Stock = keyof typeof STOCKS;

/** Work on blocks. One labour does up to `reach` of them, and each costs `price`. */
export const JOBS = {
  lime: { reach: 5, price: 65 },
  top: { reach: 10, price: 25 },
  plant: { reach: 5, price: 0 },
  soil: { reach: 10, price: 25 },
  roots: { reach: 10, price: 90 },
  tend: { reach: 10, price: 0 },
  traps: { reach: 10, price: 40 },
  clear: { reach: 5, price: 50 },
} as const;
export type JobId = keyof typeof JOBS;

export const GROUND = {
  /** Three dressings before planting, each a season apart. */
  heavy: 0.6, doses: 3,
  topUp: 0.3, topUps: 2,
  /** No top-up takes a block past this. */
  cap: 8.6,
  /** Rain washes the lime out again, a little each season. */
  drift: 0.013,
  full: 7.5, some: 7.0, most: 8.3, dry: 30, irrigated: 50,
} as const;

/** Who can be brought home, one a run. The first is who comes when nobody is named. */
export const COMPANIONS = ['mudge', 'dachshund', 'cavalier', 'beagle', 'piglet'] as const;
export type Companion = (typeof COMPANIONS)[number];
/** What each is called until the player finds another name. */
export const COMPANION_NAMES = { mudge: 'Mudge', dachshund: 'Waldi', cavalier: 'Duchess', beagle: 'Waffles', piglet: 'Piglet' } as const satisfies Record<Companion, string>;
/** How many letters a name has at the most. */
export const NAME_MOST = 10;
/** What nobody sees, or what upsets the line that it stands in. The joiners and the two marks that choose how a sign is drawn are seen to by themselves. */
const UNSEEN = /(?!\u200C|\u200D|\uFE0E|\uFE0F)[\p{Default_Ignorable_Code_Point}\p{Cs}\p{Co}\u2800\uFFF9-\uFFFB]|(?!\s)\p{Cc}/gu;
/** The scripts that write with joiners. In any other nobody sees them. */
const JOINING = new RegExp(`[${['Arab', 'Syrc', 'Mong', 'Deva', 'Beng', 'Guru', 'Gujr', 'Orya', 'Taml', 'Telu', 'Knda', 'Mlym', 'Sinh', 'Khmr', 'Mymr', 'Tibt'].map((name) => `\\p{scx=${name}}`).join('')}]`, 'u');
/** A joiner stays between two letters of such a script, and one of the two also between pictures. The marks for how a sign is drawn stay after a picture, and in a number on a key. Nothing here looks behind itself, as a phone from before 2023 would not start with that. */
const joined = (text: string): string => text
  .replace(/(\p{Extended_Pictographic}?)([\uFE0E\uFE0F])(?!\u20E3)/gu, (all: string, sign: string) => (sign === '' ? '' : all))
  .replace(/(.?)([\u200C\u200D])(?=(.?))/gu, (all: string, before: string, joiner: string, after: string) => ((JOINING.test(before) && JOINING.test(after)) || (joiner === '\u200D' && /[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F]/u.test(before) && /\p{Extended_Pictographic}/u.test(after)) ? all : before));
/** A text without anything that nobody sees. What is taken out can leave a joiner alone, so this goes on until nothing changes. */
export function visible(text: string): string { let was = '', now = text; while (now !== was) { was = now; now = joined(now.replace(UNSEEN, '')); } return now; }
/** A name as it is kept: at most so many letters of any script, and nothing in it that nobody sees. Where nothing is left, the one to start with. */
export function nameFor(who: Companion, wanted: unknown): string {
  const tidy = (text: string): string => visible(text).replace(/\s+/gu, ' ').trim(), cut = (text: string): string => Array.from(text).slice(0, NAME_MOST).join('');
  let name = '', next = typeof wanted === 'string' ? wanted : '';
  // The cut can leave a joiner alone too, and is only made in what is tidy.
  while (next !== name) { name = next; next = tidy(name); if (next === name) next = cut(name); }
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(name) ? name : COMPANION_NAMES[who];
}
export const isCompanion = (value: unknown): value is Companion => (COMPANIONS as readonly unknown[]).includes(value);

export const FENCE = 6_000, IRRIGATION = 5_000, PUPPY = 2_500;
/** `hire` is a dog and its handler for one morning. */
export const COSTS = { upkeep: 700, dog: 40, hire: 150, kilo: 25, pump: 100, hay: 250 } as const;
export const OFF_FARM = { pays: 150, most: 2 } as const;
export const TOUR = { base: 80, each: 28, most: 2 } as const;

/** What a kilogram of ripe black truffle fetches in an ordinary year. */
export const PRICE = 1_000;
export const SALE = { broker: 0.7, restaurant: 1, unripe: 0.2, over: 0.5, brumale: 0.25, penalty: 0.4, dryYear: 1.3, swing: 0.25 } as const;
export const CONTRACTS = [0, 1, 2, 5, 10, 15, 20, 30, 40] as const;

export const RATINGS = { A: { rate: 0.06, line: 1 }, B: { rate: 0.075, line: 0.6 }, C: { rate: 0.1, line: 0.3 }, D: { rate: 0.14, line: 0 } } as const;
export type Rating = keyof typeof RATINGS;
export const LAND = 40_000;

/** `takes` is the share of every sale that goes to whoever bought it, and `pays` what is left of a price once the co-op has had its part. */
export const LIFELINES = {
  share: { cash: 20_000, takes: 0.25 },
  coop: { cash: 13_000, pays: 0.9 },
  caravan: { cash: 9_000 },
} as const;
export type Lifeline = keyof typeof LIFELINES;

export const seasonOf = (season: number): Season => SEASONS[season % 4] ?? 'spring';
export const yearOf = (season: number): number => Math.floor(season / 4);

export const VISITS = {
  /** Never two seasons running. After that this often, and for certain after so many empty ones while the orchard is young. */
  chance: 0.45, atMost: 3, untilYear: 5,
  /** How often it is a kind that has not been photographed yet in this run, while there are both. */
  fresh: 0.8,
} as const;
export const PHOTO = {
  /** The moments of a visit. The rules count them and know no time. */
  moments: 8,
  /** How often it is whole in the frame, and how often it looks up at you. Then it faces you, and has stopped what it did. In the other moments, how often it faces you and is busy. */
  whole: 0.7, wary: 0.3, facing: 0.3, doing: 0.45,
  /** What the paper pays for each thing that is in the picture: whole, facing, doing and close. */
  mark: 40,
} as const;

/** What can stand on the two places beside the orchard. Each can be had once. */
export const THINGS = ['hives', 'sheep', 'shelter'] as const;
export type Thing = (typeof THINGS)[number];
export const FARM = {
  /** They can be bought from the spring of year 1. What comes back for one that is given up, which can only be done in spring, is a share of its price. */
  from: 4, places: 2, back: { hives: 0.5, sheep: 0.5, shelter: 0 },
  price: { hives: 300, sheep: 300, shelter: 1_000 },
  /** How many boxes come with the hives, what one more costs, and the most there can be. */
  first: 2, box: 40, boxes: 3,
  /** Jars from a box when five ripe frames are taken, and what is left of them after a summer that was not fair. Bees in the lee of grown trees bring more. */
  jars: 7, dry: 0.7, wet: 0.6, lee: 1.25,
  /** What a jar brings in autumn. In winter people come for truffles and take honey along: one jar for every so many kilos found that winter, and the others are sold for less. Then how many are sold in a season, and what is left of the price at a stand that nobody looks after. */
  honey: 8, withTruffle: 12, kilosAJar: 2, without: 5, sold: 25, alone: 0.8,
  /** The frames of a harvest, how many of them can be ripe, what one that is still open counts, how many the bees need for the winter, and how many are taken if nobody comes. */
  frames: 8, ripe: [4, 5, 6], open: 0.5, leave: 3, itself: 3,
  /** How often a strong hive is crowded in spring, how often half of the bees leave if it is let be, and what a weak one brings. */
  crowded: 0.7, swarms: 0.5, weak: 0.5,
  /** What the hooves of the sheep cost the roots of a block. How many blocks they graze is a thing of the place. */
  tread: 2.5,
  /** The seasons until the shelter stands, and what is left of a storm's bill then. */
  grown: 8, storm: 0.5,
  /** What the stand gets for postcards of a picture, for each thing that the paper pays for. */
  card: 5,
} as const;

/** What the kitchen can make of small and torn truffles. */
export const GOODS = ['butter', 'honey', 'cheese'] as const;
export type Good = (typeof GOODS)[number];
export const KITCHEN = {
  /** The kilograms that go into a batch, what these truffles count for in the quality of a basket, and the jars of plain honey that truffle honey takes. */
  takes: 0.3, small: 0.75, jars: 10,
  /** The share of a morning's truffle that is small or torn where nobody has counted it, and of what a rake brings up. */
  usual: 0.125, raked: 0.5,
  /** What the stand gets for a batch, and after how many seasons: as spring ends, or as the next autumn does. */
  pays: { butter: 150, honey: 240, cheese: 160 }, waits: { butter: 1, honey: 1, cheese: 3 },
} as const;

/** The smaller events, in the order of the plan. Their rules are in stories.ts. */
export const STORY_IDS = ['gale', 'slip', 'gaveUp', 'survey', 'load', 'tin', 'roots', 'visitors', 'broker', 'promise', 'lunch', 'guests', 'wet', 'bottle', 'chef', 'gaston', 'soft', 'labrador', 'ten', 'omelette', 'winter', 'fair', 'shiny'] as const;
export type StoryId = (typeof STORY_IDS)[number];
/** What people wish for. The rules are in wishes.ts. */
export const WISH_IDS = ['soil', 'roots', 'bird', 'noLoan', 'savings', 'lime', 'town', 'jar', 'both', 'named', 'best', 'play', 'again', 'noRake', 'three'] as const;
export type WishId = (typeof WISH_IDS)[number];
export const WISH = {
  /** How many are open at a time. */
  open: 2,
  /** What some of them bring: money, a step of the good name, and a companion's trust. */
  pays: 50, fame: 0.5, trust: 1.5,
  /** What Ms Okafor would like to see in the bank, and the pH below which a block could do with more lime. */
  savings: 5_000, sour: 7.8,
} as const;
export const STORY = {
  /** How often one comes when one fits, and after how many quiet seasons it is certain. */
  chance: 0.3, atMost: 3,
  /** One step of the good name. */
  fame: 0.5,
  /** What friends save after a storm, and what the poles and the slip cost. */
  friends: 500, poles: 250, slide: 500,
  tip: 150, tools: 100,
  /** The blocks whose roots are tested for nothing. */
  tests: 4,
  load: { cost: 50, blocks: 3, ph: 0.1, upTo: 7.6, favour: 150 },
  tin: { shut: 200, open: 250 },
  /** Night visitors: the takings of a winter that bring them, what keeps them out, how often they come otherwise, and their share. */
  raid: { from: 4_000, gate: 600, chance: 0.4, share: 0.08 },
  dusk: 400, promise: { today: 300, chance: 0.2, kept: 1_000, broken: 125 }, lunch: { cook: 100, show: 200 }, guests: { back: 100, hide: 60 },
  wet: { drains: 500, share: 0.1 }, bottle: 600, chef: { ugly: 100, best: 400 }, pig: 100,
  /** The share of a morning's truffle that is soft: in the winter in which the soil is loosened, in the one in which it is only sorted, and in each wet one after that. */
  soft: { labour: 1, loose: 0.05, sorted: 0.1, wet: 0.05 },
  /** What is paid at once for a tenth of all that flies from then on. */
  tenth: 8_000,
  /** What that tenth may well come to by the end, as the card says: between what it is for a careful grower and for a learner. */
  worth: 13_000,
  /** What a truffle for the auction would have brought, and what is paid for a trap in a window. */
  gift: 200, window: 3_000,
} as const;
