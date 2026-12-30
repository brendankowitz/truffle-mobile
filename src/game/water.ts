/** Water for one summer at a time, at a place where it is bought: the outlook, the offer, the pond, the tanker and the straw. */
import { PLACES, TREES, WATER, yearOf, type Place } from './content';
import { ageOf, expectedPh, matingShare, phShare, rivalShare } from './ground';
import { book, roll, type Block, type GameState, type Offer, type Outlook, type Sky, type Water } from './state';

/** How a run begins at a place, or null where rain and a pump are enough. */
export const newWater = ({ place }: Pick<GameState, 'place'>): Water | null => ((PLACES[place] as Place).water === null ? null : { outlook: 0, dry: 0, bid: null, lots: 0, tanker: false, pond: false, full: false, watered: [], straw: [], summers: [] });
/** Whether last summer was dry, so that the river is. In the autumn after one it is low already. */
export const isLow = ({ dry }: Pick<Water, 'dry'>): boolean => dry > 0;
/** What a lot usually costs this year, and what each offer comes to. */
export const usualPrice = (water: Pick<Water, 'outlook' | 'dry'>): number => Math.round(WATER.price[water.outlook] * (isLow(water) ? WATER.low.price : 1));
export const offerPrice = (water: Pick<Water, 'outlook' | 'dry'>, offer: Offer): number => Math.round(usualPrice(water) * WATER.offers[offer]);
/** How often an offer wins. Of what the neighbours bid, nothing else is told. */
export const offerWins = (offer: Offer): number => Math.min(1, (WATER.offers[offer] - (1 - WATER.spread)) / (2 * WATER.spread));
/** The blocks that a lot waters this year. */
export const blocksALot = (water: Pick<Water, 'dry'>): number => (isLow(water) ? WATER.low.lot : WATER.lot);
/** The blocks that all the water there is reaches this summer. */
export const reachOf = (water: Water): number => water.lots * blocksALot(water) + (water.tanker ? WATER.tanker.blocks : 0) + (water.full ? WATER.pond.blocks : 0);

/** A new spring: what was for last summer is over, and the outlook is told. It stands on the last summer alone. */
export function openSpring(state: GameState): void {
  const { water } = state;
  if (water === null) return;
  const chance = roll(state), [first, second] = WATER.outlook[isLow(water) ? 1 : 0];
  water.outlook = chance < first ? 0 : chance < first + second ? 1 : 2;
  water.bid = null; water.lots = 0; water.tanker = false; water.watered = []; water.straw = [];
}
/** What the summer will be, by its outlook. Rolled only as it ends, so that no screen and no save can give it away. */
export function summerSky(outlook: Outlook, chance: number): Sky {
  const dry = WATER.dry[outlook];
  return chance < dry ? 'dry' : chance < dry + (1 - dry) * WATER.fair ? 'fair' : 'wet';
}

/** What a block would lose by thirst, as far as anybody knows: next winter's crop first, and of trees too young for one the oldest. */
function wouldLose(block: Block, season: number): number {
  if (block.tree === null) return -1;
  const { crop } = TREES[block.tree], age = ageOf(block, season), { roots, rival, mating } = block.known, ph = expectedPh(block, season), middle = (span: { lo: number; hi: number } | null, else_: number): number => (span === null ? else_ : (span.lo + span.hi) / 2);
  const share = (crop[Math.min(age, crop.length - 1)] ?? 0) * (1 - WATER.bears[block.tree][0]);
  return (share + age * 0.001) * middle(roots, 60) * (ph === null ? 1 : phShare(ph)) * rivalShare(middle(rival, 0)) * (mating === null ? 1 : matingShare(mating.value));
}
/** The pipes run to the blocks that bear best, as far as is known, and to none that is bare. Those that have water keep it. */
function runPipes(state: GameState): void {
  const { water, season } = state;
  if (water === null) return;
  const others = state.blocks.filter(({ id, tree }) => tree !== null && !water.watered.includes(id)).sort((a, b) => wouldLose(b, season) - wouldLose(a, season) || a.id - b.id).map(({ id }) => id);
  water.watered = [...water.watered, ...others].slice(0, reachOf(water));
  water.straw = water.straw.filter((id) => !water.watered.includes(id));
}
/** Where trees have been cleared, nothing is watered and no straw counts. In summer the water that is left over goes to the next block at once, for no labour, as the pipes are open. */
export function leaveBare(state: GameState): void {
  const { water, season } = state, stands = (id: number): boolean => state.blocks[id]?.tree != null;
  if (water === null) return;
  water.watered = water.watered.filter(stands); water.straw = water.straw.filter(stands);
  if (season % 4 === 1) runPipes(state);
}
/** What it takes to open the pipes to so many blocks. */
export const pipeLabour = (blocks: number): number => Math.ceil(blocks / WATER.pipes);
/** A new summer: the pipes are opened, before anything else is done. */
export function openSummer(state: GameState): void {
  if (state.water === null) return;
  runPipes(state);
  state.labour = Math.max(0, state.labour - pipeLabour(state.water.watered.length));
}

/** What the lots of this summer cost in spring, also when one of them has been parted with. For after the summer, when it stands in the notes. */
export function paidForLots({ bid: offered, summers }: Pick<Water, 'bid' | 'summers'>): number {
  const last = summers.at(-1);
  return offered?.won !== true || last === undefined ? 0 : offered.lots * offerPrice({ outlook: last.outlook, dry: last.low ? 1 : 0 }, offered.offer);
}

const isOffer = (offer: unknown): offer is Offer => offer === 0 || offer === 1 || offer === 2;
/** Whether so many lots can be bid for at that price. There is one offer a spring. */
export const canBid = ({ water, season, cash }: GameState, lots: number, offer: Offer): boolean => water !== null && season % 4 === 0 && water.bid === null && Number.isInteger(lots) && lots >= 1 && lots <= WATER.most && isOffer(offer) && cash >= lots * offerPrice(water, offer);
export function bid(state: GameState, lots: number, offer: Offer): void {
  const { water } = state;
  if (water === null || !canBid(state, lots, offer)) return;
  // What the neighbours offer is made up here and then forgotten, so that no save and no screen holds it.
  const won = 1 - WATER.spread + 2 * WATER.spread * roll(state) <= WATER.offers[offer];
  water.bid = { lots, offer, won };
  if (won) { water.lots = lots; book(state, 'Water', -lots * offerPrice(water, offer)); }
}
/** A tanker is for whoever tried to buy and was outbid. Nobody who never bid gets one, nor anybody who had a lot and parted with it. */
export const canCallTanker = ({ water, season, cash }: GameState): boolean => water !== null && season % 4 === 1 && water.bid !== null && !water.bid.won && !water.tanker && cash >= WATER.tanker.cost;
export function callTanker(state: GameState): void {
  const { water } = state;
  if (water === null || !canCallTanker(state)) return;
  water.tanker = true; book(state, 'A tanker of water', -WATER.tanker.cost);
  runPipes(state);
}
/** Whether a block can have straw: in summer, under trees, where no water comes. */
export const canStraw = ({ water, season }: GameState, { id, tree }: Block): boolean => water !== null && season % 4 === 1 && tree !== null && !water.watered.includes(id) && !water.straw.includes(id);
export const strawBill = (blocks: number): { readonly labour: number; readonly cash: number } => ({ labour: Math.ceil(blocks / WATER.straw.blocks), cash: Math.round((blocks * WATER.straw.cost) / WATER.straw.blocks) });
export function spreadStraw(state: GameState, ids: readonly number[]): void {
  const { water } = state, blocks = [...new Set(ids)].flatMap((id) => state.blocks[id] ?? []).filter((block) => canStraw(state, block)), { labour, cash } = strawBill(blocks.length);
  if (water === null || blocks.length === 0 || labour > state.labour || cash > state.cash) return;
  state.labour -= labour; book(state, 'Straw', -cash);
  water.straw = [...water.straw, ...blocks.map(({ id }) => id)];
}
/** One lot goes next door, and the pipes with it. */
export function giveLot(state: GameState): void { const { water } = state; if (water === null || water.lots === 0) return; water.lots -= 1; water.watered = water.watered.slice(0, reachOf(water)); }

/** The end of a season: a pond fills in rain, and a summer goes into the notes and leaves the pond empty. After the ground has had its season. */
export function closeWater(state: GameState): void {
  const { water, sky, season } = state;
  if (water === null) return;
  if (season % 4 !== 1) { if (water.pond && (sky === 'wet' || sky === 'storm')) water.full = true; return; }
  const { outlook, bid: offered, tanker, watered, straw } = water, trees = state.blocks.filter(({ tree }) => tree !== null);
  water.summers.push({ year: yearOf(season), outlook, low: isLow(water), offer: offered?.offer ?? null, asked: offered?.lots ?? 0, lots: water.lots, tanker, pond: water.full, dry: sky === 'dry', watered: watered.length, straw: straw.length, thirsty: trees.filter(({ thirsty }) => thirsty).length });
  water.dry = sky === 'dry' ? water.dry + 1 : 0; water.full = false;
}
/** Whether last summer left a block dry, where water is bought. It is to be seen until the next spring. */
export const isParched = ({ water, season }: Pick<GameState, 'water' | 'season'>, { tree, thirsty }: Block): boolean => water !== null && tree !== null && thirsty && water.summers.at(-1)?.year === yearOf(season);
