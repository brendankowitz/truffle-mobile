import { BLOCKS, LABOUR, PLACES, REPUTATION, type Companion, type PlaceId } from './content';
import { newDog } from './cards';
import { NATURE } from './dog';
import { mixSeed, createRng } from './rng';
import { between, roll, type Block, type Dog, type GameState } from './state';

/** What a finished orchard leaves for the next. */
export interface Carry { readonly cash: number; readonly reputation: number; /** Whether the companion comes along. */ readonly mudge: boolean; /** Which one. Mudge, when none is named. */ readonly who?: Companion }
export const NOTHING: Carry = { cash: 0, reputation: 0, mudge: false };

/** A companion that comes along is half schooled, and trusts the player as far as it trusts anybody. */
function oldFriend(who?: Companion): Dog { const dog = newDog(who); return { ...dog, schooling: 2.5, bond: Math.min(6, NATURE[dog.name].trust) }; }

export function newGame(seed: number, carry: Carry = NOTHING, place: PlaceId = 'gisborne'): GameState {
  const { cash, loan, storms } = PLACES[place];
  const luck = createRng(mixSeed(seed, 77)), slow = luck.next(), stormy = luck.next(), when = luck.next();
  const state: GameState = {
    version: 1, place, seed: seed >>> 0, rng: mixSeed(seed, 1), season: 0, phase: 'work', labour: LABOUR, cash: cash + loan + carry.cash, loan, owed: 0, rating: 'B', strikes: 0, goodYears: 0,
    reputation: REPUTATION + carry.reputation, blocks: [], fence: false, irrigation: false, dog: carry.mudge ? oldFriend(carry.who) : null, sky: 'fair',
    late: slow < 0.62 ? 0 : slow < 0.9 ? 1 : 2, storm: stormy < 0.5 ? storms[Math.floor(when * storms.length)] ?? null : null, dryYear: false, market: 1, signed: 0, worked: 0, tours: 0, hunted: [], sold: false, start: null, ferris: null, crop: null, luck: 1,
    event: null, seen: [], cards: [], dealt: [], perks: { limeHalf: false, treesOff: false, labour: 0, rain: 0, chef: false, forecast: null, tours: 0, noInterest: false }, news: [], tale: [],
    years: [{ year: 0, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: cash + loan }], bestKg: 0, firstTruffle: null, lifeline: null, won: false, ending: null,
  };
  for (let id = 0; id < BLOCKS; id += 1) state.blocks.push(newBlock(state, id));
  state.sky = roll(state) < 0.5 ? 'fair' : 'wet';
  return state;
}
export const newBlock = (state: GameState, id: number, { ph, spread, water } = PLACES[state.place].ground): Block => ({
  id, tree: null, stock: null, planted: null, ph: ph + between(state, -spread, spread), water, roots: 0, unsoured: 0, room: 0, rival: 0, mating: 50, thirsty: false, hurt: 0, doses: 0, topped: 0, tended: false, limed: false, brule: false, flies: false, given: 0, last: null,
  known: { ph: null, water: null, roots: null, rival: null, mating: null }, notes: [],
});
