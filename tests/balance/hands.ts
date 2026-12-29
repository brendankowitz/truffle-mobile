/** People with a camera. They see what is in a moment, and nothing of the ones to come. */
import { momentsOf, type Moment, type Shot } from '@game/photo';
import { createRng, mixSeed } from '@game/rng';
import type { GameState } from '@game/state';
import { apply } from '@game/step';

export type Hand = (seed: number) => Shot;
const LAST = 7, chance = (seed: number, salt: number): number => { const rng = createRng(mixSeed(seed, salt)); rng.next(); return Math.floor(rng.next() * (LAST + 1)); }, worth = ({ whole, facing, doing }: Moment): number => Number(whole) + Number(facing) + Number(doing);
/** Waits for as much as a moment can hold, and asks for less towards the end. */
const waits = (seed: number, nears: boolean): Shot => {
  const all = momentsOf(seed); let nearer: number | null = null;
  for (const [at, moment] of all.entries()) {
    if (nears && nearer === null && !moment.wary && (moment.doing || at >= 3)) nearer = at;
    if (worth(moment) >= (at < 5 ? 3 : at < LAST ? 2 : 0) && (!nears || nearer !== null || at >= 5)) return { nearer, at };
  }
  return { nearer, at: LAST };
};
export const HANDS = {
  any: (seed) => ({ nearer: null, at: chance(seed, 61) }),
  hasty: (seed) => ({ nearer: 0, at: chance(seed, 61) }),
  still: (seed) => waits(seed, false),
  patient: (seed) => waits(seed, true),
} satisfies Record<string, Hand>;
/** For `play`, which asks this before each thing it does: takes a picture of whatever is there, and `paid` hears what each brought. */
export const shoots = (hand: Hand, paid: (amount: number, state: GameState) => void = () => undefined) => (state: GameState): boolean => {
  const { visit } = state.wild;
  if (state.phase === 'work' && visit !== null) { const { cash } = state; apply(state, { type: 'photo', ...hand(visit.seed) }); paid(state.cash - cash, state); }
  return false;
};
