/** The things that happen to an orchard, some at any place and some at one alone, and what comes of each answer. */
import { FENCE, seasonOf, yearOf } from './content';
import { tourPays } from './money';
import { giveLot, isLow, usualPrice } from './water';
import { cropOf, note } from './ground';
import { book, roll, type EventId, type GameState, type Outcome } from './state';

/** What the books call it when passing off the wrong truffle was found out. */
export const APOLOGY = 'Money back, with an apology';
/** What each really was. It is asked afterwards. */
export const LABELS: Readonly<Record<EventId, 'true' | 'inspired' | 'tall'>> = { pigs: 'true', wrong: 'inspired', cabbage: 'tall', neighbour: 'inspired', weeks: 'true' };
/** What the farmer next door pays for a lot. Visitors of the Truffle Weeks pay what a tour does. */
export const lotSells = ({ water }: GameState): number => (water === null ? 0 : usualPrice(water));
export interface Choice { readonly labour?: number; readonly cash?: number }
export function choicesOf(state: GameState, id: EventId): readonly Choice[] {
  if (id === 'pigs') return [state.fence ? { labour: 1 } : { cash: FENCE }, { labour: 2 }, {}];
  if (id === 'weeks') return [{ labour: 1 }, {}];
  return id === 'cabbage' ? [{ labour: 1 }, { cash: 150 }, {}] : [{}, {}, {}];
}
export const canChoose = (state: GameState, id: EventId, choice: number): boolean => {
  const { labour = 0, cash = 0 } = choicesOf(state, id)[choice] ?? { labour: Infinity };
  return state.labour >= labour && (cash === 0 || state.cash >= cash);
};

/** What a new season brings, if anything. */
export function happens(state: GameState): EventId | null {
  const season = seasonOf(state.season), next = { ...state, season: state.season + (season === 'autumn' ? 1 : 0) }, fruit = state.blocks.some((block) => cropOf(next, block).black > 0.02);
  if (season === 'autumn' && fruit && !state.seen.includes('pigs')) return 'pigs';
  // It goes by the outlook and by last summer, as nobody knows yet what this one will be.
  if (season === 'summer' && state.water !== null && isLow(state.water) && state.water.outlook === 2 && state.water.lots > 0 && !state.seen.includes('neighbour')) return 'neighbour';
  if (season === 'winter' && state.water !== null && fruit && state.firstTruffle !== null && !state.seen.includes('weeks')) return 'weeks';
  return season === 'winter' && yearOf(state.season) >= 6 && fruit && !state.seen.includes('cabbage') && roll(state) < 0.5 ? 'cabbage' : null;
}
export function begin(state: GameState, id: EventId): void { state.event = { id, step: 'ask', choice: -1, outcome: '', right: false }; state.seen.push(id); state.phase = 'event'; }

function rooted(state: GameState, blocks: number, harm: number): void {
  const fruit = state.blocks.filter(({ tree }) => tree !== null).sort((a, b) => b.roots - a.roots);
  for (const block of fruit.slice(0, blocks)) { block.hurt = Math.min(0.8, block.hurt + harm); note(state, block, 'pigs', harm); }
}
/** Does what was chosen, and returns the name of what came of it. */
export function answer(state: GameState, choice: number): Outcome | '' {
  const { event } = state;
  if (event === null) return '';
  const { labour = 0, cash = 0 } = choicesOf(state, event.id)[choice] ?? {}, luck = roll(state);
  state.labour -= labour;
  if (event.id === 'pigs') {
    if (choice === 0) { if (cash > 0) { state.fence = true; book(state, 'A fence, in a hurry', -cash); } return state.fence && cash === 0 ? 'walked' : 'fenced'; }
    if (choice === 1) { if (luck < 0.25) { rooted(state, 3, 0.15); return 'guardedSome'; } return 'guarded'; }
    if (state.fence) { if (luck < 0.2) { rooted(state, 3, 0.2); return 'gap'; } return 'held'; }
    rooted(state, 9, 0.35);
    return 'eaten';
  }
  if (event.id === 'cabbage') {
    if (choice === 0) return 'waited';
    if (choice === 1) { book(state, 'A roast for next door', -cash); return 'bribed'; }
    state.luck = luck < 0.35 ? 1.1 : 0.7;
    return luck < 0.35 ? 'ferrisRight' : 'ferrisWrong';
  }
  if (event.id === 'neighbour') {
    if (choice === 0) { giveLot(state); state.reputation = Math.min(10, state.reputation + 1); return 'gave'; }
    if (choice === 1) { book(state, 'A lot of water, sold', lotSells(state)); giveLot(state); return 'sold'; }
    return 'kept';
  }
  if (event.id === 'weeks') {
    if (choice !== 0) return 'peace';
    book(state, 'Truffle Weeks', tourPays(state)); state.reputation = Math.min(10, state.reputation + 1);
    return 'opened';
  }
  if (choice === 0) { state.reputation = Math.min(10, state.reputation + 1); return 'honest'; }
  if (choice === 1) { state.reputation = Math.min(10, state.reputation + 1); return 'pulled'; }
  if (luck < 0.5) { state.reputation = Math.max(0, state.reputation - 3); book(state, APOLOGY, -1_500); return 'caught'; }
  return 'away';
}
