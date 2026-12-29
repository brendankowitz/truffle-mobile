/** People who take on North Canterbury. They go by what the player can know: the outlook, the price, the river, and what the blocks have shown. */
import { seasonOf, WATER, yearOf } from '@game/content';
import type { GameState, Offer, Outlook } from '@game/state';
import { apply } from '@game/step';
import { canBid, canStraw, strawBill } from '@game/water';
import { CAREFUL, raises, type Habits } from './players';

export interface Sips {
  /** How many lots, for each outlook, and at what offer. Nothing is bought before trees are old enough to lose a crop. */
  readonly lots: readonly [number, number, number]; readonly offer: readonly [Offer, Offer, Offer]; readonly from: number;
  /** The year from which it digs a pond, in the first autumn that leaves it `spare` dollars, or null. */
  readonly pond: number | null; readonly spare: number;
  /** The most labour that goes into straw in a summer, and the least outlook that it is spread for. */
  readonly straw: number; readonly fears: Outlook;
  /** The least outlook for which it calls a tanker after an offer that lost, or null. */
  readonly tanker: Outlook | null;
}
/** Buys nothing when a dry summer is unlikely, some when nobody can say, and all it can when it is likely. */
const READER: Sips = { lots: [0, 2, 3], offer: [1, 1, 2], from: 6, pond: 5, spare: 6_000, straw: 3, fears: 1, tanker: 2 };
const NOTHING: Sips = { ...READER, lots: [0, 0, 0], pond: null, straw: 0, tanker: null };

export const drinks = (sips: Sips) => (state: GameState): void => {
  const { water } = state, year = yearOf(state.season), season = seasonOf(state.season);
  if (water === null) return;
  if (season === 'spring' && year >= sips.from) for (let lots = sips.lots[water.outlook]; lots > 0; lots -= 1) if (canBid(state, lots, sips.offer[water.outlook])) { apply(state, { type: 'bid', lots, offer: sips.offer[water.outlook] }); break; }
  if (season === 'summer') {
    if (sips.tanker !== null && year >= sips.from && water.outlook >= sips.tanker) apply(state, { type: 'tanker' });
    if (year >= sips.from && water.outlook >= sips.fears) {
      const dry = state.blocks.filter((block) => canStraw(state, block)).map(({ id }) => id).slice(0, sips.straw * WATER.straw.blocks);
      while (dry.length > 0 && (strawBill(dry.length).labour > state.labour || strawBill(dry.length).cash > state.cash)) dry.pop();
      apply(state, { type: 'straw', blocks: dry });
    }
  }
  if (season === 'autumn' && sips.pond !== null && year >= sips.pond && !water.pond && state.cash >= WATER.pond.cost + sips.spare) apply(state, { type: 'buy', what: 'pond' });
};
const grower = (sips: Partial<Sips>, more: Partial<Habits> = {}): Habits => ({ ...CAREFUL, doses: 0, top: false, water: false, rounds: drinks({ ...READER, ...sips }), ...more });
const dry = (sips: Partial<Sips>, more: Partial<Habits> = {}): Habits => grower({ ...NOTHING, ...sips }, more);
const ALL: Partial<Sips> = { lots: [3, 3, 3], offer: [2, 2, 2], from: 1, pond: 1, spare: 0 }, LOW: Partial<Sips> = { lots: [0, 2, 3], offer: [0, 0, 0] }, OAK: Partial<Habits> = { tree: () => 'oak' }, MIXED: Partial<Habits> = { tree: (id) => (id % 2 ? 'oak' : 'hazel') };
/** Three ways with a pond and straw, for each kind of trees: a fair offer, a low one, both with a tanker when it fails, or none at all. */
const FAIR: Partial<Sips> = { offer: [1, 1, 1], tanker: 1 }, CHEAP: Partial<Sips> = { offer: [0, 0, 0], tanker: 1 }, NEVER: Partial<Sips> = { lots: [0, 0, 0], tanker: null, straw: 4 };
/** The learner of the other places: trains Mudge, hunts less well, plants a third in oak, and neither tests nor tends. It buys as the outlook says, at the fair price. */
const LEARNER: Partial<Habits> = { tests: false, tends: false, well: 0.5, signs: 0.5, tree: (id) => (id % 3 ? 'hazel' : 'oak'), way: 'mudge' };
export const CANTERBURY: Readonly<Record<string, Habits>> = {
  reader: grower({}),
  readerWithDog: grower({}, raises('mudge')),
  readerNoStraw: grower({ straw: 0 }),
  readerNoPond: grower({ pond: null }),
  buysAll: grower({ ...ALL, pond: null, straw: 0 }),
  buysAllPondStraw: grower(ALL),
  low: grower({ ...LOW, pond: null, straw: 0, tanker: null }),
  lowStraw: grower({ ...LOW, pond: null, tanker: null }),
  hazel: dry({}),
  hazelStraw: dry({ straw: 4 }),
  oakStraw: dry({ straw: 4 }, OAK),
  hazelFair: grower(FAIR), hazelCheap: grower(CHEAP), hazelNever: grower(NEVER),
  mixedFair: grower(FAIR, MIXED), mixedCheap: grower(CHEAP, MIXED), mixedNever: grower(NEVER, MIXED),
  oakFair: grower(FAIR, OAK), oakCheap: grower(CHEAP, OAK), oakNever: grower(NEVER, OAK),
  learner: grower({ offer: [1, 1, 1], from: 4, pond: null, straw: 0, tanker: null }, LEARNER),
  learnerStraw: grower({ offer: [1, 1, 1], from: 4, pond: null, straw: 2, tanker: null }, LEARNER),
};
