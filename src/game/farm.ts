/** The small farm beside the orchard: a stand, and two places for three things. Nobody needs it to win, and chance is asked only for what is there. */
import { isWhole } from './check';
import { BEETLES, FARM, PLACES, seasonOf, THINGS, type Thing } from './content';
import { sellBatch } from './kitchen';
import { book, clamp, roll, type Block, type Farm, type GameState } from './state';

export const NO_FARM = (): Farm => ({ places: Array.from({ length: FARM.places }, () => null), boxes: 0, weak: false, tired: false, crowded: false, frames: null, taken: null, jars: 0, minded: false, grazed: false, batch: null });
const placeOf = ({ farm }: GameState, what: Thing): Farm['places'][number] => farm.places.find((place) => place?.what === what) ?? null;
export const has = (state: GameState, what: Thing): boolean => placeOf(state, what) !== null;
/** Whether the shelter trees are tall enough to help. */
export const isGrown = (state: GameState): boolean => { const trees = placeOf(state, 'shelter'); return trees !== null && state.season - trees.since >= FARM.grown; };
export const stormBill = (state: GameState, cost: number): number => cost * (isGrown(state) ? FARM.storm : 1);

/** What comes back for the thing on a place when it goes. */
export const backAt = ({ farm }: GameState, at: number): number => { const there = farm.places[at] ?? null; return there === null ? 0 : FARM.price[there.what] * FARM.back[there.what]; };
/** What it takes to put a thing on a place, less what comes back for the one that goes. Below nothing it brings money. */
export const priceAt = (state: GameState, at: number, what: Thing | null): number => (what === null ? 0 : FARM.price[what]) - backAt(state, at);
/** Whether what is on a place has to stay for now. A mind is changed in spring, and a new thing has a year to show what it is good for. */
export const isSettled = ({ farm, season }: GameState, at: number): boolean => { const there = farm.places[at] ?? null; return there !== null && (seasonOf(season) !== 'spring' || there.since === season); };
/** Whether the bees are left too little of their honey, when so many frames stay in the hive. */
export const tires = (left: number): boolean => left < FARM.leave;
/** What `priceAt` says, or null where it cannot be done now. */
export function costOf(state: GameState, at: number, what: Thing | null): number | null {
  if (!isWhole(at, 0, FARM.places - 1) || state.season < FARM.from) return null;
  const there = state.farm.places[at] ?? null;
  if (what === null ? there === null : !(THINGS as readonly unknown[]).includes(what) || has(state, what)) return null;
  if (isSettled(state, at)) return null;
  const cost = priceAt(state, at, what);
  return cost > 0 && cost > state.cash ? null : cost;
}
const NAMES = { hives: 'Hives', sheep: 'Sheep', shelter: 'Shelter trees' } as const satisfies Record<Thing, string>;
/** What would be left where somebody buys the second thing for the farm in the first year that has any, and it leaves too little to stand on. Only for a place that says so. */
export function leavesShort(state: GameState, at: number, what: Thing): number | null {
  const { beetles, season, farm, cash } = state, left = cash - priceAt(state, at, what);
  return beetles !== null && season < FARM.from + 4 && farm.places[at] === null && farm.places.some((place) => place !== null) && left < BEETLES.keep ? left : null;
}
export function settleOn(state: GameState, at: number, what: Thing | null): void {
  const { farm } = state;
  if (costOf(state, at, what) === null) return;
  const there = farm.places[at] ?? null;
  if (there !== null) {
    book(state, NAMES[there.what], backAt(state, at));
    if (there.what === 'hives') Object.assign(farm, { boxes: 0, weak: false, tired: false, crowded: false, frames: null, taken: null });
  }
  farm.places[at] = what === null ? null : { what, since: state.season };
  if (what === null) return;
  book(state, NAMES[what], -FARM.price[what]);
  if (what === 'hives') farm.boxes = FARM.first;
}

/** More room for the bees, so that none of them leave. Past the last box it is only for this summer. */
export const canBox = ({ farm, cash }: GameState): boolean => farm.crowded && cash >= FARM.box;
export function addBox(state: GameState): void {
  const { farm } = state;
  if (!canBox(state)) return;
  book(state, 'Hives', -FARM.box); farm.boxes = Math.min(FARM.boxes, farm.boxes + 1); farm.crowded = false;
}
export function takeHoney(state: GameState, take: readonly number[]): void {
  const { farm } = state, { frames } = farm, chosen = [...new Set(take)];
  if (frames === null || !chosen.every((at) => isWhole(at, 0, FARM.frames - 1))) return;
  const ripe = chosen.filter((at) => frames[at]).length;
  farm.taken = { ripe, open: chosen.length - ripe }; farm.frames = null;
}
/** The jars of a harvest. Nobody knows them before the summer is over. */
export function jarsOf(state: GameState, { ripe, open }: NonNullable<Farm['taken']>): number {
  const { boxes, weak } = state.farm, sky = state.sky === 'dry' ? FARM.dry : state.sky === 'wet' ? FARM.wet : 1;
  return Math.round(boxes * FARM.jars * (ripe + open * FARM.open) / 5 * sky * (weak ? FARM.weak : 1) * (isGrown(state) ? FARM.lee : 1));
}
/** Sells jars, as many as are bought in a season. */
function sellJars(state: GameState, jars: number, worth: (sold: number) => number): void { const sold = Math.min(jars, state.farm.jars, FARM.sold); state.farm.jars -= sold; book(state, 'Honey', worth(sold)); }
/** What so many jars bring in a winter with so many kilos of truffle. */
export const winterWorth = (jars: number, kg: number): number => { const along = Math.min(jars, Math.floor(kg / FARM.kilosAJar)); return along * FARM.withTruffle + (jars - along) * FARM.without; };
/** Whether there is honey to be sold or kept, and nobody has said which. */
export const canStock = ({ season, farm }: GameState): boolean => seasonOf(season) === 'autumn' && farm.jars > 0 && !farm.minded;
/** The most that can be kept, so that all is sold by the end of the winter. */
export const mostKept = ({ farm }: GameState): number => Math.min(farm.jars, FARM.sold);
/** Whether anything is on the shelf of the stand: honey, a batch from the kitchen, or postcards. */
export const hasGoods = ({ farm, wild }: GameState): boolean => farm.jars > 0 || farm.batch !== null || Object.keys(wild.photos).length > 0;
/** How many jars go now and how many in winter, when so many are kept. */
export const shelfPlan = ({ farm }: GameState, keep: number): { readonly now: number; readonly later: number } => { const now = Math.min(farm.jars - keep, FARM.sold); return { now, later: Math.min(farm.jars - now, FARM.sold) }; };
export function stock(state: GameState, keep: number): void {
  if (!canStock(state) || !isWhole(keep, 0, mostKept(state))) return;
  state.farm.minded = true;
  sellJars(state, shelfPlan(state, keep).now, (sold) => sold * FARM.honey);
}
/** What is left for the sheep: the blocks with trees that nobody has weeded this year. */
export const toGraze = (state: GameState): readonly Block[] => state.blocks.filter(({ tree, tended }) => tree !== null && !tended);
/** Whether the sheep can go on the orchard. Where all is weeded they would only tread on the roots. */
export const canGraze = (state: GameState): boolean => seasonOf(state.season) === 'spring' && has(state, 'sheep') && !state.farm.grazed && toGraze(state).length > 0;
/** They count as weeded for the year. Nobody has worked on them for that. */
export function graze(state: GameState, ids: readonly number[]): void {
  if (!canGraze(state)) return;
  const blocks = [...new Set(ids)].map((id) => state.blocks[id]).filter((block): block is Block => block !== undefined && block.tree !== null);
  if (blocks.length === 0 || blocks.length > PLACES[state.place].graze) return;
  state.farm.grazed = true;
  for (const block of blocks) { block.tended = true; block.roots = clamp(block.roots - FARM.tread, 0, block.room); block.unsoured = clamp(block.unsoured - FARM.tread, 0, block.room); }
}

export type Ask = 'crowded' | 'graze' | 'honey' | 'shelf';
/** What waits for an answer this season. None of it holds the season up. */
export const asksOf = (state: GameState): readonly Ask[] => [...state.farm.crowded ? ['crowded'] as const : [], ...canGraze(state) ? ['graze'] as const : [], ...state.farm.frames !== null ? ['honey'] as const : [], ...canStock(state) ? ['shelf'] as const : []];

/** What a new season asks of the farm. */
export function farmOpens(state: GameState): void {
  const { farm } = state, now = seasonOf(state.season);
  if (now === 'spring') farm.grazed = false;
  if (!has(state, 'hives')) return;
  if (now === 'spring') { farm.weak = farm.tired; farm.tired = false; farm.crowded = !farm.weak && roll(state) < FARM.crowded; }
  if (now === 'summer') {
    // Which of the eight are ripe: as many as there are, drawn from all of them.
    let ripe = FARM.ripe[Math.floor(roll(state) * FARM.ripe.length)] ?? 0;
    farm.frames = Array.from({ length: FARM.frames }, (_, at) => { const is = roll(state) * (FARM.frames - at) < ripe; if (is) ripe -= 1; return is; });
  }
}
/** What becomes of a question that nobody has answered, and of the summer's honey. */
export function farmEnds(state: GameState): void {
  const { farm } = state, now = seasonOf(state.season);
  if (farm.batch?.ready === state.season) sellBatch(state);
  if (now === 'spring') {
    if (farm.crowded && roll(state) < FARM.swarms) farm.weak = true;
    farm.crowded = false;
    // Left to themselves they keep to the ground they know, so that the other blocks are never trodden.
    if (canGraze(state)) graze(state, toGraze(state).slice(0, PLACES[state.place].graze).map(({ id }) => id));
  }
  if (now === 'summer' && has(state, 'hives')) {
    const taken = farm.taken ?? (farm.frames === null ? null : { ripe: FARM.itself, open: 0 });
    if (taken !== null) { farm.jars += jarsOf(state, taken); farm.tired = tires(FARM.frames - taken.ripe - taken.open); }
    farm.frames = null; farm.taken = null; farm.minded = false;
  }
  if (canStock(state)) sellJars(state, farm.jars, (sold) => sold * FARM.honey * FARM.alone);
  // After the last basket, so that all of the winter's truffle counts.
  if (now === 'winter') { const kg = state.years.at(-1)?.kg ?? 0; sellJars(state, farm.jars, (sold) => winterWorth(sold, kg) * (farm.minded ? 1 : FARM.alone)); farm.minded = false; }
}
