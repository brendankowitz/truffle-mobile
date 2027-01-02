/** The three stars of an orchard: what each asks for, and when a run can no longer win it. */
import { describe, expect, it } from 'vitest';
import { lastSeasonOf, PLACE_IDS, PLACES, type PlaceId } from './content';
import { newGame } from './newGame';
import { canStill, starsOf, workedOn } from './stars';
import type { GameState } from './state';
import { apply, type Command } from './step';
import { randomRun } from './testing';

/** The best winter is the best that flew where truffle is flown out. */
const at = (place: PlaceId, more: Partial<GameState> = {}): GameState => { const state = { ...newGame(9, undefined, place), ...more }; state.box?.winters.push({ year: 5, soft: 0, flown: state.bestKg, home: 0, lost: 0, beside: 0, flights: 1, money: 0 }); state.rope?.days.push({ year: 5, street: 'some', offer: 'low', how: 'watch', kg: state.bestKg, price: 700, rope: 800, money: 0, well: false }); return state; }, does = (state: GameState, ...jobs: Command[]): number => { for (const job of jobs) { state.labour = 99; state.cash = 99_000; apply(state, job); } return workedOn(state); };
const job = (what: 'top' | 'tend' | 'traps' | 'clear' | 'soil' | 'roots', ...blocks: number[]): Command => ({ type: 'job', job: what, blocks }), plant = (...blocks: number[]): Command => ({ type: 'job', job: 'plant', blocks, tree: 'hazel', stock: 'certified' });
describe('the blocks that count', () => {
  it('are those that were ever planted on bare ground, once each, whatever became of them', () => {
    const state = at('gisborne'); expect(does(state, job('soil', 0, 1, 2), { type: 'job', job: 'lime', blocks: [0, 1, 2, 3] })).toBe(0);
    expect(does(state, plant(0, 1, 2))).toBe(3); expect(does(state, job('clear', 0, 1))).toBe(3); expect(does(state, plant(0), job('tend', 0, 2))).toBe(3); expect(does(state, plant(7))).toBe(4);
  });
  it('are those of an old orchard for which something was done, and a test is nothing done', () => {
    const state = at('plenty'); expect(does(state, job('roots', 0, 1, 2, 3, 4), job('soil', 5, 6))).toBe(0);
    expect(does(state, job('tend', 0))).toBe(1); expect(does(state, job('top', 0, 1))).toBe(2); expect(does(state, job('clear', 2))).toBe(3); expect(does(state, plant(2))).toBe(3);
    const lone = state.blocks[3]; if (lone === undefined) expect.fail(); lone.mating = 5; lone.known.mating = { value: 5, at: state.season }; expect(does(state, job('traps', 3))).toBe(4);
  });
  it.each(PLACE_IDS)('never become fewer, whatever is pressed at %s', (place) => {
    for (let seed = 1; seed <= 12; seed += 1) { let had = 0; randomRun(seed, (state, command) => { apply(state, command); const now = workedOn(state); expect(now).toBeGreaterThanOrEqual(had); had = now; }, newGame(seed, undefined, place)); }
  });
});
describe.each(PLACE_IDS)('the stars at %s', (place) => {
  const { early, full, small } = PLACES[place].stars, many = (n: number): GameState['blocks'] => at(place).blocks.map((block) => (block.id < n ? { ...block, tree: 'hazel', stock: 'certified', planted: 0 } : block));
  it('are won to the last season, the last hundred grams and the last block that they allow', () => {
    expect(starsOf(at(place, { won: true, season: early * 4 + 3, blocks: many(small), bestKg: full }))).toEqual(['early', 'full', 'small']);
    expect(starsOf(at(place, { won: true, season: early * 4 + 4, blocks: many(small + 1), bestKg: full - 0.1 }))).toEqual([]);
  });
  it('ask for the win, all but the full winter', () => { expect(starsOf(at(place, { season: 4, bestKg: full }))).toEqual(['full']); });
  it('can be won until what they ask for is past', () => {
    const can = (more: Partial<GameState>): boolean[] => (['early', 'full', 'small'] as const).map((star) => canStill(at(place, more), star));
    expect(can({})).toEqual([true, true, true]); expect(can({ season: early * 4 + 4 })).toEqual([false, true, true]); expect(can({ blocks: many(small + 1) })).toEqual([true, true, false]);
    expect(can({ won: true })).toEqual([false, true, false]); expect(can({ season: lastSeasonOf(place), sold: true })).toEqual([false, false, true]); expect(can({ phase: 'over' })).toEqual([false, false, false]);
  });
  it('are within reach of each other in no contradiction: one that a run shows, it could still win just before', () => {
    for (let seed = 1; seed <= 12; seed += 1) { let could = ['early', 'full', 'small'].map(() => true), had: readonly string[] = []; randomRun(seed, (state, command) => {
      apply(state, command); const now = starsOf(state); for (const [i, star] of (['early', 'full', 'small'] as const).entries()) if (now.includes(star) && !had.includes(star)) expect(could[i], star).toBe(true);
      had = now; could = (['early', 'full', 'small'] as const).map((star) => canStill(state, star));
    }, newGame(seed, undefined, place)); }
  });
});
