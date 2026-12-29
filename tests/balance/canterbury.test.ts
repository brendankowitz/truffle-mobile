/** What must hold at North Canterbury, over the same 400 orchards for everybody. The players are in `canterbury.ts`, and the tests of the odds and of the offers with the rules, in `src/game/water.test.ts`. */
import { describe, expect, it } from 'vitest';
import { yearOf } from '@game/content';
import { newGame } from '@game/newGame';
import { apply } from '@game/step';
import { randomRun } from '@game/testing';
import { CANTERBURY } from './canterbury';
import { play, type Run } from './players';

const known = new Map<string, readonly Run[]>();
function runs(name: string): readonly Run[] {
  const habits = CANTERBURY[name]; if (habits === undefined) throw new Error(name);
  const all = known.get(name) ?? Array.from({ length: 400 }, (_, i) => play(i * 977 + 5, habits, undefined, 'canterbury')); known.set(name, all); return all;
}
const share = (name: string, of: (run: Run) => boolean): number => runs(name).filter(of).length / 400, wins = (name: string): number => share(name, ({ state }) => state.won), helped = (name: string): number => share(name, ({ lifelineIn }) => lifelineIn !== null);

describe('North Canterbury', () => {
  it('is won by whoever reads the outlook, digs a pond and spreads straw, and seldom with a Lifeline', () => { expect(wins('reader')).toBeGreaterThanOrEqual(0.78); expect(helped('reader')).toBeLessThanOrEqual(0.15); });
  it('is won less often by whoever buys all the water every year, and then the bank has to help', () => { expect(wins('buysAllPondStraw')).toBeLessThanOrEqual(wins('reader') - 0.05); expect(helped('buysAllPondStraw')).toBeGreaterThanOrEqual(0.5); });
  it('pays back a pond', () => { expect(wins('readerNoPond')).toBeLessThanOrEqual(wins('reader') - 0.03); });
  it('pays for straw where nobody buys water', () => { expect(wins('hazelStraw')).toBeGreaterThanOrEqual(wins('hazel') + 0.08); });
  it('lets oak and straw win without any water, but not as often', () => { expect(wins('oakStraw')).toBeLessThan(wins('reader')); expect(wins('oakStraw')).toBeGreaterThan(wins('hazelStraw')); });
  it('is won more often by a fair offer than by none, the more so with hazel, and never only by a low offer and a tanker', () => {
    // Over 3,000 orchards a fair offer is worth 9, 6 and 4 points. Four hundred tell each to about three, so that oak may even seem to lose.
    for (const [trees, least] of [['hazel', 0.05], ['mixed', 0.02], ['oak', -0.02]] as const) { expect(wins(`${trees}Fair`) - wins(`${trees}Never`), trees).toBeGreaterThanOrEqual(least); expect(wins(`${trees}Cheap`) - wins(`${trees}Fair`), trees).toBeLessThanOrEqual(0.02); }
    const money = (name: string): number => runs(name).reduce((sum, { state }) => sum + state.cash - state.loan - state.owed, 0) / 400, cheap = Math.max(money('hazelCheap'), money('mixedCheap'), money('oakCheap'));
    // Over 4,000 orchards the best of each end within $300. Four hundred tell a mean to about $2,000.
    expect(cheap).toBeLessThan(Math.max(money('hazelNever'), money('mixedNever'), money('oakNever')) + 4_000);
  });
  it('is mostly lost on low offers alone', () => { expect(wins('low')).toBeLessThanOrEqual(0.65); });
  it('leaves a learner an even chance with straw', () => { expect(wins('learnerStraw')).toBeGreaterThanOrEqual(0.45); expect(wins('learnerStraw')).toBeLessThanOrEqual(0.65); });
  it('is hard, but not out of reach, for a learner who spreads none', () => { expect(wins('learner')).toBeGreaterThanOrEqual(0.33); expect(wins('learner')).toBeLessThanOrEqual(wins('learnerStraw') - 0.05); });
  it('lets nobody go under before year 3, whatever is pressed, and nobody by a dry summer alone', () => {
    // It takes four bad years, two before the Lifeline and two after it, so one summer cannot do it.
    const first = (year: number, where: string): void => { expect(year, where).toBeGreaterThanOrEqual(3); };
    for (const name of Object.keys(CANTERBURY)) for (const { state } of runs(name)) if (state.ending === 'fallow') { first(yearOf(state.season), name); expect(state.years.filter(({ year }) => year <= yearOf(state.season)).length).toBeGreaterThanOrEqual(4); }
    let under = 0; for (let seed = 1; seed <= 400; seed += 1) { const end = randomRun(seed, apply, newGame(seed, undefined, 'canterbury')); if (end.ending === 'fallow') { under += 1; first(yearOf(end.season), String(seed)); } }
    expect(under).toBeGreaterThan(50);
  });
}, 240_000);
