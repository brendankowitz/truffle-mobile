/** What a run says of itself at its end has to be what happened under the grass. */
import { describe, expect, it } from 'vitest';
import { LAST_SEASON, seasonOf, TREES, type JobId, type Stock } from './content';
import { ageOf, growGround } from './ground';
import { newGame } from './newGame';
import { replayOf, type Cause } from './replay';
import type { GameState } from './state';
import { apply, billOf, fits } from './step';

/** Dressings before the trees, and top-ups in how many springs after them. */
interface Plan { readonly stock: Stock; readonly limes: number; readonly tops: number; readonly topFrom?: number }
/** One orchard to its end by the rules, with money enough: only the ground is of interest here. */
function played(seed: number, { stock, limes, tops, topFrom = 1 }: Plan): { readonly state: GameState; readonly first: readonly number[] } {
  const first: number[] = [];
  const state = Object.assign(newGame(seed), { cash: 1_000_000, fence: true, irrigation: true }), now = (): GameState['phase'] => state.phase;
  const all = (job: JobId): void => {
    const ids = state.blocks.filter((block) => fits(state, job, block)).map(({ id }) => id);
    while (ids.length > 0 && billOf(state, job, ids.length, stock).labour > state.labour) ids.pop();
    if (ids.length > 0) apply(state, { type: 'job', job, blocks: ids, stock, tree: 'hazel' });
    if (job === 'plant') for (const id of ids) first[id] = state.blocks[id]?.roots ?? NaN;
  };
  while (now() !== 'over') {
    const { season } = state, year = Math.floor(season / 4);
    if (now() === 'event') apply(state, state.event?.step === 'ask' ? { type: 'answer', choice: 0 } : state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    else if (now() === 'evening') apply(state, { type: 'card', pick: state.cards[0] === 'sheep' ? 1 : 0 });
    else if (now() === 'hunt') apply(state, { type: 'hunted', result: null });
    else if (now() === 'market') apply(state, { type: 'sell' });
    else if (now() === 'won') apply(state, { type: 'stay' });
    else {
      if (season < limes) all('lime');
      if (season >= 3 && season < 8) all('plant');
      if (seasonOf(season) === 'spring' && year >= topFrom && year < topFrom + tops) all('top');
      if (seasonOf(season) === 'summer') all('tend');
      apply(state, { type: 'harvest', way: 'hire', start: 5 });
      if (now() === 'work') apply(state, { type: 'end' });
    }
  }
  expect(state.season).toBe(LAST_SEASON);
  return { state, first };
}
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);
/** The cause that is named in each orchard, and what black truffle had of that block's roots on the first day. */
const named = (plan: Plan): readonly { readonly cause: Cause; readonly first: number }[] => SEEDS.map((seed) => {
  const { first, state } = played(seed, plan), replay = replayOf(state);
  if (replay === null) throw new Error('Nothing was planted');
  return { cause: replay.cause, first: first[replay.block] ?? NaN };
});
const share = (all: readonly { readonly cause: Cause }[], wanted: Cause): number => all.filter(({ cause }) => cause === wanted).length / all.length;

describe('the cause that is named', () => {
  it.each([['no lime at all', 0, 0, 1], ['one dressing', 1, 0, 1], ['two dressings', 2, 0, 1], ['lime only once the trees were in for years', 0, 9, 4]] as const)('is the sour ground where it took good roots: %s', (_, limes, tops, topFrom) => {
    const all = named({ stock: 'certified', limes, tops, topFrom });
    expect(Math.min(...all.map(({ first }) => first))).toBeGreaterThanOrEqual(60);
    expect(share(all, 'sour')).toBe(1);
  });
  it('is never the trees where they came with roots worth having', () => {
    for (const stock of ['certified', 'bargain', 'diy'] as const) for (const limes of [0, 2, 3]) for (const { cause, first } of named({ stock, limes, tops: 0 })) if (cause === 'thin') expect(first, `${stock}, limed ${limes} times`).toBeLessThan(35);
  });
  it('is still the trees where there was hardly anything on them, in sweet ground and in sour', () => {
    expect(share(named({ stock: 'bargain', limes: 3, tops: 9 }), 'thin')).toBeGreaterThan(0.8);
    const sour = named({ stock: 'bargain', limes: 0, tops: 0 }).filter(({ first }) => first < 9);
    expect(sour.length).toBeGreaterThan(0);
    expect(share(sour, 'thin')).toBe(1);
  });
  it('is the sour ground, and not a slow one, when the trees were old enough but the orchard ended before their first fruit', () => {
    const slow = SEEDS.map((seed) => Object.assign(newGame(seed), { season: 3, cash: 1_000_000 })).filter(({ late }) => late > 0);
    expect(slow.length).toBeGreaterThan(20);
    for (const state of slow) {
      apply(state, { type: 'job', job: 'plant', blocks: [5], stock: 'certified', tree: 'hazel' });
      const block = state.blocks[5] as GameState['blocks'][number], { first } = TREES.hazel;
      for (state.season += 1; ageOf(block, state.season) < first; state.season += 1) { growGround(state); expect(replayOf(state)?.cause, `seed ${state.seed}, ${ageOf(block, state.season)} years`).toBe('young'); }
      for (; ageOf(block, state.season) < first + state.late; state.season += 1) { growGround(state); expect(replayOf(state)?.cause, `seed ${state.seed}, ${ageOf(block, state.season)} years`).toBe('sour'); }
    }
  });
});
