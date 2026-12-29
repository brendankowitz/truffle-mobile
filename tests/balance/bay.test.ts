import { describe, expect, it } from 'vitest';
import { BLOCKS, lastSeasonOf, PLACES } from '@game/content';
import { ageOf } from '@game/ground';
import { earned, goalMet } from '@game/money';
import { newGame } from '@game/newGame';
import { isRun } from '@game/saved';
import { apply } from '@game/step';
import { randomRun } from '@game/testing';
import { BAY } from './bay';
import { play } from './players';

const N = 80, wins = (name: string): number => { const make = BAY[name]; if (make === undefined) throw new Error(name); return Array.from({ length: N }, (_, i) => play(i * 977 + 5, make(), undefined, 'plenty')).filter(({ state }) => state.won).length / N; };
describe('the old orchard in the Bay of Plenty', () => {
  it('starts with grown trees on every block, all four kinds in every run, and nothing known', () => {
    const firsts = new Set<number>();
    for (let seed = 1; seed <= 40; seed += 1) {
      const state = newGame(seed, undefined, 'plenty'), taken = state.blocks.filter(({ rival }) => rival > 25), good = state.blocks.filter(({ roots }) => roots >= 45);
      expect(isRun(JSON.parse(JSON.stringify(state)))).toBe(true);
      expect([taken.length, good.length, state.blocks.length]).toEqual([7, 6, BLOCKS]);
      expect(good.filter(({ mating }) => Math.abs(mating - 50) >= 40)).toHaveLength(4);
      for (const block of state.blocks) { expect(ageOf(block, 0)).toBeGreaterThanOrEqual(12); expect(ageOf(block, 0)).toBeLessThanOrEqual(16); expect(block.tended || block.brule || block.flies).toBe(false); expect(block.notes).toEqual([]); expect(Object.values(block.known).every((one) => one === null)).toBe(true); }
      firsts.add(good[0]?.id ?? -1);
    }
    expect(firsts.size).toBeGreaterThan(3);
  });
  it('has its price as the first cost in the books, so that nobody has won at the start', () => {
    const state = newGame(3, undefined, 'plenty'), { price, cash, loan } = PLACES.plenty;
    expect(earned(state)).toBe(-price); expect(state.cash).toBe(cash + loan - price);
  });
  it('counts no Lifeline as earned', () => {
    const state = newGame(3, undefined, 'plenty'), before = earned(state);
    state.phase = 'lifeline'; apply(state, { type: 'lifeline', way: 'caravan' });
    expect(earned(state)).toBe(before);
  });
  it('is won only as a year closes, and goes on into the next spring', () => {
    const state = newGame(3, undefined, 'plenty'), year = state.years[0];
    if (year === undefined) throw new Error('no year');
    year.income = 400_000; state.cash = 200_000;
    apply(state, { type: 'repay', amount: state.loan });
    expect([goalMet(state), state.phase]).toEqual([true, 'work']);
    for (let guard = 0; state.season < 4 && state.phase !== 'won' && guard < 60; guard += 1) { apply(state, { type: 'end' }); apply(state, { type: 'card', pick: 0 }); apply(state, { type: 'answer', choice: 2 }); apply(state, { type: 'guess', label: 'true' }); apply(state, { type: 'goOn' }); }
    expect([state.phase, state.season]).toEqual(['won', 3]);
    apply(state, { type: 'stay' });
    expect([state.phase, state.season]).toEqual(['work', 4]);
  });
  it('can be saved and read again after anything that is pressed, up to an ending', () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const end = randomRun(seed, (state, command) => { apply(state, command); if (!isRun(JSON.parse(JSON.stringify(state)))) throw new Error(`seed ${seed}, season ${state.season}, after ${command.type}`); }, newGame(seed, undefined, 'plenty'));
      expect(end.phase).toBe('over'); expect(end.season).toBeLessThanOrEqual(lastSeasonOf('plenty'));
    }
  });
  it('has trees without a nursery only where there were trees before the player', () => {
    const state = newGame(3), [block] = state.blocks;
    if (block === undefined) throw new Error('no block');
    Object.assign(block, { tree: 'hazel', planted: -54 }); expect(isRun(state)).toBe(false);
  });
  it('has storms in no summer and not in the first year', () => { for (const season of PLACES.plenty.storms) { expect(season % 4).not.toBe(1); expect(season).toBeGreaterThan(3); expect(season).toBeLessThan(lastSeasonOf('plenty')); } });
  it.each([['tester', 0.82, 0.97], ['learner', 0.6, 0.87], ['replantsPoor', 0.78, 0.97], ['rescuesAll', 0.01, 0.4], ['replantsAll', 0, 0.25], ['onlyHunts', 0, 0.1], ['nothing', 0, 0]] as const)('lets %s win between %d and %d of the time', (name, from, to) => {
    const share = wins(name); expect(share).toBeGreaterThanOrEqual(from); expect(share).toBeLessThanOrEqual(to);
  });
});
