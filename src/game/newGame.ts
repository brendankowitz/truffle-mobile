import { BLOCKS, LABOUR, PLACES, REPUTATION, type Companion, type Place, type PlaceId } from './content';
import { newBox } from './box';
import { newDog } from './cards';
import { newBeetles } from './beetles';
import { newDanger } from './disaster';
import { newRope } from './rope';
import { NATURE } from './dog';
import { NO_FARM } from './farm';
import { NO_VISITS } from './photo';
import { mixSeed, createRng } from './rng';
import { newWater, openSpring } from './water';
import { NO_WISHES, wishesOpen } from './wishes';
import { between, book, roll, type Block, type Dog, type GameState } from './state';

/** What a finished orchard leaves for the next. */
export interface Carry { readonly cash: number; readonly reputation: number; /** Whether the companion comes along. */ readonly mudge: boolean; /** Which one. Mudge, when none is named. */ readonly who?: Companion; /** What it is called. */ readonly called?: string }
export const NOTHING: Carry = { cash: 0, reputation: 0, mudge: false };

/** A companion that comes along is half schooled, and trusts the player as far as it trusts anybody. */
function oldFriend({ who, called }: Carry): Dog { const dog = newDog(who, called); return { ...dog, schooling: 2.5, bond: Math.min(6, NATURE[dog.name].trust) }; }

export function newGame(seed: number, carry: Carry = NOTHING, place: PlaceId = 'gisborne'): GameState {
  const { cash, loan, storms, price } = PLACES[place];
  const luck = createRng(mixSeed(seed, 77)), slow = luck.next(), stormy = luck.next(), when = luck.next();
  const state: GameState = {
    version: 1, place, seed: seed >>> 0, rng: mixSeed(seed, 1), season: 0, phase: 'work', labour: LABOUR, cash: cash + loan + carry.cash, loan, owed: 0, rating: 'B', strikes: 0, goodYears: 0,
    reputation: REPUTATION + carry.reputation, blocks: [], fence: false, irrigation: false, water: null, box: newBox(place), rope: newRope(place), beetles: newBeetles(place), danger: newDanger(place), dog: carry.mudge ? oldFriend(carry) : null, sky: 'fair',
    late: slow < 0.62 ? 0 : slow < 0.9 ? 1 : 2, storm: stormy < 0.5 ? storms[Math.floor(when * storms.length)] ?? null : null, wild: NO_VISITS(), farm: NO_FARM(), dryYear: false, market: 1, signed: 0, worked: 0, tours: 0, hunted: [], sold: false, start: null, ferris: null, crop: null, luck: 1,
    event: null, seen: [], lastEvent: null, later: [], takings: 0, wishes: NO_WISHES(), cards: [], dealt: [], perks: { limeHalf: false, treesOff: false, labour: 0, rain: 0, chef: false, forecast: null, tours: 0, noInterest: false }, news: [], tale: [],
    years: [{ year: 0, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: cash + loan }], bestKg: 0, firstTruffle: null, lifeline: null, won: false, ending: null,
  };
  for (let id = 0; id < BLOCKS; id += 1) state.blocks.push(newBlock(state, id));
  book(state, 'The orchard', -price);
  settle(state);
  state.sky = roll(state) < 0.5 ? 'fair' : 'wet';
  state.water = newWater(state); openSpring(state);
  wishesOpen(state);
  return state;
}
/** The trees that stand there already. Nothing is known of them, and no block tells of itself. */
function settle(state: GameState): void {
  const { found, old } = PLACES[state.place] as Place;
  if (found === null) return;
  const kinds = found.states.flatMap((one) => Array.from({ length: one.of }, () => one)), span = ([from, to]: readonly [number, number]): number => between(state, from, to);
  for (const block of state.blocks) {
    const [kind] = kinds.splice(Math.floor(roll(state) * kinds.length), 1);
    if (kind === undefined) return;
    block.tree = roll(state) < found.oaks ? 'oak' : 'hazel'; block.planted = 2 - 4 * Math.round(span(found.age));
    block.ph = span(kind.ph); block.roots = span(kind.roots); block.unsoured = block.roots; block.room = Math.min(95, block.roots + found.room); block.doses = found.doses; block.rival = span(kind.rival); block.mating = 50 + (roll(state) < 0.5 ? -1 : 1) * span(kind.side);
    if (old !== null) block.tired = Math.round(span(old.tired));
  }
}
export const newBlock = (state: GameState, id: number, { ph, spread, water } = PLACES[state.place].ground): Block => ({
  id, tree: null, stock: null, planted: null, ph: ph + between(state, -spread, spread), water, roots: 0, unsoured: 0, room: 0, rival: 0, mating: 50, thirsty: false, hurt: 0, tired: 0, barren: 0, doses: 0, topped: 0, tended: false, limed: false, brule: false, flies: false, given: 0, last: null,
  known: { ph: null, water: null, roots: null, rival: null, mating: null }, notes: [],
});
