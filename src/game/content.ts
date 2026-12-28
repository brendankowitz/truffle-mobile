/** Every number of the game that is the same for everyone. All money is in New Zealand dollars. */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];
/** Year 0 is for the ground. Ten orchard years follow it, as in the ledgers of the design. */
export const YEARS = 11;
export const LAST_SEASON = YEARS * 4 - 1;

/** Four blocks across and five along, with twenty trees in each: 400 trees on one hectare. */
export const ACROSS = 4, ALONG = 5, BLOCKS = ACROSS * ALONG, TREES_A_BLOCK = 20;

export const LABOUR = 5;
export const START = { cash: 40_000, loan: 30_000, reputation: 3 } as const;
export const GOAL = { kg: 20 } as const;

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
  start: 6.0, spread: 0.25,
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

export const LIFELINES = {
  share: { cash: 20_000 },
  coop: { cash: 13_000 },
  caravan: { cash: 9_000 },
} as const;
export type Lifeline = keyof typeof LIFELINES;

export const seasonOf = (season: number): Season => SEASONS[season % 4] ?? 'spring';
export const yearOf = (season: number): number => Math.floor(season / 4);
