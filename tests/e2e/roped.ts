/** Orchards with a rope and old oaks at a chosen moment, for the tests of their pages in node and in the browser. */
import { newGame } from '@game/newGame';
import type { GameState, Rope } from '@game/state';
import { apply } from '@game/step';

export type Roped = GameState & { rope: Rope };
/** A winter there with trees that bear, and so many mornings that have been out. `days` are market days of the winter before. */
export function winter({ seed = 1, mornings = 2, days = 0, labour = 5 } = {}): Roped {
  const state = newGame(seed, undefined, 'quercy'), { rope } = state; if (rope === null) throw new Error('no rope');
  Object.assign(state, { season: 19, phase: 'work', event: null, seen: ['wrong'], cash: 30_000, labour, firstTruffle: 15, years: Array.from({ length: 5 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })) });
  for (const block of state.blocks) Object.assign(block, { tree: 'oak', stock: null, planted: -80, roots: 90, room: 95, unsoured: 90, rival: 0, ph: 7.9, water: 80, tired: 20 });
  for (let i = 0; i < days; i += 1) rope.days.push({ year: 3, street: 'some', offer: 'low', how: 'nod', kg: 4, price: 900, rope: 700, money: 3_600, well: true });
  for (let i = 0; i < mornings; i += 1) { apply(state, { type: 'harvest', way: 'hire', block: i }); if (state.phase === 'hunt') apply(state, { type: 'hunted', result: null }); }
  return { ...state, rope };
}
/** An autumn with a forecast. */
export function autumn(outlook: 0 | 1 | 2, seed = 1): GameState { const state = winter({ seed, mornings: 0 }); Object.assign(state, { season: 18, labour: 5, crop: null, ferris: null }); if (state.danger === null) throw new Error('no danger'); state.danger.outlook = outlook; return state; }
/** One with a gale warning that comes true as the season ends. */
export function blows(): GameState {
  for (let seed = 1; seed < 100; seed += 1) { const state = autumn(2, seed), next = structuredClone(state); apply(next, { type: 'end' }); if (next.danger?.struck != null) return state; }
  throw new Error('No gale comes any more');
}
